import {bossKinds,bosses} from '../contracts/boss'
import Fastify from 'fastify'
import project from '../../package.json'
import files from '@fastify/static'
import { WebSocketServer, WebSocket } from 'ws'
import { randomBytes, randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { z } from 'zod'
import { publicSnapshot } from './presentation'
import { Support, identity } from './support'
import type { Side, GiftInput } from '../contracts/support'
import { Studio } from './studio'
import { studioAction } from '../contracts/studio'
import { Round } from '../game/round'
import { Programa } from '../game/programa'
import { raceStore } from './record-lancha'
import { Radio } from './radio'
import { gifts } from '../contracts/support'
import { arenaCommandSchema, commandSchema, names } from '../contracts/arena'
import { localIdentity, profile, qualifyingSeconds, awardXP } from '../contracts/progress'
import { Profiles } from './profiles'
import settings from '../../config/game.json'

const port = z.coerce.number().int().min(1).max(65535).parse(process.env.PORT || 3000)
const host = '127.0.0.1'
const authority = host + ':' + port
const origin = 'http://' + authority
const session = randomBytes(24).toString('hex')
const pilotEnabled = process.env.CAPY_ENSAYO === '1'
const manual = process.env.CAPY_MANUAL === '1'
const profileRoot = pilotEnabled ? mkdtempSync(resolve(tmpdir(),'capy-piloto-')) : resolve(process.env.CAPY_DATA_DIR || (manual?'data/manual':'data/simulator'))
let broadcastId = randomUUID()
let profiles = new Profiles(profileRoot)
const createRound=(seed=settings.seed)=>new Round(id=>profiles.xp(id),seed,settings.pressureCap,'first',manual)
let round = createRound()
if(manual&&!pilotEnabled)round.paused=true
const sessionRoot=resolve(profileRoot,'sessions')
let support=new Support(sessionRoot,process.env.CAPY_LIVE_ID || broadcastId,settings.seed)
const records=raceStore(resolve(process.env.CAPY_RECORD_DIR || (pilotEnabled?'data/cabina':profileRoot)))
const radio=new Radio()
let program=new Programa(records.read(),records.save)
function both<T>(act:(r:Round)=>T){
  const result=act(round)
  if(program.replay.branch)act(program.replay.branch)
  return result
}
let settled = 0
let retryAfter = 0
round.progressMessage = profiles.warning

function settle() {
  if (round.phase !== 'celebrar' || settled === round.roundId) return true
  if (Date.now() < retryAfter) return false
  try {
    profiles.settle(broadcastId,round.roundId,round.eligible().map(a=>a.id))
    support.finish(broadcastId+'/'+round.roundId,{round:round.roundId,run:broadcastId,winner:round.winner,exhibition:round.exhibition,
      score:round.score,oranges:round.oranges,cheers:round.cheers,participants:[...round.actors.values()].filter(u=>!u.npc).map(u=>({alias:u.alias,team:u.team})),
      scene,event:round.eventType,croc:round.croc,
      boss:round.boss && {kind:round.boss.kind,phase:round.boss.phase,hp:round.boss.hp,maxHp:round.boss.maxHp,
        duration:round.boss.finishedAt===undefined?undefined:round.boss.finishedAt-round.boss.start,
        damageBy:round.boss.damageBy,hitUnits:round.boss.hitUnits},
      orders:round.orderHistory,xp:round.eligible().map(a=>({alias:a.alias,awarded:awardXP}))})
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
  if(!round.paused){
    if(!manual)program.replay.before(round)
    round.tick()
    program.after(round)
  }
  return settle()
}
let studio = new Studio()
let scene: 'revancha' | 'ola' | 'bandera' | 'orden' | 'gajo' | 'libre' | 'programa' | 'parejo' | 'poderes' | 'jefes' = 'libre'
const powersEnabled=()=>!manual&&(scene==='poderes'||scene==='libre'||scene==='parejo'||scene==='jefes')
function context(side:Side='neutral'){
  return {run:broadcastId,round:round.roundId,side,paused:round.paused,effects:studio.snapshot().effectsEnabled,
    afterPlay:round.phase==='celebrar' || round.croc.seconds>0 && ['defeated','escaped','tied'].includes(round.croc.phase) || round.tactics.resultUntil>round.time,
    powered:powersEnabled(),closing:round.phase==='celebrar',paired:scene==='ola'||scene==='bandera'}
}
function receiveGift(input:GiftInput){
  const actor=round.actors.get(identity(input.alias,input.participant))
  const ambiguous=!input.participant && actor && [...round.actors.values()].some(u=>u.id!==actor.id && localIdentity(u.alias)===localIdentity(input.alias))
  return support.gift(input,context(ambiguous?'neutral':actor?.team??input.testTeam),
    (design,team,count)=>both(r=>r.applyPower(design,team,count)))
}
const snapshot = () => publicSnapshot({...round.snapshot(),manualMode:manual,giftsPowered:powersEnabled(),program:program.snapshot(round,!!studio.snapshot().aliasesHidden),progressMessage:round.progressMessage||support.warning||program.warning,studio:studio.snapshot(),support:support.snapshot(),...(pilotEnabled ? {pilot:scene,powersAvailable:!manual} : {})}, session)
const app = Fastify({ bodyLimit: 2048 })
const connections = new WebSocketServer({ noServer: true, maxPayload: 1024 })
app.addHook('onRequest', async (req, res) => {
  if (req.headers.host !== authority) return res.code(403).send()
  if (req.method === 'POST' && (req.headers.origin !== origin || req.headers['x-capy-session'] !== session))
    return res.code(403).send({ text: 'Reabrí el panel local para operar.' })
})
app.get('/health', async () => ({ ok: true, game: 'CAPY WARS', version:project.version, roundId: round.roundId, mode: 'simulador' }))
app.get('/api/session', async (req,res) => {
  res.header('Cache-Control','no-store')
  if(req.headers['x-capy-panel'] !== 'local') return res.code(403).send()
  return { token: session }
})
app.post('/api/command', async (req,res) => {
  const result = arenaCommandSchema.safeParse(req.body)
  if (!result.success) return res.code(400).send({ text: 'Revisá el alias y el comando de equipo, salpicón o voto.' })
  const {command,alias,participant}=result.data
  const id=identity(alias,participant)
  const apply=(r:Round)=>{
    switch(command){
      case '!salpicar': return r.splash(alias,id)
      case '!alentar': return r.cheer(alias,id)
      case '!guardia': return r.vote(alias,'guardia',id)
      case '!atajo': return r.vote(alias,'atajo',id)
      case '!impulso': return r.vote(alias,'impulso',id)
      case '!capi':case '!ganso':return r.join(alias,command==='!capi'?'capi':'ganso',id)
      default:return {text:r===round?program.command(r,id,command):''}
    }
  }
  const reply=both(apply)
  support.record({type:'command',run:broadcastId,round:round.roundId,tick:round.ticks,...result.data,result:reply.text})
  both(r=>r.recordChat(command))
  return reply
})
app.post('/api/studio', async (req,res) => {
  const parsed=studioAction.safeParse(req.body)
  if (!parsed.success){
    if((req.body as {action?:unknown}|null)?.action==='gift')support.reject()
    return res.code(400).send({text:'Revisá el alias, el festejo o la cantidad del regalo.'})
  }
  if(parsed.data.action==='gift'){
    if(manual)return res.code(409).send({text:'En modo manual, usá Bengala de tribuna para reconocer apoyos.'})
    try{return {text:receiveGift(parsed.data)}}catch{
      return res.code(503).send({text:support.warning||'No se pudo confirmar el regalo. Reintentá el mismo evento.'})
    }
  }
  if(parsed.data.action==='order-gift'){
    if(manual)return res.code(409).send({text:'En modo manual se vota por chat.'})
    const {alias,participant,order,eventId,stage,roundId}=parsed.data
    if(stage==='partial')return {status:'partial',text:'Regalo de orden pendiente de confirmar.'}
    if(roundId!==round.roundId)return {status:'closed',text:'Ese regalo pertenece a una ronda anterior.'}
    const id=identity(alias,participant)
    const result=both(r=>r.vote(alias,order,id,eventId))
    support.record({type:'order-gift',run:broadcastId,round:roundId,tick:round.ticks,participant:id,order,eventId,result:result.status})
    return result
  }
  if(parsed.data.action==='flare'){
    if(!manual||round.paused)return res.code(409).send({text:'La bengala está disponible en emisión manual sin pausa.'})
    const result=studio.act(parsed.data)
    if(result.startsWith('Bengala'))support.record({type:'flare',run:broadcastId,round:round.roundId,tick:round.ticks,alias:parsed.data.alias,side:parsed.data.team})
    return {text:result}
  }
  if (round.paused && parsed.data.action==='read')
    return res.code(409).send({text:'Reanudá la ronda para simular eventos.'})
  return {text:studio.act(parsed.data)}
})
app.get('/api/studio/gifts', async () => support.donors())
app.post('/api/programa',async(req,res)=>{
  const input=z.object({action:z.enum(['lancha','tapa','repetir','jugada','centro','corredor','ocultar']),community:z.string().trim().min(1).max(24).regex(/^[\p{L}\p{N} -]+$/u).default('Estanque local')}).safeParse(req.body)
  if(!input.success)return res.code(400).send({text:'Revisá el formato y el nombre de la comunidad.'})
  const {action,community}=input.data
  if(round.paused && action!=='ocultar')return res.code(409).send({text:'Reanudá la ronda.'})
  if(action==='lancha')return {text:program.startRace(round,community)}
  if(action==='tapa')return {text:program.showCover(round)}
  if(action==='repetir')return {text:program.replay.play(round.time)}
  if(action==='jugada'){
    if(!program.highlight.play(round))return res.code(409).send({text:'La jugada se puede mostrar al comienzo del resultado.'})
    support.record({type:'highlight',run:broadcastId,round:round.roundId,tick:round.ticks})
    return {text:'Mejor jugada al aire durante tres segundos.'}
  }
  if(action==='ocultar'){program.hide();return {text:'Volvés a la cancha.'}}
  return {text:program.desk(round,action)}
})
app.get('/radio/cortina/:key',async(req,res)=>{
  const {key}=req.params as {key:string}
  if(!/^[a-z]+$/.test(key))return res.code(404).send()
  return res.sendFile(key+'.mp3',resolve('assets/radio'))
})
app.get('/radio/comentario/:session/:id',async(req,res)=>{
  const params=req.params as {session:string,id:string}
  const current=()=>{
    const s=studio.snapshot()
    return !round.paused&&!s.muted&&!s.aliasesHidden&&s.session===params.session&&s.comment?.voice&&String(s.comment.id)===params.id?s.comment:null
  }
  const line=current()
  res.header('Cache-Control','no-store')
  if(!line)return res.code(404).send()
  try{
    const audio=await radio.read(params.session+'/'+params.id,line.text)
    if(!current())return res.code(410).send()
    return res.type('audio/wav').send(audio)
  }catch{return res.code(503).send()}
})
app.get('/api/export',async (_req,res)=>res.header('Cache-Control','no-store').header('Content-Disposition','attachment; filename="capy-sesion.json"').send(support.export()))
for(const effect of ['ola','bandera']){
  app.get('/media/tribuna/'+effect+'.webm',async (_req,res)=>res.sendFile('obs-'+effect+'.webm',resolve('docs/piloto-live')))
}
if (pilotEnabled) {
  app.get('/ensayo', async (_req,res) => res.sendFile('index.html',resolve('scripts/piloto')))
  for(const effect of ['ola','bandera']){
    app.get('/ensayo/'+effect+'.webm',async (_req,res)=>res.redirect('/media/tribuna/'+effect+'.webm'))
  }
  app.post('/api/ensayo',async (req,res)=>{
    const parsed=z.object({scene:z.enum(['revancha','ola','bandera','orden','gajo','libre','programa','parejo','poderes','jefes']),
      boss:z.enum(bossKinds).optional(),earlyVote:z.boolean().optional()}).safeParse(req.body)
    if (!parsed.success) return res.code(400).send({text:'Escena desconocida.'})
    if(parsed.data.scene==='gajo' && !settings.sliceEnabled)return res.code(409).send({text:'El gajo está apagado en la configuración.'})
    scene=parsed.data.scene
    broadcastId=randomUUID()
    support.close()
    const seed=scene==='programa'?757:settings.seed
    support=new Support(sessionRoot,broadcastId,seed)
    profiles=new Profiles(resolve(profileRoot,broadcastId))
    round=createRound(seed)
    studio=new Studio()
    program=new Programa(records.read(),records.save)
    studio.act({action:'effects-on'})
    settled=0
    retryAfter=0
    const addTeams=()=>{
      for(let n=1;n<=7;n++)round.join('Capi '+n,'capi')
      for(let n=1;n<=3;n++)round.join('Ganso '+n,'ganso')
    }
    if(scene==='programa'){
      const addCrews=()=>{
        for(let i=1;i<=4;i++){
          for(const side of ['capi','ganso'] as const){
            const alias=(side==='capi'?'Capi ':'Ganso ')+i
            round.join(alias,side)
            support.record({type:'command',run:broadcastId,round:round.roundId,tick:round.ticks,alias,command:'!'+side})
          }
        }
      }
      addCrews()
      while(round.phase!=='celebrar'){
        if(round.tactics.open && settings.voteStarts.includes(round.elapsed/settings.tickHz)){
          const eventId=round.tactics.ballot==='gift'?randomUUID():undefined
          if(round.vote('Capi 1','impulso',undefined,eventId).status==='voted')
            support.record({type:eventId?'order-gift':'command',run:broadcastId,round:round.roundId,tick:round.ticks,alias:'Capi 1',order:'impulso',eventId,command:eventId?undefined:'!impulso'})
        }
        program.replay.before(round);round.tick();program.after(round)
      }
      if(!settle())return res.code(503).send({text:round.progressMessage})
      while(round.roundId===1)round.tick()
      for(let i=0;i<settings.preparation*settings.tickHz;i++)round.tick()
    }else if(scene==='parejo'||scene==='poderes'||scene==='jefes'){
      for(let i=1;i<=5;i++){
        round.join('Capi '+i,'capi');round.join('Ganso '+i,'ganso')
      }
      if(scene==='jefes'){
        while(round.roundId===1)round.tick()
        round.bossKind=parsed.data.boss??'croc'
        const start=parsed.data.earlyVote?settings.voteStarts[0]-2:settings.crocAtBattleSecond-settings.crocWarning
        while(round.elapsed<start*settings.tickHz || round.phase==='preparar')round.tick()
      }
    }else if(scene!=='libre'){
      addTeams()
      if(scene!=='revancha' && scene!=='orden'){
        while(round.roundId===1)round.tick()
      }
      if(scene==='gajo'){
        while(round.roundId===2)round.tick()
      }
      const start=scene==='revancha' ? 103 : scene==='gajo' ? 288 : scene==='orden' ? 80 : 170
      while(round.time<start)round.tick()
    }
    support.record({type:'preset',scene,boss:scene==='jefes'?round.bossKind:undefined,tick:round.ticks,round:round.roundId,run:broadcastId,seed:round.seed})
    return {text:'Escena lista.',scene}
  })
}
app.post('/api/profile', async (req,res) => {
  const result = arenaCommandSchema.pick({alias:true,participant:true}).safeParse(req.body)
  if (!result.success) return res.code(400).send({text:'Revisá el alias del espectador.'})
  return profile(profiles.xp(identity(result.data.alias,result.data.participant)))
})
// Fast-forward real simulation ticks. Each press completes one eligible test round.
app.post('/api/rehearse', async (req,res) => {
  if(manual&&!pilotEnabled)return res.code(409).send({text:'El adelanto de rondas está reservado al ensayo.'})
  const result = commandSchema.safeParse(req.body)
  if (!result.success || round.paused) return res.code(400).send({text:'Reanudá la partida y elegí un alias y un equipo.'})
  const {alias,command} = result.data
  support.record({type:'rehearse',run:broadcastId,round:round.roundId,tick:round.ticks,alias,command})
  const team = command === '!capi' ? 'capi' : 'ganso'
  const id = localIdentity(alias)
  const blocked = () => res.code(503).send({text:round.progressMessage})
  if (!settle()) return blocked()
  if(round.phase==='celebrar')both(r=>r.join(alias,team))
  while (round.phase === 'celebrar') if (!step()) return blocked()
  both(r=>r.join(alias,team))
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
    both(r=>r.join(alias,team))
    if (!finishBattle()) return blocked()
  }
  return {text:alias+' · '+profiles.xp(id)+' XP guardada.'}
})
app.post('/api/control', async (req,res) => {
  const result = z.object({ action: z.enum(['pause','resume','crowd','rain','croc']) }).safeParse(req.body)
  if (!result.success) return res.code(400).send({ text: 'Acción desconocida.' })
  const { action } = result.data
  support.record({type:'control',run:broadcastId,round:round.roundId,tick:round.ticks,action})
  if (action === 'croc') {
    if (!both(r=>r.callCrocodile())) return res.code(409).send({ text: 'La invasión está disponible en una ronda de jefe sin pausar.' })
    return { text: bosses[round.bossKind].name+' se acerca al islote.' }
  }
  if (action === 'rain') {
    if (!both(r=>r.callRain())) return res.code(409).send({ text: 'Esperá una ronda en disputa con la lluvia disponible.' })
    return { text: '¡Se viene la lluvia de naranjas!' }
  }
  if (action === 'crowd') {
    if(manual&&!pilotEnabled)return res.code(409).send({text:'La multitud sintética está reservada al ensayo.'})
    if (round.paused) return res.code(409).send({ text: 'Reanudá la ronda para sumar espectadores.' })
    both(r=>r.crowd())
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
function advanceArena(){
  if(pilotEnabled && !manual && !round.paused && (scene==='ola' || scene==='bandera')){
    if(round.ticks===177*settings.tickHz)receiveGift({alias:'Ganso 1',count:1,eventId:randomUUID(),design:scene==='ola'?'wave':'flag'})
    if(round.ticks===179*settings.tickHz){
      const result=round.splash('Ganso 1')
      support.record({type:'command',run:broadcastId,round:round.roundId,tick:round.ticks,alias:'Ganso 1',command:'!salpicar',result:result.text})
    }
  }
  step()
  support.advance(context())
  const cue=support.snapshot().cue
  if(cue && cue.side!=='neutral')program.gift(round.roundId,gifts[cue.design].name+' · '+names[cue.side])
}
// Measure elapsed time against a monotonic clock. Timer precision varies on Windows.
const tickMs=1000/settings.tickHz
let previous=performance.now(),accumulated=0
const timer=setInterval(()=>{
  const now=performance.now()
  accumulated+=Math.min(250,now-previous)
  previous=now
  let publish=false
  while(accumulated>=tickMs){
    advanceArena()
    accumulated-=tickMs
    if(++ticks % (settings.tickHz/settings.snapshotHz)===0)publish=true
  }
  if(!publish || connections.clients.size===0)return
  const packet = JSON.stringify(snapshot())
  for (const client of connections.clients) {
    if (client.readyState === WebSocket.OPEN && client.bufferedAmount < 128000) client.send(packet)
  }
}, Math.max(5,Math.floor(tickMs/3)))
console.log('CAPY WARS · ' + origin + '/overlay · ' + origin + '/admin')
async function stop() {
  clearInterval(timer)
  radio.close()
  support.close()
  for(const client of connections.clients) client.terminate()
  await app.close()
  connections.close()
}
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
