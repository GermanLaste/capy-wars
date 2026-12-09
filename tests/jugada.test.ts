import {expect,it} from 'vitest'
import {Round} from '../src/game/round'
import {Jugada} from '../src/game/jugada'
import settings from '../config/game.json'

it('guarda una jugada observada y la muestra una vez durante tres segundos si el operador la pide',()=>{
  const r=new Round(),jugada=new Jugada()
  r.phase='disputar'
  r.score.capi=2
  jugada.observe(r)
  r.score.ganso=3
  jugada.observe(r)
  expect(jugada.play(r)).toBe(false)
  r.phase='celebrar'
  expect(jugada.view(r)).toBeUndefined()
  expect(jugada.play(r)).toBe(true)
  expect(jugada.view(r)?.title).toBe('Cambio de líder')
  expect(jugada.play(r)).toBe(false)
  for(let i=0;i<3*settings.tickHz;i++)r.tick()
  expect(jugada.view(r)).toBeUndefined()
  expect(r.score).toEqual({capi:2,ganso:3})
})

it('mantiene las dos ventanas por chat en el modo manual y en sus copias',()=>{
  const r=new Round(undefined,undefined,undefined,undefined,true)
  r.join('Luna','capi')
  for(const [index, start] of settings.voteStarts.entries()){
    const at=(settings.preparation+start)*settings.tickHz
    while(r.ticks<at)r.tick()
    expect(r.tactics.ballot).toBe('chat')
    expect(r.fork().vote('Luna','guardia',undefined,'sim-'+index).status).toBe('wrong-source')
    expect(r.vote('Luna','guardia').status).toBe('voted')
  }
})
