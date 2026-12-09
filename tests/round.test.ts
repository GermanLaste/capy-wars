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
  it('recupera personajes por identidad y aplica las reservas una sola vez',()=>{
    const r = new Round(()=>30)
    r.join('Sol','capi','persona-a')
    r.join('Sol','capi','persona-b')
    r.join('Mar','ganso','persona-c')
    const original = r.actors.get('persona-b')!
    advance(r,config.preparation+config.battle)
    r.join('Sól','ganso','persona-a')
    r.join('Río','capi','persona-d')
    advance(r,config.celebration)
    expect(r.pending.size).toBe(0)
    expect(r.actors.size).toBe(6)
    expect(r.actors.get('persona-a')).toMatchObject({alias:'Sol',team:'ganso',y:spawnY.ganso})
    expect(r.actors.get('persona-b')).toMatchObject({alias:'Sol',role:original.role,rank:'Guerrero',team:'capi',
      y:spawnY.capi,carrying:false,downUntil:0,born:r.time})
    expect(r.actors.get('persona-d')?.team).toBe('capi')
    enterCrocRound(r)
    expect(r.actors.size).toBe(6)
    expect(r.actors.get('persona-a')?.team).toBe('ganso')
  })
  it('ubica la salpicadura en el impacto y la retira antes de reaparecer',()=>{
    const r = new Round()
    advance(r,config.preparation)
    for(const actor of r.actors.values()){
      actor.x=center.x;actor.y=center.y;actor.marchAt=Infinity;actor.health=1
    }
    advance(r,2)
    expect(r.snapshot().knockouts).toEqual(Array.from({length:2},()=>({x:center.x,y:center.y,at:r.time})))
    expect(r.snapshot().units.every(u=>u.y===spawnY[u.team] && u.downUntil>r.time)).toBe(true)
    advance(r,1)
    expect(r.snapshot().knockouts).toBeUndefined()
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
    advance(r,config.eventEarliest-config.rainWarning)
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
      phase:'active',seconds:config.crocDuration,goals:{capi:1,ganso:1}
    })
  })
  it.each([false,true])('liquida todos los salpicones del tick juntos, orden inverso %s',reverse=>{
    const r=new Round()
    enterCrocRound(r)
    r.join('Sol','capi'); r.join('Luna','ganso')
    advance(r,config.preparation+config.crocAtBattleSecond-config.crocWarning)
    r.join('Tarde','capi')
    advance(r,config.crocWarning)
    expect(r.splash('Tarde').status).toBe('late')
    r.actors.get('local:sol')!.downUntil=r.time+4
    r.paused=true
    expect(r.splash('Sol').status).toBe('paused')
    r.paused=false
    for (const alias of reverse?['Sol','Luna']:['Luna','Sol']) expect(r.splash(alias).status).toBe('splashed')
    expect(r.splash('SOL').status).toBe('existing')
    r.tick()
    expect(r.croc).toMatchObject({phase:'tied',winner:null,hits:{capi:1,ganso:1}})
    expect(r.tactics.stock).toEqual({capi:0,ganso:0})
  })
  it('un aporte gana para su bando incluso al reaparecer, y la captura sigue durante la invasión',()=>{
    const r=new Round(); enterCrocRound(r); r.join('Sol','capi')
    advance(r,config.preparation+config.crocAtBattleSecond)
    for(const a of r.actors.values()){
      a.x=center.x; a.y=a.team==='capi'?center.y:spawnY.ganso
      a.marchAt=Infinity; a.downUntil=0
    }
    const before=r.score.capi
    advance(r,1)
    expect(r.score.capi).toBe(before+1)
    r.actors.get('local:sol')!.downUntil=r.time+5
    r.splash('Sol'); r.tick()
    expect(r.croc.winner).toBe('capi')
    expect(r.tactics.effects.capi?.ids).toEqual(['npc:capi'])
    expect(r.tactics.effects.ganso).toBeNull()
    advance(r,config.effectSeconds)
    expect(r.tactics.effects.capi).toBeNull()
  })
  it('deja escapar al cocodrilo en una sala vacía y cierra como exhibición',()=>{
    const r=new Round(); enterCrocRound(r); advance(r,config.preparation+config.battle)
    expect(r.croc.phase).toBe('escaped'); expect(r.exhibition).toBe(true)
  })
  it('seis contra más de seis empatan la presión, las bajas reaparecen a los cinco segundos',()=>{
    const r=new Round()
    for(let i=0;i<18;i++) r.join('A'+i,i<11?'capi':'ganso')
    advance(r,config.preparation)
    for(const a of r.actors.values()){a.x=center.x;a.y=center.y;a.marchAt=Infinity}
    advance(r,2)
    expect(r.pressure).toEqual({capi:6,ganso:6});expect(r.score).toEqual({capi:0,ganso:0})
    const down=[...r.actors.values()].find(a=>a.downUntil>r.time)!
    expect(down.downUntil-r.time).toBe(config.respawnSeconds)
    advance(r,5)
    expect(down.downUntil).toBeLessThanOrEqual(r.time)
    advance(r,config.battle-7)
    expect(r.exhibition).toBe(false)
  })
  it.each(['guardia','atajo','impulso'] as const)('vota %s con depósito al cierre, solo para aliados',order=>{
    const r=new Round()
    for(let i=0;i<12;i++) r.join('C'+i,'capi')
    r.join('G','ganso');advance(r,config.preparation+20)
    for(const a of r.actors.values()){a.x=center.x;a.y=center.y;a.marchAt=Infinity;a.downUntil=0}
    expect(r.vote('C0',order).status).toBe('voted')
    expect(r.vote('c0',order).status).toBe('existing')
    r.tactics.stock.capi=1
    advance(r,config.voteDuration)
    const effect=r.tactics.effects.capi!
    expect(effect.order).toBe(order);expect(effect.ids).toHaveLength(3)
    expect(effect.ids.every(id=>r.actors.get(id)?.team==='capi')).toBe(true)
    if(order==='atajo')expect(effect.ids.every(id=>r.actors.get(id)?.role==='runner')).toBe(true)
    expect(r.tactics.stock.capi).toBe(0)
    expect(r.vote('C1',order).status).toBe('closed')
    advance(r,52-config.voteDuration)
    expect(r.vote('C0',order).status).toBe('wrong-source')
    expect(r.vote('C0',order,undefined,'gift-1').status).toBe('voted')
    expect(r.vote('C1',order,undefined,'gift-1').status).toBe('duplicate')
    expect(r.vote('C0',order,undefined,'gift-2').status).toBe('existing')
    r.paused=true;advance(r,10);expect(r.vote('C1',order).status).toBe('closed')
    expect(r.tactics.seconds).toBe(config.voteDuration)
  })
  it('prioriza Guardia en empate y devuelve una orden sin destinatarios',()=>{
    const r=new Round();r.join('A','capi');r.join('B','capi')
    advance(r,config.preparation+20)
    r.vote('A','impulso');r.vote('B','guardia')
    r.tactics.stock.capi=1;r.tactics.stock.ganso=1
    for(const a of r.actors.values())a.downUntil=r.time+config.voteDuration+1
    advance(r,config.voteDuration)
    expect(r.tactics.result.capi).toContain('orden guardada')
    expect(r.tactics.outcome?.capi).toMatchObject({order:'guardia',votes:1,runnerUp:1,tied:true,affected:0})
    expect(r.tactics.stock).toEqual({capi:1,ganso:1})
    expect(r.tactics.result.ganso).toBe('Sin votos')
  })
  it('cuenta las entregas propias, guarda un lote y registra el excedente',()=>{
    const r=new Round()
    r.join('Correo','capi')
    advance(r,config.preparation)
    const actor=r.actors.get('local:correo')!
    for(let delivery=0;delivery<6;delivery++){
      actor.route='home'; actor.carrying=true
      actor.x=center.x+actor.lane; actor.y=spawnY.capi
      r.tick()
    }
    expect(r.oranges).toEqual({capi:6,ganso:0})
    expect(r.tactics.stock).toEqual({capi:1,ganso:0})
    expect(r.tactics.overflow).toEqual({capi:1,ganso:0})
  })
  it.each(['first','nearest'] as const)('elige blancos con la política %s y respeta el alcance',policy=>{
    const r=new Round(undefined,config.seed,config.pressureCap,policy)
    r.join('Lejano','ganso'); r.join('Zeta','ganso'); r.join('Alfa','ganso')
    r.join('Fuera','ganso')
    advance(r,config.preparation)
    for (const [id,x,y] of [
      ['npc:capi',0,0], ['npc:ganso',0,-26], ['local:lejano',24,0],
      ['local:zeta',-8,0], ['local:alfa',8,0], ['local:fuera',32,0]
    ] as const) {
      const unit=r.actors.get(id)!
      unit.x=center.x+x; unit.y=center.y+y; unit.marchAt=Infinity
    }
    const attacker=r.actors.get('npc:capi')!
    attacker.health=1
    const target=r.actors.get(policy==='nearest'?'local:alfa':'npc:ganso')!
    const health=target.health
    advance(r,2)
    expect(target.health).toBe(health-1)
    expect(r.actors.get('local:zeta')!.health).toBe(3)
    expect(r.actors.get('local:fuera')!.attackAt).toBeUndefined()
    expect(attacker.downUntil).toBe(r.time+config.respawnSeconds)
  })
  it('una orden de Guardia absorbe el presupuesto una vez y se pierde al caer',()=>{
    const r=new Round(); r.join('Testigo','capi')
    advance(r,config.preparation+config.voteStarts[0]+config.voteDuration-1)
    r.vote('Testigo','guardia'); r.tactics.stock.capi=1
    const capi=r.actors.get('npc:capi')!, ganso=r.actors.get('npc:ganso')!
    for(const a of [capi,ganso]){
      a.x=center.x;a.y=center.y;a.health=3;a.downUntil=0;a.marchAt=Infinity
    }
    advance(r,2)
    expect(capi.health).toBe(2.75)
    expect(capi.shield).toBe(0)
    capi.health=.5
    advance(r,2)
    expect(capi.downUntil).toBe(r.time+config.respawnSeconds)
    expect(r.tactics.effects.capi?.ids).not.toContain(capi.id)
  })
  it.each([0,1])('clasifica la presencia en el límite de quince segundos más %i tick',late=>{
    const r=new Round();r.join('C','capi')
    advance(r,config.preparation+config.battle-config.exhibitionSeconds)
    if(late)r.tick()
    r.join('G','ganso')
    while(r.phase!=='celebrar')r.tick()
    expect(r.exhibition).toBe(!!late)
  })
  it('congela las metas por facción al anunciar y cuenta una sola respuesta por identidad',()=>{
    const r=new Round();enterCrocRound(r)
    for(let i=0;i<7;i++)r.join('C'+i,'capi')
    r.join('G','ganso')
    advance(r,config.preparation+config.crocAtBattleSecond-config.crocWarning)
    expect(r.croc.goals).toEqual({capi:3,ganso:1})
    r.join('Nueva','ganso');advance(r,config.crocWarning)
    expect(r.splash('Nueva').status).toBe('late')
    r.splash('C0');r.splash('C0');r.splash('C1');r.tick()
    expect(r.croc.phase).toBe('active')
    r.splash('C2');r.tick()
    expect(r.croc.winner).toBe('capi')
  })

})
