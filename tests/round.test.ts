import { describe, expect, it } from 'vitest'
import { Round } from '../src/game/round'
import config from '../config/game.json'
import { commandSchema, spawnY } from '../src/contracts/arena'

const advance=(r:Round, seconds:number)=>{for(let i=0;i<seconds*config.tickHz;i++)r.tick()}
describe('Ronda del estanque',()=>{
  it('crea un capibara en la base y conserva una unidad y un equipo por alias',()=>{
    const r=new Round()
    expect(r.join('Sol','capi').status).toBe('joined')
    const a=r.snapshot().units.filter(u=>!u.npc)
    expect(a).toHaveLength(1)
    expect(a[0]).toMatchObject({alias:'Sol',team:'capi',y:spawnY.capi})
    expect(r.join('SOL','capi').status).toBe('existing')
    expect(r.join('sol','ganso').status).toBe('existing')
    expect(r.snapshot().units.filter(u=>!u.npc)).toEqual(a)
  })
  it('el simulador suma 50 identidades únicas y reproduce exactamente la ronda',()=>{
    const run=()=>{
      const r=new Round();r.crowd();r.crowd()
      const s=r.snapshot()
      for(const team of ['capi','ganso'])expect(s.units.filter(a=>!a.npc && a.team===team)).toHaveLength(25)
      advance(r,config.preparation+config.battle)
      expect(r.phase).toBe('celebrar')
      expect(r.winner).toBeTruthy()
      expect(r.oranges.capi+r.oranges.ganso).toBeGreaterThan(0)
      return r.snapshot()
    }
    expect(run()).toEqual(run())
  })
  it('pone en cola el alta tardía y reinicia el puntaje para la próxima ronda',()=>{
    const r=new Round()
    advance(r,config.preparation+config.battle)
    expect(r.join('Río','ganso').status).toBe('queued')
    r.join('Río','capi')
    expect(r.pending.size).toBe(1)
    advance(r,config.celebration)
    expect(r.roundId).toBe(2)
    expect(r.score).toEqual({capi:0,ganso:0})
    expect(r.actors.get('local:río')?.team).toBe('ganso')
  })
  it('pausa desplazamiento, reloj y altas mientras el panel mantiene el estado',()=>{
    const r=new Round();r.paused=true;advance(r,11)
    expect(r.time).toBe(0)
    expect(r.join('Sol','capi').status).toBe('paused')
    r.paused=false;advance(r,11);expect(r.phase).toBe('disputar')
  })
  it('rechaza alias no válidos y comandos desconocidos',()=>{
    expect(commandSchema.safeParse({alias:'<hola>',command:'!capi'}).success).toBe(false)
    expect(commandSchema.safeParse({alias:'Luz',command:'!pez'}).success).toBe(false)
  })
})
