import { randomUUID } from 'node:crypto'
import fs, { appendFileSync, mkdtempSync, rmSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { publicSnapshot } from '../src/server/presentation'
import { Studio } from '../src/server/studio'
import { Support } from '../src/server/support'
import { Round } from '../src/game/round'
import { studioAction } from '../src/contracts/studio'
import { center } from '../src/contracts/arena'
import { designs, gifts, type GiftInput } from '../src/contracts/support'
import config from '../config/game.json'

let dir:string, t:number, ledger:Support
const ctx={run:'primera',round:1,side:'ganso' as const,effects:true,paused:false,afterPlay:false,closing:false,paired:false}
const event=(patch:Partial<GiftInput>={}):GiftInput=>({alias:'Luna',eventId:randomUUID(),count:1,...patch})
beforeEach(()=>{dir=mkdtempSync(join(tmpdir(),'capy-tribuna-'));t=40000;ledger=new Support(dir,'sesion',571,()=>t)})
afterEach(()=>{ledger.close();rmSync(dir,{recursive:true,force:true})})
describe('Liquidación sintética',()=>{
  it('ordena aportes confirmados y agradece cada racha grande una vez',()=>{
    ledger.gift(event({alias:'Mayor',count:5}),ctx)
    for(const alias of ['Último','Otro','Nuevo'])ledger.gift(event({alias}),ctx)
    expect(ledger.snapshot().donors[0]).toEqual({alias:'Mayor',count:5})
    const streak=randomUUID()
    ledger.gift(event({streak,stage:'partial',count:4}),ctx)
    expect(ledger.snapshot().thanks).toEqual({alias:'Mayor',count:5})
    const final=event({streak,count:4})
    ledger.gift(final,ctx)
    expect(ledger.snapshot().thanks).toEqual({alias:'Luna',count:4})
    expect(ledger.snapshot().donors.slice(0,2)).toEqual([{alias:'Mayor',count:5},{alias:'Luna',count:4}])
    t+=5000
    ledger.gift({...final,eventId:randomUUID()},ctx)
    expect(ledger.snapshot().thanks).toBeUndefined()
    expect(ledger.snapshot().donors[1].count).toBe(4)
  })
  it('festeja el cierre reciente de un combo largo en la guerra de regalos',()=>{
    const powered={...ctx,powered:true}, streak=randomUUID(), apply=vi.fn()
    ledger.gift(event({streak,design:'wave',stage:'partial'}),powered,apply)
    t+=12000
    ledger.gift(event({streak,design:'wave',count:2}),powered,apply)
    expect(ledger.snapshot().cue?.design).toBe('wave')
    expect(apply.mock.calls).toEqual([['wave','ganso',2]])
  })
  it('concilia un poder por racha aunque sus parciales sean largos y los efectos estén apagados',()=>{
    const apply=vi.fn(), powered={...ctx,powered:true,effects:false}
    const streak=randomUUID(), final=event({design:'flag',count:5,streak})
    ledger.gift(event({streak,design:'flag',stage:'partial'}),powered,apply)
    t+=9500
    ledger.gift(final,powered,apply)
    ledger.gift(final,powered,apply);ledger.gift({...final,eventId:randomUUID()},powered,apply)
    ledger.gift(event(),{...powered,side:'neutral'},apply)
    ledger.gift(event(),{...powered,paused:true},apply)
    ledger.gift(event({occurredAt:t-10000}),powered,apply)
    ledger.gift(event(),ctx,apply)
    expect(apply.mock.calls).toEqual([['flag','ganso',5]])
    expect(ledger.export().history.filter(entry=>'power' in entry)).toHaveLength(1)
  })
  it.each(designs)('enruta %s por ID, respeta su duración y deduplica el cierre',design=>{
    const item=gifts[design], gift=event({giftId:item.id})
    ledger.gift(gift,{...ctx,closing:true,afterPlay:true})
    expect(ledger.snapshot().cue).toEqual({design,side:'ganso',start:t,end:t+item.seconds*1000})
    ledger.gift(gift,ctx)
    expect(ledger.snapshot().totals.ganso).toBe(1)
    t+=item.seconds*1000
    expect(ledger.snapshot().cue).toBeNull()
  })
  it('retiene el mayor parcial, cierra una vez y conserva bando tras reiniciar',()=>{
    const streak=randomUUID(),participant=randomUUID()
    ledger.gift(event({streak,participant,stage:'partial',count:7}),ctx)
    ledger.gift(event({streak,participant,stage:'partial',count:3}),ctx)
    expect(ledger.snapshot()).toMatchObject({partial:7,totals:{ganso:0}})
    ledger.close();ledger=new Support(dir,'sesion',571,()=>t)
    const final=event({streak,participant,count:8})
    ledger.gift(final,{...ctx,round:2,side:'capi',run:'nuevo'})
    ledger.gift(final,ctx);ledger.gift({...final,eventId:randomUUID()},ctx)
    expect(ledger.snapshot()).toMatchObject({partial:0,totals:{ganso:8,capi:0},cue:null})
    expect(ledger.export().duplicates).toBe(2)
    expect(Object.values(ledger.export().streaks)[0]).toMatchObject({round:1,status:'expired'})
  })
  it('atribuye homónimos por ID y concilia a quien está sin bando',()=>{
    for(const side of ['capi','ganso','neutral'] as const)ledger.gift(event({participant:randomUUID()}),{...ctx,side})
    expect(ledger.donors()).toHaveLength(3)
    expect(ledger.snapshot().totals).toEqual({capi:1,ganso:1,neutral:1})
    expect(Object.values(ledger.export().streaks).map(r=>r.status)).toEqual(['shown','grouped','neutral'])
  })
  it('apaga un festejo durante la pausa y contabiliza con efectos apagados',()=>{
    ledger.gift(event(),ctx);expect(ledger.snapshot().cue?.design).toBe('storm')
    ledger.advance({...ctx,paused:true});expect(ledger.snapshot().cue).toBeNull()
    ledger.gift(event(),{...ctx,effects:false});expect(ledger.snapshot().totals.ganso).toBe(2)
    expect(Object.values(ledger.export().streaks)[1].status).toBe('muted')
  })
  it('espera la jugada, agrupa la ráfaga y omite una bandera vencida',()=>{
    ledger.gift(event({design:'flag'}),ctx);expect(ledger.snapshot().cue).toBeNull()
    t+=2000;ledger.advance({...ctx,afterPlay:true,paired:true})
    expect(ledger.snapshot().cue).toMatchObject({design:'flag',end:t+2000})
    for(let i=0;i<20;i++)ledger.gift(event(),ctx)
    expect(ledger.snapshot().totals.ganso).toBe(21)
    expect(Object.values(ledger.export().streaks).filter(r=>r.status==='grouped')).toHaveLength(20)
    ledger.gift(event({design:'flag'}),ctx)
    t+=8000;ledger.advance({...ctx,afterPlay:true});expect(ledger.snapshot().cue).toBeNull()
    expect(Object.values(ledger.export().streaks).at(-1)?.status).toBe('expired')
  })
  it('aplica los topes de desfile y ola y descarta un ID desconocido',()=>{
    ledger.gift(event({design:'parade'}),ctx)
    expect(ledger.snapshot().cue).toBeNull();ledger.advance({...ctx,closing:true})
    expect(ledger.snapshot().cue?.end).toBe(t+5000)
    t+=6000;ledger.gift(event({design:'wave'}),ctx);expect(ledger.snapshot().cue?.end).toBe(t+3000)
    expect(studioAction.safeParse({...event(),action:'gift',design:'otro'}).success).toBe(false)
    ledger.gift(event({giftId:'sin-catalogar'}),ctx)
    expect(ledger.snapshot().totals.neutral).toBe(1)
    expect(Object.values(ledger.export().streaks).at(-1)?.status).toBe('neutral')
  })
  it('retira el desfile al cambiar de ronda aunque quede tiempo visual',()=>{
    ledger.gift(event({design:'parade'}),{...ctx,closing:true})
    expect(ledger.snapshot().cue?.design).toBe('parade')
    t+=500;ledger.advance({...ctx,round:2})
    expect(ledger.snapshot().cue).toBeNull()
    expect(ledger.snapshot().totals.ganso).toBe(1)
  })
  it('permite reintentar el mismo cierre si falla la sincronización en disco',()=>{
    ledger.gift(event(),ctx)
    const gift=event({count:4})
    const sync=vi.spyOn(fs,'fsyncSync').mockImplementationOnce(()=>{throw Error('Disco lleno')})
    try{expect(()=>ledger.gift(gift,ctx)).toThrow('Disco lleno')}finally{sync.mockRestore()}
    expect(ledger.snapshot().totals.ganso).toBe(1)
    ledger.close();ledger=new Support(dir,'sesion',571,()=>t)
    expect(ledger.export().events[gift.eventId]).toBeUndefined()
    ledger.gift(gift,ctx);ledger.gift(gift,ctx)
    expect(ledger.snapshot().totals.ganso).toBe(5)
    expect(ledger.export().duplicates).toBe(1)
  })
  it('recupera comandos previos y posteriores al checkpoint exactamente una vez',()=>{
    ledger.record({tick:1,action:'join'})
    ledger.gift(event(),ctx)
    ledger.finish('primera/1',{round:1})
    ledger.record({tick:2,action:'vote'})
    ledger.close()
    const log=readdirSync(dir).find(name=>name.endsWith('.commands.jsonl'))!
    appendFileSync(join(dir,log),'{"tick":')
    ledger=new Support(dir,'sesion',571,()=>t)
    expect(ledger.export().history.filter(e=>'action' in e)).toEqual([{tick:1,action:'join'},{tick:2,action:'vote'}])
    ledger.record({tick:3,action:'cheer'})
    expect(ledger.export().history).toHaveLength(4)
  })
  it('agrega solo el regalo nuevo con un historial extenso y recupera el orden',()=>{
    const log=join(dir,readdirSync(dir).find(name=>name.endsWith('.commands.jsonl'))!)
    const checkpoint=join(dir,readdirSync(dir).find(name=>name.endsWith('.json'))!)
    const initial=readFileSync(checkpoint)
    for(let i=0;i<1000;i++)ledger.record({tick:i,action:'cheer'})
    const before=statSync(log).size
    const gift=event({count:4})
    ledger.gift(gift,ctx);ledger.record({tick:1000,action:'vote'})
    expect(statSync(log).size-before).toBeLessThan(4096)
    expect(readFileSync(checkpoint)).toEqual(initial)
    expect(readFileSync(checkpoint+'.bak')).toEqual(initial)
    const original=ledger.export()
    ledger.close()
    appendFileSync(log,'{"type":"support.change","change":')
    ledger=new Support(dir,'sesion',571,()=>t)
    expect(ledger.export()).toEqual(original)
    expect(ledger.snapshot().cue).toBeNull()
  })
  it('recupera la liquidación y la deduplicación de la copia válida',()=>{
    const gift=event({count:3})
    ledger.gift(gift,ctx);ledger.close()
    const file=readdirSync(dir).find(name=>name.endsWith('.json'))!
    writeFileSync(join(dir,file),'{')
    ledger=new Support(dir,'sesion',571,()=>t)
    ledger.gift(gift,ctx)
    expect(ledger.export().summary).toMatchObject({units:{ganso:3},diagnostics:{duplicates:1}})
    expect(ledger.snapshot().cue).toBeNull()
  })
  it('oculta alias, comandos identificables y efectos dirigidos en la vista pública',()=>{
    const r=new Round(),studio=new Studio()
    r.join('Lucero','capi');r.evolutions=[{alias:'Lucero',team:'capi',rank:'Guerrero'}]
    r.tactics.effects.capi={order:'guardia',ids:['local:lucero'],until:5}
    studio.act({action:'read',alias:'Lucero',text:'Soy Lucero'})
    studio.act({action:'aliases-off'})
    ledger.gift(event({alias:'Lucero'}),ctx)
    const snap=publicSnapshot({...r.snapshot(),studio:studio.snapshot(),support:ledger.snapshot()},'prueba')
    expect(JSON.stringify(snap).toLowerCase()).not.toContain('lucero')
    expect(snap.tactics.effects.capi?.ids).toContain(snap.units.find(u=>!u.npc)?.id)
    expect(r.evolutions[0].alias).toBe('Lucero')
    expect(ledger.donors()[0].alias).toBe('Lucero')
  })
  it('deja la racha sin cierre pendiente y retira el combo',()=>{
    ledger.gift(event({stage:'partial',count:4}),ctx);t+=8000
    expect(ledger.snapshot()).toMatchObject({partial:0,totals:{ganso:0}})
    expect(Object.values(ledger.export().streaks)[0].closed).toBe(false)
  })
  it('con cero, uno o veinte regalos conserva unidades, XP elegible y resultado en cada tick',()=>{
    const replays=[0,1,20].map(n=>({n,round:new Round(),book:new Support(dir,'replay-'+n,571,()=>t)}))
    try{
      for(const {round} of replays){round.join('Luna','ganso');round.join('Sol','capi')}
      for(let tick=0;tick<2200;tick++){
        const states=replays.map(({round,n,book})=>{
          if(tick>=300 && tick<300+n)book.gift(event(),{...ctx,round:round.roundId,side:round.actors.get('local:luna')!.team})
          round.tick();book.advance(ctx)
          return JSON.stringify(round.snapshot())
        })
        expect(states[0]===states[1] && states[1]===states[2]).toBe(true)
        t+=50
      }
      expect(replays.map(r=>r.book.snapshot().totals.ganso)).toEqual([0,1,20])
      expect(replays.map(r=>r.round.eligible().length)).toEqual([2,2,2])
    }finally{for(const r of replays)r.book.close()}
  })
})
describe('Gajo a la deriva',()=>{
  it.each([571,572])('un solo punto de captura por segundo, semilla %s',seed=>{
    const r=new Round(undefined,seed)
    while(r.roundId<3 || r.phase!=='disputar')r.tick()
    while(r.elapsed<(config.sliceAt-3)*config.tickHz)r.tick()
    expect(r.slice?.phase).toBe('warning')
    expect(r.sliceX).toBe(center.x+(seed===571?-65:65))
    const capi=r.actors.get('npc:capi')!,ganso=r.actors.get('npc:ganso')!
    capi.x=center.x;ganso.x=r.sliceX;capi.y=ganso.y=center.y;capi.marchAt=ganso.marchAt=Infinity
    while(r.slice?.phase!=='active')r.tick()
    expect(r.pressure).toEqual({capi:0,ganso:1})
    const score={...r.score}
    capi.x=r.sliceX
    for(let i=0;i<config.tickHz;i++)r.tick()
    expect(r.control).toBeNull();expect(r.score).toEqual(score)
    capi.x=center.x
    while(r.elapsed<(config.sliceAt+config.sliceDuration)*config.tickHz)r.tick()
    expect(r.slice?.phase).toBe('finished')
    expect(r.objectiveX).toBe(center.x);expect(r.pressure).toEqual({capi:1,ganso:0})
  })
  it('permite un aliento gratuito por identidad y por ronda',()=>{
    const r=new Round()
    r.join('Luna','capi');r.cheer('Luna');r.cheer('LUNA')
    expect(r.cheers.capi).toBe(1)
    while(r.roundId===1)r.tick()
    expect(r.cheers.capi).toBe(0)
  })
})
