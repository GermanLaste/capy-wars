import { describe,it,expect } from 'vitest'
import { Round } from '../src/game/round'
import { center,roleHealth } from '../src/contracts/arena'
import settings from '../config/game.json'

const ticks=(r:Round,n:number)=>{for(let i=0;i<n;i++)r.tick()}
const second=(r:Round,n:number)=>ticks(r,n*settings.tickHz)
function teams(){
  const r=new Round()
  for(let i=1;i<=5;i++){r.join('Capi '+i,'capi');r.join('Ganso '+i,'ganso')}
  return r
}
describe('Guerra de regalos',()=>{
  it('cambia el ganador con las mismas unidades, semilla y cero votos',()=>{
    const normal=teams(), powered=normal.fork()
    powered.applyPower('flag','capi',5)
    for(const r of [normal,powered])second(r,settings.preparation+settings.battle)
    expect(normal.score).toEqual({capi:24,ganso:31})
    expect(powered.score).toEqual({capi:34,ganso:31})
    expect([normal.winner,powered.winner]).toEqual(['ganso','capi'])
    expect(normal.snapshot().units).toEqual(powered.snapshot().units)
  })
  it('acredita la fruta a las órdenes y reserva los regalos del cierre',()=>{
    const r=teams()
    r.applyPower('parade','ganso',2);r.applyPower('confetti','capi',3)
    expect(r.oranges).toEqual({capi:3,ganso:6})
    expect(r.score.capi).toBe(3)
    expect(r.tactics.stock).toEqual({capi:1,ganso:1})
    expect(r.tactics.overflow.ganso).toBe(1)
    second(r,settings.preparation+settings.battle)
    const score={...r.score}
    r.applyPower('flag','ganso',2);r.applyPower('flag','ganso',3)
    expect(r.score).toEqual(score)
    second(r,settings.celebration)
    expect(r.score).toEqual({capi:0,ganso:10})
    second(r,settings.preparation+settings.battle+settings.celebration)
    expect(r.score).toEqual({capi:0,ganso:0})
  })
  it.each([['wave',1.5],['storm',0.5]] as const)('%s escala el movimiento y vence', (design,ratio)=>{
    const r=teams(), base=r.fork(), side=design==='wave'?'capi':'ganso'
    r.applyPower(design,side,2)
    for(const sim of [r,base])second(sim,settings.preparation)
    const distance=(sim:Round)=>{
      const actor=sim.actors.get('npc:capi')!,{x,y}=actor
      sim.tick();return Math.hypot(actor.x-x,actor.y-y)
    }
    expect(distance(r)/distance(base)).toBeCloseTo(ratio)
    second(r,8)
    // Put the guardian back on an open route after the sprint reached its destination.
    r.actors.get('npc:capi')!.y=450
    const equal=r.fork()
    equal.applyPower(design,side,1)
    expect(distance(equal)/distance(r)).toBeCloseTo(ratio)
  })
  it('resuelve el meteorito sobre el rival del objetivo, cura, respeta el máximo y registra la baja',()=>{
    const r=teams()
    second(r,settings.preparation)
    const target=r.actors.get('npc:ganso')!
    target.x=center.x;target.y=center.y
    const initial=target.health
    r.applyPower('comet','capi',1)
    expect(target.health).toBe(initial-3)
    r.applyPower('fireflies','ganso',1)
    expect(target.health).toBe(initial-1)
    r.applyPower('fireflies','ganso',99)
    expect(target.health).toBe(roleHealth[target.role])
    r.applyPower('comet','capi',Math.ceil(initial/3))
    expect(target.downUntil).toBe(r.time+settings.respawnSeconds)
    expect(r.snapshot().knockouts).toContainEqual({...center,at:r.time})
  })
  it('el tambor duplica el daño durante la disputa',()=>{
    const r=new Round()
    second(r,settings.preparation)
    for(const a of r.actors.values()){a.x=center.x;a.y=center.y;a.marchAt=Infinity}
    const other=r.fork()
    r.applyPower('drum','ganso',1)
    second(r,2);second(other,2)
    expect(r.actors.get('npc:capi')!.health).toBe(other.actors.get('npc:capi')!.health-1)
  })
  it('agrupa comandos recibidos, conserva tres etiquetas y deja de mostrarlas tras cuatro segundos',()=>{
    const r=teams()
    for(let i=0;i<4;i++)r.recordChat('!capi')
    expect(r.snapshot().chatBursts).toEqual([{command:'!capi',count:4,at:0}])
    r.recordChat('!alentar');r.recordChat('!ganso');r.recordChat('!salpicar')
    expect(r.snapshot().chatBursts?.map(b=>b.command)).toEqual(['!salpicar','!ganso','!alentar'])
    second(r,4)
    expect(r.snapshot().chatBursts).toEqual([])
  })
})
