import settings from '../../config/game.json'
import { center, names, spawnY, type Team, type Unit, type Pair, type Phase, type Snapshot, type Role, type Rain, type OrangeDrop } from '../contracts/arena'

const zeros = (): Pair => ({ capi: 0, ganso: 0 })
const roles: Role[] = ['guardian', 'runner', 'skirmisher']
const hp = { guardian: 5, runner: 3, skirmisher: 4 }
const speed = { guardian: 15, runner: 23, skirmisher: 19 }
const period = { preparar: settings.preparation, disputar: settings.battle, celebrar: settings.celebration }
function hash(key: string) {
  let n = settings.seed
  for (const letter of key) n = (Math.imul(n, 31) + letter.charCodeAt(0)) >>> 0
  // Disperse neighbouring simulator IDs across both axes of the island.
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b) >>> 0
  return (n ^ (n >>> 13)) >>> 0
}
type Actor = Unit & { lane: number, spotX: number, spotY: number, marchAt: number, route: 'out' | 'home' }

export class Round {
  roundId = 0
  phase: Phase = 'preparar'
  ticks = 0
  elapsed = 0
  paused = false
  seq = 0
  score = zeros()
  oranges = zeros()
  boost = zeros()
  control: Team | null = null
  winner: Snapshot['winner'] = null
  actors = new Map<string, Actor>()
  pending = new Map<string, { alias: string, team: Team }>()
  log: Snapshot['log'] = []
  private logId = 0
  private nextRole = zeros()
  private rainStart = settings.rainAtBattleSecond
  private drops: OrangeDrop[] = []

  constructor() { this.next() }
  get time() { return this.ticks / settings.tickHz }
  note(text: string, team?: Team) {
    this.log.unshift({ id: ++this.logId, text, team })
    this.log.length = Math.min(this.log.length, 12)
  }
  private next() {
    this.roundId++
    this.phase = 'preparar'
    this.elapsed = 0
    this.score = zeros()
    this.oranges = zeros()
    this.boost = zeros()
    this.nextRole = zeros()
    this.control = null
    this.winner = null
    this.rainStart = settings.rainAtBattleSecond
    this.drops = []
    this.actors.clear()
    this.add('npc:capi', 'NPC Termal', 'capi', true)
    this.add('npc:ganso', 'NPC Bocina', 'ganso', true)
    this.note('Comienza la ronda ' + this.roundId)
    for (const [id, choice] of this.pending) this.add(id, choice.alias, choice.team)
    this.pending.clear()
  }
  private add(id: string, alias: string, team: Team, npc = false) {
    const n = hash(this.roundId + '/' + id)
    const role = npc ? 'guardian' : roles[this.nextRole[team]++ % roles.length]
    const lane = (n % 23) - 11
    const actor: Actor = {
      id, alias, team, role, npc, x: center.x + lane, y: spawnY[team], born: this.time,
      downUntil: 0, health: hp[role], carrying: false, facing: team === 'capi' ? 1 : -1,
      lane, spotX: center.x + (n % 85) - 42, spotY: center.y + ((n >>> 8) % 45) - 22,
      marchAt: this.time + (this.phase === 'preparar' ? settings.preparation - this.elapsed/settings.tickHz : 0)
        + (id.startsWith('sim:') ? ((n >>> 16) % 40) / 10 : 0), route: 'out'
    }
    this.actors.set(id, actor)
  }
  join(alias: string, team: Team, key = 'local:' + alias.normalize('NFC').toLocaleLowerCase('es')) {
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
  rainState(): Rain {
    const battleTime = this.elapsed / settings.tickHz
    const startsIn = this.rainStart - battleTime
    if (this.phase === 'celebrar' || (this.phase === 'disputar' && startsIn <= -settings.rainDuration))
      return { phase: 'finished', seconds: 0, drops: [] }
    if (this.phase === 'preparar' || startsIn > settings.rainWarning)
      return { phase: 'scheduled', seconds: 0, drops: [] }
    if (startsIn > 0) return { phase: 'warning', seconds: Math.ceil(startsIn), drops: [] }
    return { phase: 'active', seconds: Math.ceil(settings.rainDuration + startsIn), drops: this.drops.slice() }
  }
  callRain() {
    if (this.paused || this.phase !== 'disputar' || this.rainState().phase !== 'scheduled') return false
    this.rainStart = this.elapsed / settings.tickHz + settings.rainWarning
    return true
  }
  private rainTick() {
    const age = this.elapsed - Math.round(this.rainStart * settings.tickHz)
    if (age < 0) return
    if (age >= settings.rainDuration * settings.tickHz) { this.drops.length = 0; return }
    if (age === 0) this.note('¡Lluvia de naranjas en el islote!')
    if (age % (3 * settings.tickHz) !== 0) return
    const wave = age / (3 * settings.tickHz)
    const offset = (hash(this.roundId + '/fruta/' + wave) % 37) - 18
    for (const team of ['capi', 'ganso'] as const) {
      const side = team === 'capi' ? 1 : -1
      this.drops.push({ id: wave * 2 + (side + 1) / 2, team,
        x: center.x + side * offset, y: center.y + side * 16, landedAt: this.time + .75 })
    }
  }
  private move(a: Actor) {
    if (a.downUntil > this.time || a.marchAt > this.time) return
    const dir = a.team === 'capi' ? -1 : 1
    let x = a.spotX, y = a.spotY
    const fruit = a.route === 'out' ? this.drops.find(d => d.team === a.team && d.landedAt <= this.time) : undefined
    if (fruit) { x = fruit.x; y = fruit.y }
    const crossing = (a.y - center.y) * dir < -28
    if (a.route === 'home') {
      x = center.x + a.lane
      y = crossing || Math.abs(a.x - x) < 3 ? spawnY[a.team] : center.y
    } else if (crossing) {
      x = center.x + a.lane
      y = center.y
    }
    const dx = x - a.x, dy = y - a.y
    const distance = Math.hypot(dx, dy)
    if (distance < 1) {
      if (a.role === 'runner' || a.carrying || fruit) {
        if (a.route === 'home' && Math.abs(a.y - spawnY[a.team]) < 2) {
          this.oranges[a.team]++
          if (this.oranges[a.team] % 3 === 0) this.boost[a.team] = this.time + settings.reinforcementSeconds
          a.route = 'out'
          a.carrying = false
        } else if (a.route === 'out' && !crossing) {
          if (fruit) this.drops.splice(this.drops.indexOf(fruit), 1)
          a.route = 'home'
          a.carrying = true
        }
      }
      return
    }
    const step = Math.min(distance, speed[a.role] * (this.boost[a.team] > this.time ? 1.3 : 1) / settings.tickHz)
    a.x += dx / distance * step
    a.y += dy / distance * step
    if (Math.abs(dx) > 1) a.facing = Math.sign(dx)
  }
  private scoreAndFight() {
    const present = [...this.actors.values()].filter(a => a.downUntil <= this.time &&
      Math.abs(a.y - center.y) < 27 && Math.abs(a.x - center.x) < 52)
    const counts = zeros()
    for (const a of present) counts[a.team]++
    this.control = counts.capi === counts.ganso ? null : counts.capi > counts.ganso ? 'capi' : 'ganso'
    if (this.control) this.score[this.control]++
    if (this.elapsed % (settings.tickHz * 2)) return
    const hits = new Map<Actor, number>()
    for (const a of present) {
      const target = present.find(b => b.team !== a.team && Math.hypot(b.x - a.x, b.y - a.y) < 32)
      if (target) hits.set(target, (hits.get(target) ?? 0) + 1)
    }
    for (const [a, damage] of hits) {
      a.health -= damage
      if (a.health > 0) continue
      a.downUntil = this.time + settings.respawnSeconds
      a.x = center.x + a.lane
      a.y = spawnY[a.team]
      a.route = 'out'
      a.carrying = false
      a.health = hp[a.role]
    }
  }
  tick() {
    if (this.paused) return
    this.ticks++
    this.elapsed++
    if (this.phase === 'disputar') {
      this.rainTick()
      for (const a of this.actors.values()) this.move(a)
      if (this.elapsed % settings.tickHz === 0) this.scoreAndFight()
    }
    if (this.elapsed < period[this.phase] * settings.tickHz) return
    this.elapsed = 0
    if (this.phase === 'preparar') this.phase = 'disputar'
    else if (this.phase === 'disputar') {
      this.phase = 'celebrar'
      const diff = this.score.capi - this.score.ganso || this.oranges.capi - this.oranges.ganso
      this.winner = diff === 0 ? 'empate' : diff > 0 ? 'capi' : 'ganso'
      this.note(this.winner === 'empate' ? 'Ronda empatada' : 'Victoria de ' + names[this.winner])
    } else this.next()
  }
  snapshot(): Snapshot {
    return { seq: ++this.seq, roundId: this.roundId, phase: this.phase,
      left: Math.ceil(period[this.phase] - this.elapsed / settings.tickHz),
      time: this.time, paused: this.paused, score: { ...this.score }, oranges: { ...this.oranges },
      boost: { ...this.boost }, control: this.control, winner: this.winner,
      units: Array.from(this.actors.values(), a => ({
        id: a.id, alias: a.alias, team: a.team, role: a.role, npc: a.npc,
        x: +a.x.toFixed(2), y: +a.y.toFixed(2), born: a.born, downUntil: a.downUntil,
        health: a.health, carrying: a.carrying, facing: a.facing
      })), waiting: this.pending.size, log: this.log.slice(), rain: this.rainState() }
  }
}
