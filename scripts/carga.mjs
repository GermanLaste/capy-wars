import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { mkdtemp,mkdir,writeFile,rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const reservation=createServer()
reservation.listen(0,'127.0.0.1');await once(reservation,'listening')
const port=reservation.address().port
await new Promise(resolve=>reservation.close(resolve))
const dir=await mkdtemp(join(tmpdir(),'capy-carga-'))
const server=spawn(process.execPath,['--import','tsx','src/server/main.ts'],{
  env:{...process.env,PORT:String(port),CAPY_ENSAYO:'0',CAPY_DATA_DIR:dir},windowsHide:true,stdio:['ignore','pipe','inherit']})
let browser
try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('No inició el servidor')})])
  browser=await chromium.launch({executablePath:process.env.CAPY_BROWSER??'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'})
  const page=await browser.newPage({viewport:{width:720,height:1280}})
  await page.goto('http://127.0.0.1:'+port+'/overlay')
  await page.locator('#scene[data-ready=true]').waitFor()
  const result=await page.evaluate(async()=>{
    const token=(await (await fetch('/api/session',{headers:{'x-capy-panel':'local'}})).json()).token
    const post=(route,data)=>fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json','x-capy-session':token},body:JSON.stringify(data)})
    for(let i=0;i<50;i++){
      const r=await post('command',{alias:'Test '+i,command:i%2?'!ganso':'!capi'})
      if(!r.ok)throw Error('Falló un alta')
    }
    const streaks=Array.from({length:20},()=>crypto.randomUUID())
    const start=performance.now(),sent=[],paint=[],latency=[],frames=[]
    let errors=0,dispatched=0,replied=0,maxQueue=0,lastSent=0
    const hud=document.querySelector('#order-stock')
    const observer=new MutationObserver(()=>{
      const cheer=Number(/!alentar (\d+) \/ /.exec(hud.textContent)?.[1]??0)
      requestAnimationFrame(()=>{
        while(paint.length<cheer && paint.length<sent.length)paint.push(performance.now()-sent[paint.length])
      })
    })
    observer.observe(hud,{childList:true,subtree:true})
    document.querySelector('#scene').addEventListener('arena-fps',e=>frames.push(e.detail))
    await Promise.all(Array.from({length:1000},(_,i)=>new Promise((resolve,reject)=>{
      setTimeout(async()=>{
        try{
          const n=Math.floor(i/50), kind=i%50, alias='Test '+(n*2)
          const at=performance.now()
          let request
          if(kind===0){sent.push(at);request=post('command',{alias,command:'!alentar'})}
          else if(kind===1 || kind===2)request=post('studio',{action:'gift',alias,design:'wave',streak:streaks[n],eventId:crypto.randomUUID(),stage:kind===1?'partial':'final',count:kind})
          else request=post('command',{alias:'Test '+kind,command:kind%2?'!ganso':'!capi'})
          dispatched++;lastSent=at;maxQueue=Math.max(maxQueue,dispatched-replied)
          const r=await request;await r.json();if(!r.ok)errors++
          replied++;latency.push(performance.now()-at);resolve()
        }catch(error){reject(error)}
      },Math.max(0,start+i*10-performance.now()))
    })))
    const end=performance.now()
    const until=end+3000
    while(paint.length<20 && performance.now()<until)await new Promise(r=>setTimeout(r,50))
    observer.disconnect()
    const p95=arr=>Math.round([...arr].sort((a,b)=>a-b)[Math.ceil(arr.length*.95)-1])
    const data=await (await fetch('/api/export')).json()
    return {units:document.querySelector('#scene').dataset.units,dispatched,replied,errors,
      dispatchSeconds:(lastSent-start)/1000,elapsedSeconds:(end-start)/1000,peakHttpPending:maxQueue,
      httpP95Ms:p95(latency),visibleCheers:paint.length,paintP95Ms:p95(paint),frames,summary:data.summary}
  })
  await mkdir('artifacts/visual/arena-06',{recursive:true})
  await writeFile('artifacts/visual/arena-06/rafaga.json',JSON.stringify(result,null,2))
  console.log(JSON.stringify(result))
  assert.equal(result.units,'52');assert.equal(result.errors,0);assert.equal(result.replied,1000)
  assert.equal(result.visibleCheers,20);assert.equal(result.summary.units.capi,40)
  assert.ok(result.paintP95Ms<=1000,'p95 hasta el HUD mayor a 1 segundo')
} finally {
  await browser?.close()
  if(server.exitCode===null && server.signalCode===null){const done=once(server,'exit');server.kill();await done}
  await rm(dir,{recursive:true,force:true})
}
