import { describe, it, expect } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Programa } from '../src/game/programa'
import { Round } from '../src/game/round'
import { raceStore } from '../src/server/record-lancha'
import type { Team } from '../src/contracts/arena'
import type { RaceRecord } from '../src/contracts/programa'
import settings from '../config/game.json'

function setup(capis=3,gansos=3,prior:RaceRecord|null=null){
  const r=new Round(),records:RaceRecord[]=[]
  const p=new Programa(prior,record=>{records.push(record);return record})
  for(const [team,n] of [['capi',capis],['ganso',gansos]] as const)
    for(let i=1;i<=n;i++)r.join(team+i,team,team+i)
  function step(count=1){for(let i=0;i<count;i++){if(!r.paused){p.replay.before(r);r.tick();p.after(r)}}}
  step(settings.preparation*settings.tickHz)
  return {r,p,step,records}
}

describe('Competencia de la tribuna',()=>{
  it.each([['capi',15,35],['ganso',35,15]] as const)('la minoría %s gana por ruta y relevo', (small,c,g)=>{
    const {r,p,step,records}=setup(c,g)
    const other:Team=small==='capi'?'ganso':'capi'
    p.startRace(r,'Delta')
    expect(p.command(r,other+'1','!puente')).toContain('votada')
    expect(p.command(r,other+'1','!orilla')).toContain('ya cuenta')
    expect(p.command(r,small+'1','!orilla')).toContain('votada')
    step(160)
    let last=-1
    while(p.race.phase==='carrera'){
      const progress=p.race.view(r.time,false)!.progress[small]
      const segment=Math.min(2,Math.floor(progress/34))
      if(last!==segment){expect(p.command(r,small+(segment+1),'!relevo')).toContain('Relevo');last=segment}
      step()
    }
    expect(p.race.winner).toBe(small)
    expect(records[0].community).toBe('Delta')
    expect(p.race.view(r.time,true)!.teams.capi).toEqual(['Titular 1','Titular 2','Titular 3'])
    const next=setup(3,3,records[0]);next.p.startRace(next.r,'Otra tribuna');next.step(200)
    expect(next.p.race.view(next.r.time,false)!.ghost).toBeGreaterThan(0)
  })
  it('separa un empate de carrera del partido y rota los puestos',()=>{
    const {r,p,step}=setup(5,5)
    p.startRace(r,'Sur');step(500)
    expect(p.race.winner).toBe('empate')
    p.startRace(r,'Sur')
    expect(p.race.view(r.time,false)!.teams.capi).toEqual(['capi4','capi5','capi1'])
    const solo=setup(1,0);expect(solo.p.startRace(solo.r,'Sur')).toContain('tres')
  })
  it('mide dos entregas posteriores a la firma y respeta pausa y vencimiento',()=>{
    const {r,p,step}=setup()
    p.command(r,'capi1','!fruta');r.paused=true;step(220)
    expect(p.snapshot(r,false).pledge?.left).toBe(8)
    r.paused=false;r.oranges.capi+=2;step()
    expect(p.snapshot(r,false).pledge).toMatchObject({value:2,done:true})
    expect(p.command(r,'capi1','!terma')).toContain('Esperá')
    p.command(r,'ganso1','!terma');r.control='ganso';step(8)
    r.control=null;step()
    expect(p.snapshot(r,false).pledge?.value).toBe(0)
    step(160);expect(p.snapshot(r,false).pledge).toMatchObject({done:true,left:0})
  })
  it('conserva el resultado oficial y los votos únicos de la portada',()=>{
    const {r,p,step}=setup(7,3),control=r.fork()
    while(r.phase!=='celebrar'){
      if(r.tactics.open){
        const gift=r.tactics.ballot==='gift'?'gift-vote':undefined
        r.vote('capi1','impulso','capi1',gift);control.vote('capi1','impulso','capi1',gift)
      }
      if(r.elapsed===82*settings.tickHz){r.join('Tarde','ganso');p.replay.branch?.join('Tarde','ganso');control.join('Tarde','ganso')}
      step();control.tick()
    }
    expect(r.score).toEqual(control.score);expect(r.oranges).toEqual(control.oranges)
    expect(p.replay.ready).toBe(true)
    p.replay.play(r.time);expect(p.snapshot(r,false).replay?.official.score).toEqual(r.score)
    p.showCover(r);p.command(r,'capi1','!tapa2');p.command(r,'capi1','!tapa1')
    expect(p.snapshot(r,false).cover?.votes).toEqual([0,1])
  })
  it('recupera el récord del mismo circuito tras reabrir el archivo',()=>{
    const dir=mkdtempSync(join(tmpdir(),'capy-lancha-'))
    try{
      const one=raceStore(dir),record:RaceRecord={course:1,team:'capi',seconds:12,community:'Delta',trace:[0,50,100]}
      one.save(record);raceStore(dir).save({...record,seconds:14})
      expect(raceStore(dir).read()).toEqual(record)
    }finally{rmSync(dir,{recursive:true,force:true})}
  })
})
