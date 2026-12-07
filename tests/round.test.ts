import { describe, expect, it } from 'vitest'
import { Round } from '../src/game/round'
import config from '../config/game.json'
import { center, commandSchema, spawnY } from '../src/contracts/arena'

const advance=(r:Round, seconds:number)=>{for(let i=0;i<seconds*config.tickHz;i++)r.tick()}
const enterCrocRound=(r:Round)=>advance(r,config.preparation+config.battle+config.celebration)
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
  it('muestra puntos y suma solo el tiempo continuo de control',()=>{
    const r=new Round()
    r.join('Sol','capi')
    for(const a of r.actors.values()){a.x=center.x;a.y=center.y;a.marchAt=Number.POSITIVE_INFINITY}
    advance(r,config.preparation+1)
    expect(r.snapshot()).toMatchObject({control:'capi',controlSeconds:1,score:{capi:1,ganso:0}})
    advance(r,1)
    expect(r.snapshot().controlSeconds).toBe(2)
    r.actors.get('local:sol')!.downUntil=r.time+5
    advance(r,1)
    expect(r.snapshot()).toMatchObject({control:null,controlSeconds:0})
  })
  it('rechaza alias no válidos y comandos desconocidos',()=>{
    expect(commandSchema.safeParse({alias:'<hola>',command:'!capi'}).success).toBe(false)
    expect(commandSchema.safeParse({alias:'Luz',command:'!pez'}).success).toBe(false)
  })
  it('avisa una sola lluvia, congela el evento en pausa y deja caer pares simétricos',()=>{
    const r = new Round()
    expect(r.callRain()).toBe(false)
    advance(r,config.preparation)
    expect(r.callRain()).toBe(true)
    expect(r.callRain()).toBe(false)
    expect(r.rainState()).toMatchObject({phase:'warning',seconds:config.rainWarning})
    r.paused = true
    advance(r,5)
    expect(r.rainState().seconds).toBe(config.rainWarning)
    r.paused = false
    advance(r,config.rainWarning)
    const { drops, phase, seconds } = r.rainState()
    expect([phase,seconds]).toEqual(['active',config.rainDuration])
    expect(drops.map(d=>d.team)).toEqual(['capi','ganso'])
    expect(drops[0].x + drops[1].x).toBe(364)
    expect(drops[0].y + drops[1].y).toBe(654)
    advance(r,config.rainDuration)
    expect(r.rainState()).toEqual({phase:'finished',seconds:0,drops:[]})
    expect(r.callRain()).toBe(false)
  })
  it('cuenta la lluvia desde la preparación y hasta el inicio del evento',()=>{
    const r=new Round()
    expect(r.rainState()).toMatchObject({phase:'scheduled',seconds:config.preparation+config.rainAtBattleSecond})
    for (let elapsed = 1; elapsed < config.preparation; elapsed++) {
      advance(r,1)
      expect(r.rainState().seconds).toBe(config.preparation + config.rainAtBattleSecond - elapsed)
    }
    advance(r,1)
    expect(r.rainState()).toMatchObject({phase:'scheduled',seconds:config.rainAtBattleSecond})
    advance(r,config.rainAtBattleSecond-config.rainWarning)
    expect(r.rainState()).toMatchObject({phase:'warning',seconds:config.rainWarning})
  })
  it('la lluvia automática produce fruta que llega a las bases incluso sin corredores',()=>{
    const r = new Round()
    advance(r,config.preparation + config.rainAtBattleSecond)
    expect(r.rainState().phase).toBe('active')
    advance(r,config.battle-config.rainAtBattleSecond)
    expect(r.oranges.capi+r.oranges.ganso).toBeGreaterThan(0)
    advance(r,config.celebration)
    expect(r.rainState().phase).toBe('finished')
    expect(r.snapshot().croc.phase).toBe('scheduled')
    expect(r.oranges).toEqual({capi:0,ganso:0})
  })
  it('programa la invasión en la segunda ronda y pausa su aviso junto con la partida',()=>{
    const r=new Round()
    expect(r.snapshot().croc.phase).toBe('unavailable')
    enterCrocRound(r)
    expect(r.snapshot()).toMatchObject({
      roundId:2,phase:'preparar',
      croc:{phase:'scheduled',seconds:config.preparation+config.crocAtBattleSecond}
    })
    expect(r.callCrocodile()).toBe(false)
    advance(r,config.preparation+config.crocAtBattleSecond-config.crocWarning-1)
    expect(r.snapshot().croc).toMatchObject({phase:'scheduled',seconds:config.crocWarning+1})
    advance(r,1)
    expect(r.snapshot().croc).toMatchObject({phase:'warning',seconds:config.crocWarning})
    r.paused=true
    advance(r,4)
    expect(r.snapshot().croc.seconds).toBe(config.crocWarning)
    r.paused=false
    advance(r,config.crocWarning)
    expect(r.snapshot().croc).toMatchObject({
      phase:'active',seconds:config.crocDuration,health:config.crocBaseHealth,maxHealth:config.crocBaseHealth
    })
  })
  it('congela el puntaje y el combate entre equipos, y refuerza ambas bases al vencer al jefe',()=>{
    const r=new Round()
    enterCrocRound(r)
    advance(r,config.preparation+1)
    r.crowd()
    expect(r.callCrocodile()).toBe(true)
    expect(r.callCrocodile()).toBe(false)
    advance(r,config.crocWarning)
    expect(r.croc.phase).toBe('active')
    for(const a of r.actors.values()){
      a.x=center.x;a.y=center.y;a.downUntil=0;a.marchAt=Number.POSITIVE_INFINITY;a.health=5
    }
    r.score={capi:41,ganso:38};r.control='capi';r.controlSeconds=9
    const health=r.actors.size
    const unitHealth=[...r.actors.values()].map(a=>a.health)
    advance(r,2)
    expect(r.snapshot()).toMatchObject({score:{capi:41,ganso:38},control:'capi',controlSeconds:9})
    expect(r.actors.size).toBe(health)
    expect([...r.actors.values()].map(a=>a.health)).toEqual(unitHealth)
    for(let seconds=0;r.croc.phase==='active'&&seconds<config.crocDuration;seconds+=2)advance(r,2)
    expect(r.croc).toMatchObject({phase:'defeated',health:0})
    expect(r.boost.capi).toBe(r.boost.ganso)
    expect(r.boost.capi).toBeGreaterThan(r.time)
  })
  it('deja escapar al cocodrilo sin otorgar refuerzos si no lo derrotan',()=>{
    const r=new Round()
    enterCrocRound(r)
    advance(r,config.preparation+1)
    expect(r.callCrocodile()).toBe(true)
    advance(r,config.crocWarning)
    for(const a of r.actors.values()){
      a.x=center.x;a.y=spawnY[a.team];a.downUntil=0;a.marchAt=Number.POSITIVE_INFINITY
    }
    advance(r,config.crocDuration)
    expect(r.croc.phase).toBe('escaped')
    expect(r.boost).toEqual({capi:0,ganso:0})
  })
  it.each([1,3])('un salpicón cambia el desenlace en una sala de %i personas', n=>{
    const run=(help:boolean)=>{
      const r=new Round()
      enterCrocRound(r)
      for(let i=0;i<n;i++) r.join('Invitado '+i,i%2?'ganso':'capi')
      advance(r,config.preparation+config.crocAtBattleSecond)
      if(help){
        r.paused=true
        expect(r.splash('Invitado 0').status).toBe('paused')
        r.paused=false
        expect(r.splash('Sin equipo').status).toBe('unjoined')
        expect(r.splash('Invitado 0').status).toBe('splashed')
        const health=r.croc.health
        expect(r.splash('INVITADO 0').status).toBe('existing')
        expect(r.croc.health).toBe(health)
      }
      advance(r,config.crocDuration)
      expect(r.splash('Invitado 0').status).toBe('inactive')
      return r.croc.phase
    }
    expect(run(false)).toBe('escaped')
    expect(run(true)).toBe('defeated')
  })
})
