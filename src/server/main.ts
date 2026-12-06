import Fastify from 'fastify'
import files from '@fastify/static'
import { WebSocketServer, WebSocket } from 'ws'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
import { z } from 'zod'
import { Round } from '../game/round'
import { commandSchema } from '../contracts/arena'
import settings from '../../config/game.json'

const port = z.coerce.number().int().min(1).max(65535).parse(process.env.PORT || 3000)
const host = '127.0.0.1'
const authority = host + ':' + port
const origin = 'http://' + authority
const session = randomBytes(24).toString('hex')
const round = new Round()
const app = Fastify({ bodyLimit: 2048 })
const connections = new WebSocketServer({ noServer: true, maxPayload: 1024 })
app.addHook('onRequest', async (req, res) => {
  if (req.headers.host !== authority) return res.code(403).send()
  if (req.method === 'POST' && (req.headers.origin !== origin || req.headers['x-capy-session'] !== session))
    return res.code(403).send({ text: 'Reabrí el panel local para operar.' })
})
app.get('/health', async () => ({ ok: true, game: 'CAPY WARS', roundId: round.roundId, mode: 'simulador' }))
app.get('/api/session', async (req,res) => {
  res.header('Cache-Control','no-store')
  if(req.headers['x-capy-panel'] !== 'local') return res.code(403).send()
  return { token: session }
})
app.post('/api/command', async (req,res) => {
  const result = commandSchema.safeParse(req.body)
  if (!result.success) return res.code(400).send({ text: 'Usá un alias de 1 a 24 letras o números y escribí !capi o !ganso.' })
  const { command, alias } = result.data
  return round.join(alias, command === '!capi' ? 'capi' : 'ganso')
})
app.post('/api/control', async (req,res) => {
  const result = z.object({ action: z.enum(['pause','resume','crowd','rain']) }).safeParse(req.body)
  if (!result.success) return res.code(400).send({ text: 'Acción desconocida.' })
  const { action } = result.data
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
    client.send(JSON.stringify(round.snapshot()))
  })
})
await app.listen({ host, port })
let ticks = 0
const timer = setInterval(() => {
  round.tick()
  if(++ticks % (settings.tickHz/settings.snapshotHz) !== 0 || connections.clients.size === 0) return
  const packet = JSON.stringify(round.snapshot())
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
