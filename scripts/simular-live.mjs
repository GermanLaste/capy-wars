import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {mkdir,writeFile} from 'node:fs/promises'
import {createServer} from 'node:net'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import WebSocket from 'ws'

const dir=process.env.CAPY_LIVE_DIR??'artifacts/visual/live'
const manual=process.env.CAPY_LIVE_MANUAL==='1'
await mkdir(dir,{recursive:true})
let port=process.env.CAPY_LIVE_PORT
if(!port){
  const slot=createServer().listen(0,'127.0.0.1')
  await once(slot,'listening')
  port=String(slot.address().port)
  await new Promise(resolve=>slot.close(resolve))
}
const origin='http://127.0.0.1:'+port
const server=process.env.CAPY_LIVE_PORT ? undefined : spawn(process.execPath,['--import','tsx','scripts/cabina.ts'],{
  env:{...process.env,PORT:String(port),CAPY_MANUAL:manual?'1':'0'},stdio:['ignore','pipe','inherit'],windowsHide:true
})
let browser,context,stream,state,token
const timeline=[], errors=[], latency=[]
const dispatch=async (route,body,expected=200)=>{
  const start=performance.now()
  const response=await fetch(origin+'/api/'+route,{method:'POST',
    headers:{origin,'content-type':'application/json','x-capy-session':token},body:JSON.stringify(body)})
  const result=await response.json()
  latency.push(performance.now()-start)
  assert.equal(response.status,expected,JSON.stringify(result))
  timeline.push({time:state?.time,route,body,result})
  return result
}
const until=async (condition,label)=>{
  const end=performance.now()+30000
  while(!condition()){
    if(performance.now()>end)throw Error('Tiempo agotado: '+label+' · ronda '+state?.roundId+' · '+state?.time)
    await delay(40)
  }
}
const at=time=>until(()=>state?.time>=time,'segundo '+time)
const command=(alias,command)=>dispatch('command',{alias,command})
const gift=(alias,design,count=1)=>dispatch('studio',{action:'gift',alias,design,count,eventId:randomUUID()})
try{
  if(server)await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Falló la cabina')})])
  token=(await fetch(origin+'/api/session',{headers:{'x-capy-panel':'local'}}).then(r=>r.json())).token
  browser=await chromium.launch({executablePath:process.env.CAPY_BROWSER??'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'})
  const viewport={width:720,height:1280}
  context=await browser.newContext({viewport,...(process.env.CAPY_VIDEO?{recordVideo:{dir,size:viewport}}:{})})
  const arena=await context.newPage()
  await arena.addInitScript(()=>{
    const tracks=window.liveTestTracks=[]
    window.Audio=new Proxy(window.Audio,{construct(Audio,args){
      const track=new Audio(...args)
      if(/\/(muelle|marea)-/.test(track.src))tracks.push(track)
      return track
    }})
  })
  async function playing(name){
    await arena.waitForFunction(name=>{
      const tracks=window.liveTestTracks
      const current=tracks.find(track=>track.src.includes('/'+name+'-'))
      return current?.currentTime>0 && !current.paused && tracks.every(track=>track===current||track.paused)
    },name)
  }
  arena.on('pageerror',e=>errors.push(e.message))
  const sounds=[]
  arena.on('response',r=>{if(r.ok() && /\/assets\/(marea|muelle)-/.test(r.url()))sounds.push(r.url().split('/').at(-1))})
  await arena.goto(origin+'/overlay'+(manual?'?emision=manual':''))
  await arena.locator('#scene[data-ready=true]').waitFor()
  stream=new WebSocket('ws://127.0.0.1:'+port+'/stream',{origin})
  stream.on('message',raw=>{state=JSON.parse(raw)})
  await until(()=>state,'primera instantánea')
  assert.equal(!!state.manualMode,manual)
  await arena.locator('#audio-on').click()
  await arena.locator('#host-rail.talking').waitFor()
  await until(()=>sounds.some(s=>s.startsWith('muelle-')),'audio normal')
  await playing('muelle')
  const previousSession=state.studio.session
  await dispatch('ensayo',{scene:'jefes',boss:'croc',earlyVote:true})
  await until(()=>state.pilot==='jefes'&&state.studio.session!==previousSession,'escena de jefes')
  const wave=Array.from({length:40},(_,i)=>['Tribuna '+(i+1),i%2?'!ganso':'!capi'])
  for(let i=0;i<wave.length;i+=8)await Promise.all(wave.slice(i,i+8).map(([alias,team])=>command(alias,team)))
  await until(()=>state.units.filter(u=>!u.npc).length===50,'50 espectadores')
  const originalNames=state.units.filter(u=>!u.npc).map(u=>[u.id,u.alias]).sort()
  for(let i=0;i<4;i++)await command('Capi 1','!capi')
  await arena.locator('#chat-bursts').getByText(/!capi ×/).waitFor()
  assert.equal((await command('Capi 1','!ganso')).status,'existing')
  await dispatch('command',{alias:'Capi 1',command:'!inventado'},400)
  await until(()=>state.tactics.open&&state.tactics.ballot==='chat','votación por chat')
  assert.equal((await command('Capi 1','!guardia')).status,'voted')
  assert.equal((await command('Ganso 1','!impulso')).status,'voted')
  await arena.locator('#order-title').getByText(/por chat/).waitFor()
  await arena.screenshot({path:dir+'/00-voto-chat.png'})
  await arena.locator('#boss-name').getByText(/Cocodrilo/).waitFor()
  await until(()=>state.boss?.phase==='active','invasión')
  assert.equal(state.boss.maxHp,322)
  assert.equal((await command('Capi 1','!salpicar')).status,'splashed')
  assert.equal((await command('Capi 1','!salpicar')).status,'existing')
  assert.equal((await command('Ganso 1','!salpicar')).status,'splashed')
  await until(()=>sounds.some(s=>s.startsWith('marea-')),'audio de invasión')
  await playing('marea')
  await arena.locator('#boss-skill').getByText(/IMPACTO/).waitFor()
  const labels=Number(await arena.locator('#scene').getAttribute('data-names'))
  assert.equal(labels,24)
  await arena.screenshot({path:dir+'/01-invasion.png'})
  const seen=new Set()
  for(let i=0;i<4;i++){
    await at(177.5+i*4)
    for(const alias of await arena.locator('#arena-rosters li').allTextContents())seen.add(alias)
  }
  assert.equal(seen.size,50)
  console.log('50 espectadores · invasión, comandos y música verificados.')

  await dispatch('studio',{action:'read',alias:'Tribuna 3',text:'¡Ese coletazo se sintió en todo el estanque!'})
  await arena.locator('#quote').getByText(/coletazo/).waitFor()
  for(const alias of ['Capi 1','Ganso 1','Tribuna 3','Tribuna 4','Tribuna 5','Tribuna 6']){
    assert.match((await command(alias,'!alentar')).text,/Ovación/)
  }
  assert.match((await command('Tribuna 3','!alentar')).text,/ya cuenta/)
  await arena.locator('#order-stock').getByText(/!alentar 3 \/ 3/).waitFor()

  const combo={action:'gift',alias:'Capi 1',design:'flag',streak:randomUUID()}
  await at(185)
  await until(()=>state.boss?.phase==='defeated' || state.boss?.phase==='escaped','fin de invasión')
  await playing('muelle')
  if(manual){
    const before=await fetch(origin+'/api/export').then(r=>r.json())
    const panel=await context.newPage()
    await panel.goto(origin+'/admin')
    await panel.locator('#flare-alias').fill('Tribuna 3')
    await panel.locator('#flare-send').click()
    await panel.locator('#flare-result').getByText(/Bengala al aire/).waitFor()
    await arena.locator('#flare-name').getByText('¡Gracias, Tribuna 3!',{exact:true}).waitFor()
    await arena.screenshot({path:dir+'/02-bengala.png'})
    await panel.close()
    const after=await fetch(origin+'/api/export').then(r=>r.json())
    assert.deepEqual(after.summary.units,before.summary.units)
    assert.equal(after.history.filter(e=>e.type==='flare').length,1)
    assert.match((await dispatch('studio',{...combo,eventId:randomUUID(),count:1},409)).text,/manual/i)
    assert.equal(await arena.locator('#gift-menu').isVisible(),false)
  }else{
  const scoreBefore=state.score.capi
  await dispatch('studio',{...combo,eventId:randomUUID(),stage:'partial',count:1})
  await until(()=>state.support.partial===1,'parcial en la tribuna')
  assert.equal(state.support.totals.capi,0)
  const final={...combo,eventId:randomUUID(),stage:'final',count:3}
  assert.match((await dispatch('studio',final)).text,/poder aplicado/)
  await arena.locator('#power-label').getByText(/×3/).waitFor()
  await arena.locator('#gift-thanks').getByText('¡Gracias, Capi 1! · Racha ×3',{exact:true}).waitFor()
  await arena.locator('#gift-ranking li').first().getByText('Capi 1',{exact:true}).waitFor()
  assert.ok(state.score.capi>=scoreBefore+6)
  await arena.screenshot({path:dir+'/02-combo.png'})
  assert.match((await dispatch('studio',final)).text,/repetido/i)
  assert.match((await dispatch('studio',{...final,eventId:randomUUID()})).text,/repetido/i)
  await gift('Ganso 1','wave',2)
  await gift('Capi 2','storm')
  await at(192)
  await gift('Ganso 2','parade',2)
  await at(199)
  await gift('Capi 3','fireflies')
  }
  await until(()=>state.tactics.open && state.tactics.ballot===(manual?'chat':'gift'),'ventana de votación')
  const ballotGift=(alias,order,eventId=randomUUID(),stage='final')=>
    dispatch('studio',{action:'order-gift',alias,order,eventId,stage,roundId:state.roundId})
  if(manual){
    await dispatch('studio',{action:'order-gift',alias:'Capi 1',order:'guardia',eventId:randomUUID(),roundId:state.roundId},409)
    assert.equal((await command('Capi 1','!guardia')).status,'voted')
  }else{
  const voteId=randomUUID()
  assert.equal((await ballotGift('Capi 1','guardia',randomUUID(),'partial')).status,'partial')
  assert.equal((await command('Capi 1','!guardia')).status,'wrong-source')
  assert.equal((await ballotGift('Capi 1','guardia',voteId)).status,'voted')
  assert.equal((await ballotGift('Tribuna 1','impulso',voteId)).status,'duplicate')
  }
  for(const [alias,vote] of [['Capi 2','guardia'],['Tribuna 1','impulso'],
    ['Ganso 1','atajo'],['Ganso 2','atajo'],['Tribuna 2','impulso']]){
    assert.equal((await (manual?command(alias,'!'+vote):ballotGift(alias,vote))).status,'voted')
  }
  assert.equal((await (manual?command('Capi 1','!impulso'):ballotGift('Capi 1','impulso'))).status,'existing')
  await arena.locator('#order-title').getByText(manual?/por chat/:/regalos simulados/).waitFor()
  await arena.screenshot({path:dir+'/03-votacion.png'})
  if(!manual){
    await at(206);await gift('Ganso 3','comet',2)
    await at(213);await gift('Capi 4','confetti')
  }
  await at(217)
  await arena.locator('#order-title').getByText('Resultado de la orden').waitFor()
  await arena.locator('#order-rows').getByText(/Guardia ganó 2–1/).waitFor()
  await arena.screenshot({path:dir+'/03-resultado-orden.png'})
  await at(220)
  if(!manual)await gift('Ganso 4','drum')
  console.log(manual?'Dos votaciones por chat y bengala comprobadas.':'Ocho regalos, racha repetida, ovaciones y votación comprobados.')
  await dispatch('control',{action:'pause'})
  await until(()=>state.paused,'pausa')
  await arena.waitForFunction(()=>window.liveTestTracks.every(track=>track.paused))
  assert.equal((await command('Capi 2','!capi')).status,'paused')
  await arena.reload()
  await arena.locator('#notice-title').getByText(/pausa/i).waitFor()
  await dispatch('control',{action:'resume'})
  await arena.locator('#audio-on').click()
  await playing('muelle')
  await until(()=>state.phase==='celebrar','resultado')
  const closing={score:state.score,winner:state.winner}
  await arena.screenshot({path:dir+'/04-cierre.png'})
  assert.equal((await command('Capi 1','!ganso')).status,'queued')
  if(manual){
    assert.ok(state.program.canHighlight)
    assert.match((await dispatch('programa',{action:'jugada'})).text,/tres segundos/)
    await arena.locator('#program-card[data-mode=highlight]:visible').waitFor()
    await arena.screenshot({path:dir+'/04-jugada.png'})
    const start=state.time
    await until(()=>!state.program.highlight,'fin de la repetición')
    assert.ok(state.time-start<=3.2)
    assert.deepEqual(state.score,closing.score)
    await dispatch('programa',{action:'jugada'},409)
  }else assert.match((await gift('Ganso 1','flag',2)).text,/revancha/)
  await until(()=>state.roundId===3,'revancha')
  const returning=state.units.filter(u=>u.alias==='Capi 1')
  assert.equal(returning.length,1)
  assert.equal(returning[0].team,'ganso')
  assert.equal(state.units.filter(u=>!u.npc).length,50)
  assert.deepEqual(state.units.filter(u=>!u.npc).map(u=>[u.id,u.alias]).sort(),originalNames)
  assert.equal(state.score.ganso,manual?0:4)
  await arena.locator('#g-score').getByText(manual?'0':'4',{exact:true}).waitFor()
  await arena.screenshot({path:dir+'/05-revancha.png'})

  const exportData=await fetch(origin+'/api/export').then(r=>r.json())
  const round=Object.values(exportData.rounds).find(r=>r.round===2)
  assert.deepEqual(round.score,closing.score)
  assert.equal(round.boss.kind,'croc')
  const voted=round.orders.filter(row=>row.window===72)
  assert.deepEqual(voted.map(row=>[row.team,row.votes]),[
    ['capi',{guardia:2,atajo:0,impulso:1}],['ganso',{guardia:0,atajo:2,impulso:1}]
  ])
  const grants=exportData.history.filter(e=>e.power).map(e=>e.power)
  assert.equal(new Set(grants.map(e=>e.design)).size,manual?0:8)
  assert.equal(grants.length,manual?0:9)
  assert.equal(exportData.duplicates,manual?0:2)
  assert.deepEqual(errors,[])
  const p95=Math.round([...latency].sort((a,b)=>a-b)[Math.ceil(latency.length*.95)-1])
  const result={manual,viewers:50,labels,rotatingAliases:seen.size,aliasesPreserved:originalNames.length,requests:timeline.length,p95Ms:p95,closing,boss:round.boss,orders:round.orders,
    grants,duplicates:exportData.duplicates,units:exportData.summary.units,music:[...new Set(sounds)],errors}
  await writeFile(dir+'/resultado.json',JSON.stringify(result,null,2))
  await writeFile(dir+'/eventos.json',JSON.stringify(timeline,null,2))
  const video=arena.video()
  if(video){
    await context.close()
    await video.saveAs(dir+'/ensayo.webm')
  }
  console.log(JSON.stringify(result))
}finally{stream?.close();await browser?.close();server?.kill()}
