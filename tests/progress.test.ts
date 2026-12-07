import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import settings from '../config/game.json'
import { localIdentity, profile } from '../src/contracts/progress'
import { Round } from '../src/game/round'
import { Profiles } from '../src/server/profiles'

const directories: string[] = []
function fixture() {
  const dir = mkdtempSync(join(tmpdir(),'capy-profiles-'))
  directories.push(dir)
  return { dir, store:new Profiles(dir) }
}
afterEach(()=>{ for (const dir of directories.splice(0)) rmSync(dir,{force:true,recursive:true}) })
const tick = (r: Round, n: number) => { for (let i=0;i<n;i++) r.tick() }

describe('Progreso del espectador',()=>{
  it('cuenta 15 segundos de juego exactos y excluye las pausas, NPC y el grupo automático',()=>{
    const r = new Round()
    tick(r,(settings.preparation+settings.battle-15)*settings.tickHz)
    r.join('Sol','capi'); r.crowd()
    r.tick(); r.join('Luna','ganso')
    r.paused = true
    tick(r,settings.tickHz*20)
    r.paused = false
    while (r.phase !== 'celebrar') r.tick()
    expect(r.eligible().map(a=>a.alias)).toEqual(['Sol'])
    tick(r,settings.tickHz*2)
    expect(r.eligible().map(a=>a.alias)).toEqual(['Sol'])
  })
  it('guarda una vez por ronda entre reinicios y comparte XP entre las dos especies',()=>{
    const {dir,store} = fixture()
    const id = localIdentity(' Río ')
    expect(localIdentity('RÍO')).toBe(id)
    store.settle('directo-a',1,[id,id])
    store.settle('directo-a',2,[id])
    const reopened = new Profiles(dir)
    reopened.settle('directo-a',1,[id])
    reopened.settle('directo-a',2,[id])
    expect(reopened.xp(id)).toBe(20)
    reopened.settle('directo-b',1,[id])
    const capi = new Round(key=>reopened.xp(key)), goose = new Round(key=>reopened.xp(key))
    capi.join('Río','capi'); goose.join('RÍO','ganso')
    expect(capi.actors.get(id)?.rank).toBe('Guerrero')
    expect(goose.actors.get(id)?.rank).toBe('Guerrero')
    for (let n=2;n<=8;n++) reopened.settle('directo-b',n,[id])
    expect(profile(new Profiles(dir).xp(id))).toEqual({rank:'Legendario',xp:100,next:null})
    expect(readFileSync(join(dir,'profiles.json'),'utf8')).not.toContain('río')
  })
  it('expone cada evolución una sola vez y conserva los atributos de juego',()=>{
    let xp=20
    const r=new Round(()=>xp), baseline=new Round()
    for (const game of [r,baseline]) {
      game.join('Sol','capi'); game.join('Luna','ganso')
      while (game.phase!=='celebrar') game.tick()
    }
    xp=30; r.showAwards(); r.showAwards()
    expect(r.evolutions.map(e=>e.rank)).toEqual(['Guerrero','Guerrero'])
    const stats = (game:Round)=>game.snapshot().units.map(({rank,...u})=>u)
    expect(stats(r)).toEqual(stats(baseline))
    expect(r.score).toEqual(baseline.score)
    tick(r,settings.celebration*settings.tickHz)
    expect(r.evolutions).toEqual([])
  })
  it('recupera la copia anterior válida y permite repetir la última liquidación',()=>{
    const {dir,store}=fixture(), id=localIdentity('Luna')
    store.settle('directo',1,[id]); store.settle('directo',2,[id])
    writeFileSync(join(dir,'profiles.json'),'{')
    const restored=new Profiles(dir)
    expect(restored.warning).toContain('recuperó')
    expect(restored.xp(id)).toBe(10)
    restored.settle('directo',2,[id])
    expect(new Profiles(dir).xp(id)).toBe(20)
  })
})
