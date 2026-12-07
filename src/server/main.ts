import Fastify from 'fastify'
import files from '@fastify/static'
import { WebSocketServer, WebSocket } from 'ws'
import { randomBytes, randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { z } from 'zod'
import { Studio } from './studio'
import { studioAction } from '../contracts/studio'
import { Round } from '../game/round'
import { arenaCommandSchema, commandSchema } from '../contracts/arena'
import { localIdentity, profile, qualifyingSeconds } from '../contracts/progress'
import { Profiles } from './profiles'
import settings from '../../config/game.json'

const port = z.coerce.number().int().min(1).max(65535).parse(process.env.PORT || 3000)
const host = '127.0.0.1'
const authority = host + ':' + port
const origin = 'http://' + authority
const session = randomBytes(24).toString('hex')
const broadcastId = randomUUID()
const profiles = new Profiles(resolve(process.env.CAPY_DATA_DIR || 'data/simulator'))
const round = new Round(id => profiles.xp(id))
let settled = 0
let retryAfter = 0
round.progressMessage = profiles.warning

function settle() {
  if (round.phase !== 'celebrar' || settled === round.roundId) return true
  if (Date.now() < retryAfter) return false
  try {
    profiles.settle(broadcastId,round.roundId,round.eligible().map(a=>a.id))
    round.showAwards()
    settled = round.roundId
    round.progressMessage = profiles.warning
    return true
  } catch {
    retryAfter = Date.now()+1500
    round.progressMessage = 'Esperando guardar la XP. El resultado se conserva y se reintenta automáticamente.'
    return false
  }
}
function step() {
  if (!settle()) return false
  round.tick()
  return settle()
}
const studio = new Studio()
const snapshot = () => ({...round.snapshot(),studio:studio.snapshot()})
const app = Fastify({ bodyLimit: 2048 })
const connections = new WebSocketServer({ noServer: true, maxPayload: 1024 })
app.addHook('onRequest', async (req, res) => {
  if (req.headers.host !== authority) return res.code(403).send()
  if (req.method === 'POST' && (req.headers.origin !== origin || req.headers['x-capy-session'] !== session))
    return res.code(403).send({ text: 'Reabrí el panel local para operar.' })
})
app.get('/health', async () => ({ ok: true, game: 'CAPY WARS', version:'0.4.0', roundId: round.roundId, mode: 'simulador' }))
app.get('/api/session', async (req,res) => {
  res.header('Cache-Control','no-store')
  if(req.headers['x-capy-panel'] !== 'local') return res.code(403).send()
  return { token: session }
})
app.post('/api/command', async (req,res) => {
  const result = arenaCommandSchema.safeParse(req.body)
  if (!result.success) return res.code(400).send({ text: 'Revisá el alias y el comando: !capi, !ganso o !salpicar.' })
  const { command, alias } = result.data
  if (command === '!salpicar') return round.splash(alias)
  return round.join(alias, command === '!capi' ? 'capi' : 'ganso')
})
app.post('/api/studio', async (req,res) => {
  const parsed=studioAction.safeParse(req.body)
  if (!parsed.success) return res.code(400).send({text:'Revisá el alias, el texto o la cantidad de rosas.'})
  if (round.paused && (parsed.data.action==='gift' || parsed.data.action==='read'))
    return res.code(409).send({text:'Reanudá la ronda para simular eventos.'})
  return {text:studio.act(parsed.data)}
})
app.get('/api/studio/gifts', async () => studio.gifts())
app.post('/api/profile', async (req,res) => {
  const result = commandSchema.pick({alias:true}).safeParse(req.body)
  if (!result.success) return res.code(400).send({text:'Revisá el alias del espectador.'})
  return profile(profiles.xp(localIdentity(result.data.alias)))
})
// Fast-forward real simulation ticks. Each press completes one eligible test round.
app.post('/api/rehearse', async (req,res) => {
  const result = commandSchema.safeParse(req.body)
  if (!result.success || round.paused) return res.code(400).send({text:'Reanudá la partida y elegí un alias y un equipo.'})
  const {alias,command} = result.data
  const team = command === '!capi' ? 'capi' : 'ganso'
  const id = localIdentity(alias)
  const blocked = () => res.code(503).send({text:round.progressMessage})
  if (!settle()) return blocked()
  while (round.phase === 'celebrar') if (!step()) return blocked()
  round.join(alias,team)
  const actor = round.actors.get(id)!
  const tooLate = round.phase === 'disputar' && round.time-actor.born + settings.battle-round.elapsed/settings.tickHz < qualifyingSeconds
  const finishBattle = () => {
    while (round.phase !== 'celebrar') if (!step()) return false
    return true
  }
  if (!finishBattle()) return blocked()
  if (tooLate) {
    const closingRound = round.roundId
    while (round.roundId === closingRound) if (!step()) return blocked()
    round.join(alias,team)
    if (!finishBattle()) return blocked()
  }
  return {text:alias+' · '+profiles.xp(id)+' XP guardada.'}
})
app.post('/api/control', async (req,res) => {
  const result = z.object({ action: z.enum(['pause','resume','crowd','rain','croc']) }).safeParse(req.body)
  if (!result.success) return res.code(400).send({ text: 'Acción desconocida.' })
  const { action } = result.data
  if (action === 'croc') {
    if (!round.callCrocodile()) return res.code(409).send({ text: 'La invasión está disponible solo en una ronda de cocodrilo sin pausar.' })
    return { text: '¡El cocodrilo invade el islote!' }
  }
  if (action === 'rain') {
    if (!round.callRain()) return res.code(409).send({ text: 'Esperá una ronda en disputa con la lluvia disponible.' })
    return { text: '¡Se viene la lluvia de naranjas!' }
  }
  if (action === 'crowd') {
    if (round.paused) return res.code(409).send({ text: 'Reanudá la ronda para sumar espectadores.' })
    round.crowd()
    return { text: round.phase === 'celebrar' ? 'El grupo entra en la próxima ronda.' : 'Grupo de 50 espectadores en el estanque.' }
  }
  round.paused = action === 'pause'
  return { text: round.paused ? 'Ronda pausada.' : 'Ronda en marcha.' }
})
await app.register(files, { root: resolve('dist'), redirect: false })
app.get('/', async (_req,res) => res.redirect('/admin'))
for (const view of ['overlay','admin']) app.get('/' + view, async (_req,res) => res.sendFile(view + '/index.html'))
app.server.on('upgrade', (req,socket,head) => {
  if(req.url !== '/stream' || req.headers.host !== authority || req.headers.origin !== origin) {
    socket.destroy()
    return
  }
  connections.handleUpgrade(req,socket,head, client => {
    client.on('error', () => client.terminate())
    client.send(JSON.stringify(snapshot()))
  })
})
await app.listen({ host, port })
let ticks = 0
const timer = setInterval(() => {
  step()
  if(++ticks % (settings.tickHz/settings.snapshotHz) !== 0 || connections.clients.size === 0) return
  const packet = JSON.stringify(snapshot())
  for (const client of connections.clients) {
    if (client.readyState === WebSocket.OPEN && client.bufferedAmount < 128000) client.send(packet)
  }
}, 1000/settings.tickHz)
console.log('CAPY WARS · ' + origin + '/overlay · ' + origin + '/admin')
async function stop() {
  clearInterval(timer)
  for(const client of connections.clients) client.terminate()
  await app.close()
  connections.close()
}
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
