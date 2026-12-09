import {describe,expect,it} from 'vitest'
import {Round} from '../src/game/round'
import {bosses,bossKinds,inZone,type BossKind} from '../src/contracts/boss'
import {center,roleHealth} from '../src/contracts/arena'

function invasion(kind:BossKind){
  const round=new Round()
  for(let i=1;i<=5;i++){round.join('Capi '+i,'capi');round.join('Ganso '+i,'ganso')}
  while(round.roundId===1)round.tick()
  round.bossKind=kind
  while(round.boss?.phase!=='active')round.tick()
  return round
}
describe('Jefes del islote',()=>{
  it('ajusta los PV por altas durante el aviso y congela el valor al empezar',()=>{
    const r=new Round()
    r.join('Luna','capi')
    while(r.boss?.phase!=='warning')r.tick()
    for(let i=0;i<49;i++)r.join('Tribuna '+i,i%2?'capi':'ganso')
    r.tick()
    expect(r.boss).toMatchObject({hp:322,maxHp:322})
    while(r.snapshot().boss?.phase!=='active')r.tick()
    expect(r.splash('Tribuna 1').status).toBe('late')
    r.join('Después','ganso');r.tick()
    expect(r.boss?.maxHp).toBe(322)
  })
  it.each(bossKinds)('%s recibe golpes automáticos y daña los dos bandos sin chat',kind=>{
    const r=invasion(kind), original=r.snapshot().boss!
    expect(bosses[kind].damage).toBeLessThan(roleHealth.runner)
    expect(original.zones.length).toBeGreaterThan(0)
    r.paused=true
    for(let i=0;i<30;i++)r.tick()
    expect(r.snapshot().boss).toEqual(original)
    r.paused=false
    for(let i=0;i<400 && r.boss?.phase==='active';i++)r.tick()
    expect(r.boss?.phase).toBe('defeated')
    expect(r.boss?.hp).toBe(0)
    expect(r.boss?.zones).toEqual([])
    for(const team of ['capi','ganso'] as const){
      expect(r.boss!.damageBy[team]).toBeGreaterThan(0)
      expect(r.boss!.hitUnits[team]).toBeGreaterThan(0)
      expect(r.croc.hits[team]).toBe(0)
    }
  })
  it('el anillo de ballena tiene un centro seguro y coincide con el área de daño',()=>{
    const r=invasion('whale')
    const zone=r.boss!.zones[0]
    const safe=r.actors.get('npc:capi')!, hit=r.actors.get('npc:ganso')!
    for(const unit of [safe,hit]){unit.x=center.x;unit.y=center.y;unit.marchAt=Infinity;unit.downUntil=0;unit.health=5}
    hit.x+=zone.rx*0.7
    expect(inZone(zone,safe.x,safe.y)).toBe(false)
    expect(inZone(zone,hit.x,hit.y)).toBe(true)
    while(r.time+0.051<r.boss!.impact)r.tick()
    expect(hit.health).toBe(5)
    r.tick()
    expect(hit.health).toBe(3);expect(safe.health).toBe(5)
  })
  it('alcanzar la meta del salpicón otorga Guardia y la criatura sigue luchando',()=>{
    const r=invasion('shark'),hp=r.boss!.hp
    r.splash('Capi 1');r.splash('Capi 2');r.tick()
    expect(r.croc.winner).toBe('capi');expect(r.boss!.hp).toBe(hp-6)
    expect(r.boss!.phase).toBe('active')
  })
  it('rota las especies al repetirse la invasión y retira cada jefe al cambiar de ronda',()=>{
    const r=new Round(),seen:BossKind[]=[]
    for(let i=0;i<13;i++){
      if(r.eventType==='croc')seen.push(r.bossKind)
      const id=r.roundId
      while(r.roundId===id)r.tick()
      expect(r.boss).toBeUndefined()
    }
    expect(seen).toEqual(bossKinds)
  })
})
