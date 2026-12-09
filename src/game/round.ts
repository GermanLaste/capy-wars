import { bossKinds,bosses,type BossState,type BossKind } from '../contracts/boss'
import { bossHealth,createBoss,fightBoss } from './boss'
import type { Design, Grant } from '../contracts/support'
import settings from '../../config/game.json'
import { localIdentity, profile, qualifyingSeconds } from '../contracts/progress'
import { emptyBallot as ballot, emptyTactics as tactics, center, teams, orders, names, type Order, roleHealth as hp, spawnY, type Team, type Unit, type Pair, type Phase, type Snapshot, type Role, type Rain, type OrangeDrop } from '../contracts/arena'

const zeros = (): Pair => ({ capi: 0, ganso: 0 })
const roles: Role[] = ['guardian', 'runner', 'skirmisher']
const speed = { guardian: 15, runner: 23, skirmisher: 19 }
const period = { preparar: settings.preparation, disputar: settings.battle, celebrar: settings.celebration }
function hash(key: string, seed:number) {
  let n = seed
  for (const letter of key) n = (Math.imul(n, 31) + letter.charCodeAt(0)) >>> 0
  // Disperse neighbouring simulator IDs across both axes of the island.
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b) >>> 0
  return (n ^ (n >>> 13)) >>> 0
}
type Actor = Unit & { lane: number, spotX: number, spotY: number, marchAt: number, shield:number, route: 'out' | 'home' }
type RoundEvent = 'rain' | 'croc' | 'slice'
const rotation: RoundEvent[]=settings.sliceEnabled?['rain','croc','slice']:['rain','croc']
export type TargetPolicy = 'first' | 'nearest' | 'spread'

const inside = (a:Actor, x:number) => Math.abs(a.y-center.y)<27 && Math.abs(a.x-x)<52
const event = (phase:Snapshot['croc']['phase']):Snapshot['croc'] =>
  ({phase,seconds:0,hits:zeros(),goals:{capi:1,ganso:1},winner:null})

export class Round {
  roundId = 0
  phase: Phase = 'preparar'
  ticks = 0
  elapsed = 0
  paused = false
  seq = 0
  score = zeros()
  oranges = zeros()
  pressure = zeros()
  tactics = tactics()
  orderHistory:{window:number,team:Team,votes:Record<Order,number>,result:string}[]=[]
  exhibition = false
  private chatBursts:NonNullable<Snapshot['chatBursts']>=[]
  private lastPower?:Grant
  private timers={storm:zeros(),wave:zeros(),drum:zeros()}
  private rematchPowers=new Map<string,{design:Design,team:Team,count:number}>()
  recordChat(command:string){
    if(this.paused)return
    const recent=this.chatBursts.filter(entry=>this.time-entry.at<4)
    const count=(recent.find(entry=>entry.command===command)?.count??0)+1
    this.chatBursts=[{command,count,at:this.time},...recent.filter(entry=>entry.command!==command)].slice(0,3)
  }
  applyPower(design:Design,team:Team,count:number){
    if(this.paused)return
    this.lastPower={design,team,count,at:this.time,rematch:this.phase==='celebrar'}
    if(this.phase==='celebrar'){
      const key=team+'/'+design
      this.rematchPowers.set(key,{design,team,count:count+(this.rematchPowers.get(key)?.count??0)})
      return
    }
    const enemy=team==='capi'?'ganso':'capi'
    switch(design){
      case 'storm':case 'wave':case 'drum':{
        const target=design==='storm'?enemy:team
        const start=this.time+(this.phase==='preparar'?settings.preparation-this.elapsed/settings.tickHz:0)
        const end=start+settings.battle-(this.phase==='disputar'?this.elapsed/settings.tickHz:0)
        this.timers[design][target]=Math.min(end,Math.max(start,this.timers[design][target])+4*count)
        break
      }
      case 'flag': this.score[team]+=2*count;break
      case 'parade': this.deposit(team,3*count);break
      case 'confetti': this.score[team]+=count;this.deposit(team,count);break
      case 'fireflies':
        for(const a of this.actors.values())if(a.team===team && a.downUntil<=this.time)a.health=Math.min(hp[a.role],a.health+2*count)
        break
      case 'comet':{
        const distance=(a:Actor)=>Math.hypot(a.x-this.objectiveX,a.y-center.y)
        const targets=[...this.actors.values()].filter(a=>a.team===enemy && a.downUntil<=this.time)
          .sort((a,b)=>distance(a)-distance(b) || (a.id<b.id?-1:1))
        let left=count
        for(const a of targets){
          if(!left)break
          const guard=this.tactics.effects[a.team]
          const shield=guard?.order==='guardia' && guard.until>this.time && guard.ids.includes(a.id)?a.shield:0
          const strikes=Math.min(left,Math.ceil((a.health+shield)/3))
          this.damage(a,3*strikes);left-=strikes
        }
        break
      }
    }
  }
  private firstJoin:Partial<Record<Team,number>> = {}
  private voters = new Set<string>()
  private orderGiftIds = new Set<string>()
  private roster = new Set<string>()
  private rainAdvanced = false
  private crocScheduledAt = settings.crocAtBattleSecond
  control: Team | null = null
  controlSeconds = 0
  winner: Snapshot['winner'] = null
  actors = new Map<string, Actor>()
  pending = new Map<string, { alias: string, team: Team }>()
  log: Snapshot['log'] = []
  private logId = 0
  private nextRole = zeros()
  private knockouts: NonNullable<Snapshot['knockouts']> = []
  private rainStart = settings.rainAtBattleSecond
  private drops: OrangeDrop[] = []
  eventType: RoundEvent = 'rain'
  cheers = zeros()
  private supporters = new Set<string>()
  redundantDamage = 0
  get sliceX(){return center.x + (((this.seed + Math.floor(this.roundId/3))%2) ? 1 : -1)*settings.sliceOffset}
  get objectiveX(){
    const t=this.elapsed/settings.tickHz
    return this.eventType==='slice' && this.phase==='disputar' && t>=settings.sliceAt && t<settings.sliceAt+settings.sliceDuration ? this.sliceX : center.x
  }
  cheer(alias:string,id=localIdentity(alias)){
    const actor=this.actors.get(id)
    if(this.paused || !actor || this.phase==='celebrar')return {text:'Entrá a la ronda para alentar.'}
    if(this.supporters.has(id))return {text:'Tu ovación ya cuenta.'}
    this.supporters.add(id);this.cheers[actor.team]++
    return {text:'Ovación para '+names[actor.team]+'!'}
  }
  get slice():Snapshot['slice'] {
    if(this.eventType!=='slice')return undefined
    const left=settings.sliceAt-this.elapsed/settings.tickHz+(this.phase==='preparar'?settings.preparation:0)
    if(this.phase==='celebrar'||left<=-settings.sliceDuration)return {x:this.sliceX,phase:'finished',seconds:0}
    const phase=left<=0?'active':left<=3?'warning':'scheduled'
    return {x:this.sliceX,phase,seconds:Math.ceil(left+(phase==='active'?settings.sliceDuration:0))}
  }
  private crocStartAt = 0
  private crocEndAt = 0
  private splashers = new Set<string>()
  private crocResolvedUntil = 0
  bossKind:BossKind='croc'
  boss?:BossState
  croc: Snapshot['croc'] = event('unavailable')
  evolutions: Snapshot['evolutions'] = []
  progressMessage = ''

  constructor(
    private readonly readXP: (id: string) => number = () => 0,
    readonly seed = settings.seed,
    readonly pressureCap = settings.pressureCap,
    private readonly targetPolicy: TargetPolicy = 'first',
    private readonly manual = false
  ) { this.next() }
  get time() { return this.ticks / settings.tickHz }
  fork():Round {
    // Copy the Maps, Sets and actor state together. Only the XP reader is shared.
    const {readXP,...state}=this
    return Object.assign(new Round(readXP,this.seed,this.pressureCap,this.targetPolicy),structuredClone(state))
  }
  note(text: string, team?: Team) {
    this.log.unshift({ id: ++this.logId, at:this.time, text, team })
    this.log.length = Math.min(this.log.length, 12)
  }
  private next() {
    this.roundId++
    this.phase = 'preparar'
    this.elapsed = 0
    this.score = zeros()
    this.oranges = zeros()
    this.pressure = zeros()
    this.tactics = tactics()
    this.chatBursts=[]
    this.lastPower=undefined
    this.timers={storm:zeros(),wave:zeros(),drum:zeros()}
    this.orderHistory=[]
    this.firstJoin = {}
    this.exhibition = false
    this.voters.clear()
    this.roster.clear()
    this.rainAdvanced = false
    this.crocScheduledAt = settings.crocAtBattleSecond
    this.control = null
    this.controlSeconds = 0
    this.nextRole = zeros()
    this.winner = null
    this.boss=undefined
    this.bossKind=bossKinds[Math.floor((this.roundId-1)/rotation.length)%bossKinds.length]
    this.eventType = rotation[(this.roundId-1)%rotation.length]
    this.cheers=zeros();this.supporters.clear();this.redundantDamage=0
    this.rainStart = settings.rainAtBattleSecond
    this.drops = []
    this.crocStartAt = 0
    this.crocEndAt = 0
    this.splashers.clear()
    this.crocResolvedUntil = 0
    this.croc = this.eventType === 'croc'
      ? {...event('scheduled'),seconds:settings.preparation+settings.crocAtBattleSecond}
      : event('unavailable')
    this.evolutions = []
    const returning = this.actors
    this.actors = new Map()
    this.knockouts = []
    this.add('npc:capi', 'NPC Termal', 'capi', true)
    this.add('npc:ganso', 'NPC Bocina', 'ganso', true)
    this.note('Comienza la ronda ' + this.roundId)
    for (const actor of returning.values()) {
      if (actor.npc || actor.id.startsWith('sim:')) continue
      const choice = this.pending.get(actor.id) ?? actor
      this.add(actor.id, actor.alias, choice.team, false, choice.team === actor.team ? actor.role : undefined)
      this.pending.delete(actor.id)
    }
    for (const [id, choice] of this.pending) this.add(id, choice.alias, choice.team)
    this.pending.clear()
    for(const grant of this.rematchPowers.values())this.applyPower(grant.design,grant.team,grant.count)
    this.rematchPowers.clear()
  }
  private add(id: string, alias: string, team: Team, npc = false, returningRole?: Role) {
    const n = hash(this.roundId + '/' + (npc ? 'npc' : id),this.seed)
    const side = team === 'capi' ? 1 : -1
    if (!npc) this.firstJoin[team] ??= this.time
    const slot = npc ? 'guardian' : roles[this.nextRole[team]++ % roles.length]
    const role = returningRole ?? slot
    const lane = side*((n % 23) - 11)
    const actor: Actor = {
      id, alias, team, role, npc, x: center.x + lane, y: spawnY[team], born: this.time,
      downUntil: 0, health: hp[role], carrying: false, facing: team === 'capi' ? 1 : -1,
      rank: profile(this.readXP(id)).rank,
      shield:0, lane, spotX:center.x + side*((n % 85)-42), spotY:center.y + side*(((n >>> 8)%45)-22),
      marchAt: this.time + (this.phase === 'preparar' ? settings.preparation - this.elapsed/settings.tickHz : 0)
        + (id.startsWith('sim:') ? ((n >>> 16) % 40) / 10 : 0), route: 'out'
    }
    this.actors.set(id, actor)
  }
  join(alias: string, team: Team, key = localIdentity(alias)) {
    if (this.paused) return { status: 'paused', text: 'La ronda está pausada. Reanudala para entrar.' }
    if (this.phase === 'celebrar') {
      const choice = this.pending.get(key)
      if (!choice) this.pending.set(key, { alias, team })
      return { status: 'queued', text: alias + ' entra con ' + names[choice?.team ?? team] + ' en la próxima ronda.' }
    }
    const previous = this.actors.get(key)
    if (previous) return { status: 'existing', text: alias + ' ya está en ' + names[previous.team] + '.' }
    this.add(key, alias, team)
    this.note(alias + ' se unió a ' + names[team], team)
    return { status: 'joined', text: alias + ' se unió a ' + names[team] + '.' }
  }
  crowd() {
    for (let i = 0; i < settings.simulatorSize; i++)
      this.join('Sim ' + String(i + 1).padStart(2, '0'), i % 2 === 0 ? 'capi' : 'ganso', 'sim:' + i)
  }
  eligible() {
    const battleEnd = this.time - this.elapsed / settings.tickHz
    return [...this.actors.values()].filter(a => !a.npc && !a.id.startsWith('sim:') &&
      battleEnd - a.born >= qualifyingSeconds - 1e-8)
  }
  showAwards() {
    for (const a of this.eligible()) {
      const next = profile(this.readXP(a.id)).rank
      if (next !== a.rank) {
        a.rank = next
        this.evolutions.push({alias:a.alias,team:a.team,rank:next})
        this.note(a.alias+' evolucionó a '+next,a.team)
      }
    }
  }
  rainState(): Rain {
    if (this.eventType !== 'rain') return { phase:'finished',seconds:0,drops:[] }
    const phaseTime = this.elapsed / settings.tickHz
    const startsIn = this.rainStart + (this.phase === 'preparar' ? settings.preparation : 0) - phaseTime
    if (this.phase === 'celebrar' || (this.phase === 'disputar' && startsIn <= -settings.rainDuration))
      return { phase: 'finished', seconds: 0, drops: [] }
    if (this.phase === 'preparar' || startsIn > settings.rainWarning)
      return { phase: 'scheduled', seconds: Math.ceil(startsIn), drops: [] }
    if (startsIn > 0) return { phase: 'warning', seconds: Math.ceil(startsIn), drops: [] }
    return { phase: 'active', seconds: Math.ceil(settings.rainDuration + startsIn), drops: this.drops.slice() }
  }
  get canAdvance() {
    if (this.paused || this.phase!=='disputar') return false
    return this.eventType==='rain' ? !this.rainAdvanced && this.rainState().phase==='scheduled'
      : this.crocScheduledAt===settings.crocAtBattleSecond && this.croc.phase==='scheduled'
  }
  callRain() {
    if (this.eventType!=='rain' || !this.canAdvance) return false
    this.rainAdvanced = true
    this.rainStart = Math.max(settings.eventEarliest,this.elapsed/settings.tickHz + settings.rainWarning)
    return true
  }
  callCrocodile() {
    if (this.eventType!=='croc' || !this.canAdvance) return false
    this.crocScheduledAt = Math.max(settings.eventEarliest,this.elapsed/settings.tickHz + settings.crocWarning)
    if (this.crocScheduledAt <= this.elapsed/settings.tickHz + settings.crocWarning) this.beginCrocodile(this.crocScheduledAt)
    return true
  }
  private beginCrocodile(startAt: number) {
    this.crocStartAt = startAt
    this.crocEndAt = startAt + settings.crocDuration
    this.crocResolvedUntil = 0
    const population = zeros()
    for (const actor of this.actors.values()) {
      if (actor.npc) continue
      population[actor.team]++
      this.roster.add(actor.id)
    }
    this.boss=createBoss(this.bossKind,this.time+startAt-this.elapsed/settings.tickHz,this.actors.size)
    this.croc = event('warning')
    this.croc.seconds = settings.crocWarning
    for (const team of teams) this.croc.goals[team] = Math.max(1,Math.ceil(population[team]/settings.crocParticipantsPerSplash))
    this.note(bosses[this.bossKind].name+' a la vista. ¡Prepará el salpicón!')
  }
  private crocTick() {
    const battleTime = this.phase === 'preparar'
      ? 0
      : this.elapsed / settings.tickHz
    if (this.croc.phase === 'scheduled') {
      const untilStart = this.crocScheduledAt + (this.phase === 'preparar' ? settings.preparation : 0)
        - this.elapsed / settings.tickHz
      this.croc.seconds = Math.ceil(untilStart)
      if (this.phase === 'disputar' && untilStart <= settings.crocWarning)
        this.beginCrocodile(this.crocScheduledAt)
      return
    }
    if (this.croc.phase === 'warning') {
      if(this.boss?.phase==='warning')this.boss.hp=this.boss.maxHp=bossHealth(this.actors.size)
      const untilStart = this.crocStartAt-battleTime
      if (untilStart > 0) { this.croc.seconds = Math.ceil(untilStart); return }
      this.croc.phase = 'active'
      this.croc.seconds = settings.crocDuration
      this.note('¡Salpicá por tu bando! El islote sigue puntuando.')
      return
    }
    if (this.croc.phase === 'active') {
      const remaining = this.crocEndAt-battleTime
      const winners = teams.filter(team=>this.croc.hits[team]>=this.croc.goals[team])
      if (!winners.length && remaining>0) { this.croc.seconds=Math.ceil(remaining); return }
      const winner = winners.length===1 ? winners[0] : null
      this.croc.winner = winner
      this.croc.phase = winner ? 'defeated' : winners.length ? 'tied' : 'escaped'
      this.crocResolvedUntil = battleTime+settings.effectSeconds
      this.croc.seconds = settings.effectSeconds
      if (winner) {
        this.activate(winner,'guardia')
        this.note(names[winner]+' ganan Guardia por salpicones.',winner)
      } else this.note(winners.length ? 'Salpicón empatado.' : 'Terminó el desafío de salpicones.')
      return
    }
    if (['defeated','escaped','tied'].includes(this.croc.phase))
      this.croc.seconds = Math.max(0,Math.ceil(this.crocResolvedUntil-battleTime))
  }
  splash(alias: string,id=localIdentity(alias)) {
    if (this.paused) return {status:'paused',text:'La ronda está en pausa.'}
    if (this.croc.phase !== 'active') return {status:'inactive',text:'Esperá a que se abra el salpicón en la invasión.'}
    const actor = this.actors.get(id)
    if (!actor) return {status:'unjoined',text:'Primero entrá con !capi o !ganso.'}
    if (!this.roster.has(actor.id)) return {status:'late',text:'Entraste después del aviso. Seguí disputando el islote.'}
    if (this.splashers.has(actor.id)) return {status:'existing',text:'Ya salpicaste en esta invasión.'}
    this.splashers.add(actor.id)
    const count = ++this.croc.hits[actor.team]
    if(this.boss?.phase==='active'){
      this.boss.hp=Math.max(0,this.boss.hp-3)
      this.boss.damageBy[actor.team]+=3
    }
    this.croc.splash = {alias,team:actor.team,at:this.time,x:actor.x,y:actor.y,count}
    const text = alias+' salpicó por '+names[actor.team]+'.'
    this.note(text,actor.team)
    return {status:'splashed',text}
  }
  private deposit(team:Team,count=1) {
    const before=this.oranges[team]
    this.oranges[team]+=count
    const orders=Math.floor(this.oranges[team]/settings.fruitPerOrder)-Math.floor(before/settings.fruitPerOrder)
    if(!orders)return
    this.tactics.overflow[team]+=orders-(this.tactics.stock[team]?0:1)
    this.tactics.stock[team]=1
  }
  private activate(team:Team, order:Order) {
    const distance = (a:Actor) => Math.hypot(a.x-(order==='atajo'?center.x:this.objectiveX),a.y-(order==='atajo' ? spawnY[team] : center.y))
    const priority = (a:Actor) => order==='guardia' ? a.health/hp[a.role] : distance(a)
    const targets = [...this.actors.values()].filter(a=>a.team===team && a.downUntil<=this.time &&
      (order!=='guardia' || inside(a,this.objectiveX)) && (order!=='atajo' || a.role==='runner'))
      .sort((a,b)=>priority(a)-priority(b) || (a.id<b.id ? -1 : 1)).slice(0,settings.effectTargets)
    if (!targets.length) {
      if (this.tactics.stock[team]) this.tactics.overflow[team]++
      this.tactics.stock[team]=1
      return false
    }
    this.tactics.effects[team]={order,until:this.time+settings.effectSeconds,ids:targets.map(a=>a.id)}
    if (order==='guardia') for (const a of targets) a.shield=hp[a.role]*settings.guardAbsorption
    return true
  }
  vote(alias:string,order:Order,id=localIdentity(alias),giftId?:string) {
    const actor=this.actors.get(id)
    if (this.paused || !this.tactics.open) return {status:'closed',text:'La votación está cerrada.'}
    if((this.tactics.ballot==='gift')!==!!giftId)
      return {status:'wrong-source',text:this.tactics.ballot==='gift'?'Esta ventana se vota con un regalo de orden.':'En esta ventana votás por chat.'}
    if (!actor || actor.npc) return {status:'unjoined',text:'Entrá a un bando para votar.'}
    if(giftId && this.orderGiftIds.has(giftId))return {status:'duplicate',text:'Regalo de voto repetido.'}
    if (this.voters.has(id)) return {status:'existing',text:'Tu voto ya está registrado.'}
    this.voters.add(id)
    if(giftId)this.orderGiftIds.add(giftId)
    this.tactics.votes[actor.team][order]++
    return {status:'voted',text:'Votaste '+order+' para '+names[actor.team]+'.'}
  }
  private tacticsTick() {
    const seconds=this.elapsed/settings.tickHz
    for (const team of teams) {
      const effect=this.tactics.effects[team]
      if (effect && effect.until<=this.time) this.tactics.effects[team]=null
    }
    for (const start of settings.voteStarts) {
      if (seconds===start) {
        this.tactics.open=true
        this.tactics.ballot=this.manual||start===settings.voteStarts[0]?'chat':'gift'
        this.tactics.outcome={}
        this.voters.clear()
        this.tactics.votes={capi:ballot(),ganso:ballot()}
        this.note('¡Votá la orden de tu bando!')
      }
      if (seconds>=start && seconds<start+settings.voteDuration)
        this.tactics.seconds=Math.ceil(start+settings.voteDuration-seconds)
      if (seconds!==start+settings.voteDuration) continue
      this.tactics.open=false
      this.tactics.seconds=0
      this.tactics.resultUntil=this.time+settings.effectSeconds
      const outcome:NonNullable<typeof this.tactics.outcome>={}
      this.tactics.outcome=outcome
      for (const team of teams) {
        const votes=this.tactics.votes[team]
        const order=orders.reduce((best,next)=>votes[next]>votes[best] ? next : best)
        let result='Sin votos'
        if (votes[order]) {
          const runnerUp=Math.max(...orders.filter(other=>other!==order).map(other=>votes[other]))
          const detail={order,votes:votes[order],runnerUp,tied:runnerUp===votes[order],affected:0,
            missing:undefined as number|undefined}
          outcome[team]=detail
          result='Falta fruta'
          if (this.tactics.stock[team]) {
            this.tactics.stock[team]=0
            result=this.activate(team,order) ? order : 'Sin objetivo · orden guardada'
            if(result===order)detail.affected=this.tactics.effects[team]?.ids.length??0
          }else detail.missing=settings.fruitPerOrder-this.oranges[team]%settings.fruitPerOrder
        }
        this.orderHistory.push({window:start,team,votes:{...votes},result})
        this.tactics.result[team]=result
        this.note(names[team]+' · '+result,team)
      }
    }
  }
  private rainTick() {
    if (this.eventType !== 'rain') return
    const age = this.elapsed - Math.round(this.rainStart * settings.tickHz)
    if (age < 0) return
    if (age >= settings.rainDuration * settings.tickHz) { this.drops.length = 0; return }
    if (age === 0) this.note('¡Lluvia de naranjas en el islote!')
    if (age % (3 * settings.tickHz) !== 0) return
    const wave = age / (3 * settings.tickHz)
    const offset = (hash(this.roundId + '/fruta/' + wave,this.seed) % 37) - 18
    for (const team of ['capi', 'ganso'] as const) {
      const side = team === 'capi' ? 1 : -1
      this.drops.push({ id: wave * 2 + (side + 1) / 2, team,
        x: center.x + side * offset, y: center.y + side * 16, landedAt: this.time + .75 })
    }
  }
  private moveAll() {
    // All units see the same fruit until this tick's pickups have been resolved.
    if (!this.drops.length) {
      for (const a of this.actors.values()) this.move(a)
      return
    }
    const landed=this.drops.filter(d=>d.landedAt<=this.time)
    const approach=(team:Team)=>landed.find(d=>d.team===team) ?? landed[0]
    const fruit={capi:approach('capi'),ganso:approach('ganso')}
    const pickups=new Map<OrangeDrop,Actor>()
    for (const a of this.actors.values()) this.move(a,fruit[a.team],pickups)
    for (const [drop,a] of pickups) {
      this.drops.splice(this.drops.indexOf(drop),1)
      a.route='home'
      a.carrying=true
    }
  }
  private move(a:Actor, target?:OrangeDrop, pickups?:Map<OrangeDrop,Actor>) {
    if (a.downUntil > this.time || a.marchAt > this.time) return
    if(this.boss?.phase==='active'){
      const dx=center.x+a.lane*1.9-a.x,dy=center.y+(a.team==='capi'?1:-1)*(7+Math.abs(a.lane))-a.y
      const distance=Math.hypot(dx,dy)
      if(distance){
        const step=Math.min(distance,this.stride(a))
        a.x+=dx/distance*step;a.y+=dy/distance*step
      }
      return
    }
    let x=a.spotX+(this.objectiveX-center.x), y=a.spotY
    const fruit=a.route==='out' ? target : undefined
    if (fruit) { x=fruit.x; y=fruit.y }
    const crossing=(a.y-center.y)*(a.team==='capi' ? 1 : -1)>28
    if (a.route==='home') {
      x=center.x+a.lane
      y=crossing || Math.abs(a.x-x)<3 ? spawnY[a.team] : center.y
    } else if (crossing) { x=center.x+a.lane; y=center.y }
    const dx = x - a.x, dy = y - a.y
    const distance = Math.hypot(dx, dy)
    if (distance < 1) {
      if (a.role === 'runner' || a.carrying || fruit) {
        if (a.route === 'home' && Math.abs(a.y - spawnY[a.team]) < 2) {
          this.deposit(a.team)
          a.route = 'out'
          a.carrying = false
        } else if (a.route === 'out' && !crossing) {
          if (fruit && pickups) {
            const other=pickups.get(fruit)
            // On a simultaneous pickup prefer the home approach, then stable identity.
            if (!other || (a.team===other.team ? a.id<other.id : a.team===fruit.team)) pickups.set(fruit,a)
            return
          }
          a.route = 'home'
          a.carrying = true
        }
      }
      return
    }
    const step=Math.min(distance,this.stride(a))
    a.x += dx / distance * step
    a.y += dy / distance * step
    if (Math.abs(dx) > 1) a.facing = Math.sign(dx)
  }
  private stride(a:Actor){
    const effect=this.tactics.effects[a.team]
    let bonus=0
    if(effect && effect.until>this.time && effect.ids.includes(a.id))
      bonus=effect.order==='atajo'?settings.shortcutSpeed:effect.order==='impulso'?settings.impulseSpeed:0
    const wave=this.timers.wave[a.team]>this.time?1.5:1
    const storm=this.timers.storm[a.team]>this.time?0.5:1
    return speed[a.role]*(1+bonus)*wave*storm/settings.tickHz
  }
  private attackTarget(actor: Actor, present: Actor[], hits?:Map<Actor,number>) {
    let target: Actor | undefined
    let bestDistance = Infinity
    for (const rival of present) {
      if (rival.team === actor.team) continue
      const distance = Math.hypot(rival.x - actor.x, rival.y - actor.y)
      if (distance >= 32) continue
      if (this.targetPolicy==='spread') {
        const guard=this.tactics.effects[rival.team]
        const shield=guard?.order==='guardia' && guard.until>this.time && guard.ids.includes(rival.id) ? rival.shield : 0
        if ((hits?.get(rival) ?? 0)>=rival.health+shield) continue
      }
      if (this.targetPolicy === 'first') return rival
      const difference = distance - bestDistance
      // Ignore floating-point noise when mirrored positions are equidistant.
      if (difference < -1e-9 || (Math.abs(difference) <= 1e-9 && target && rival.id < target.id)) {
        target = rival
        bestDistance = distance
      }
    }
    return target
  }
  private scoreAndFight() {
    const present = [...this.actors.values()].filter(a => a.downUntil <= this.time &&
      inside(a,this.objectiveX))
    const counts=zeros()
    for (const a of present) counts[a.team]=Math.min(this.pressureCap,counts[a.team]+1)
    this.pressure=counts
    const previousControl = this.control
    this.control = counts.capi === counts.ganso ? null : counts.capi > counts.ganso ? 'capi' : 'ganso'
    if (this.control) {
      this.score[this.control]++
      this.controlSeconds = this.control === previousControl ? this.controlSeconds + 1 : 1
    } else this.controlSeconds = 0
    if (this.boss?.phase==='active' || this.elapsed % (settings.tickHz * 2)) return
    const hits = new Map<Actor, number>()
    for (const a of present) {
      const target = this.attackTarget(a, present,hits)
      if (target) {
        a.attackAt = this.time
        a.facing = Math.sign(target.x-a.x) || a.facing
        hits.set(target, (hits.get(target) ?? 0)+(this.timers.drum[a.team]>this.time?2:1))
      }
    }
    for (const [a, damage] of hits)this.damage(a,damage)
  }
  private damage(a:Actor, damage:number){
    const effect=this.tactics.effects[a.team]
    const absorbed=effect?.order==='guardia' && effect.until>this.time && effect.ids.includes(a.id) ? Math.min(a.shield,damage) : 0
    a.shield-=absorbed
    this.redundantDamage+=Math.max(0,damage-absorbed-a.health)
    a.health -= damage-absorbed
    if (a.health > 0) return
    if (effect) effect.ids=effect.ids.filter(id=>id!==a.id)
    this.knockouts=this.knockouts.filter(k=>this.time-k.at<0.6)
    this.knockouts.push({x:Math.round(a.x), y:Math.round(a.y), at:this.time})
    a.downUntil = this.time + settings.respawnSeconds
    a.x = center.x + a.lane
    a.y = spawnY[a.team]
    a.route = 'out'
    a.carrying = false
    a.health = hp[a.role]
  }
  tick() {
    if (this.paused) return
    this.ticks++
    this.elapsed++
    if (this.phase !== 'celebrar') this.crocTick()
    if (this.phase === 'disputar') {
      if(this.boss){
        const before=this.boss.phase
        fightBoss(this.boss,this.time,this.actors.values(),(a,n)=>this.damage(a,n),a=>this.timers.drum[a.team]>this.time?2:1)
        if(before==='active' && this.boss.phase!=='active')this.boss.finishedAt=this.time
        if(before==='active' && this.boss.phase==='defeated'){
          const dealt=this.boss.damageBy
          for(const team of teams)if(dealt[team]>=dealt[team==='capi'?'ganso':'capi'])this.deposit(team,dealt.capi===dealt.ganso?1:2)
          this.note(bosses[this.boss.kind].name+' fuera de combate · recompensa en naranjas')
          if(this.croc.phase==='active'){this.croc.phase='defeated';this.croc.seconds=0}
        }
      }
      this.rainTick()
      this.moveAll()
      this.tacticsTick()
      if (this.elapsed % settings.tickHz === 0) this.scoreAndFight()
    }
    if (this.elapsed < period[this.phase] * settings.tickHz) return
    this.elapsed = 0
    if (this.phase === 'preparar') this.phase = 'disputar'
    else if (this.phase === 'disputar') {
      this.phase = 'celebrar'
      this.exhibition=teams.some(team=>this.time-(this.firstJoin[team] ?? this.time)<settings.exhibitionSeconds)
      this.tactics.effects={capi:null,ganso:null}
      this.tactics.stock=zeros()
      const diff = this.score.capi - this.score.ganso || this.oranges.capi - this.oranges.ganso
      this.winner = diff === 0 ? 'empate' : diff > 0 ? 'capi' : 'ganso'
      this.note(this.winner === 'empate' ? 'Ronda empatada' : 'Victoria de ' + names[this.winner])
    } else this.next()
  }
  snapshot(): Snapshot {
    const recentFalls=this.knockouts.filter(k=>this.time-k.at<0.6)
    return { seq: ++this.seq, roundId: this.roundId, phase: this.phase, eventType:this.eventType, autoRematch:true,
      boss:this.boss?structuredClone(this.boss):undefined,bossKind:this.eventType==='croc'?this.bossKind:undefined,
      nextEvent:rotation[this.roundId%rotation.length],slice:this.slice,cheers:{...this.cheers},
      left: Math.ceil(period[this.phase] - this.elapsed / settings.tickHz),
      time: this.time, paused: this.paused, score: { ...this.score }, oranges: { ...this.oranges },
      knockouts: recentFalls.length?recentFalls.map(k=>({...k})):undefined,
      chatBursts:this.chatBursts.filter(entry=>this.time-entry.at<4).map(entry=>({...entry})),
      lastPower:this.lastPower && this.time-this.lastPower.at<3 ? {...this.lastPower}:undefined,
      canAdvance:this.canAdvance, pressure:{...this.pressure}, exhibition:this.exhibition, tactics:structuredClone(this.tactics), control: this.control, controlSeconds: this.controlSeconds, winner: this.winner,
      units: Array.from(this.actors.values(), a => ({
        id: a.id, alias: a.alias, team: a.team, role: a.role, npc: a.npc,
        x: +a.x.toFixed(2), y: +a.y.toFixed(2), born: a.born, downUntil: a.downUntil,
        health: a.health, carrying: a.carrying, facing: a.facing, rank:a.rank, attackAt:a.attackAt
      })), waiting: this.pending.size, log: this.log.slice(), rain:this.rainState(), croc:structuredClone(this.croc),
      evolutions:this.evolutions.slice(), progressMessage:this.progressMessage }
  }
}
