import { chromium } from 'playwright-core'
import { mkdir,writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'

const origin=new URL(process.argv[2]??'http://127.0.0.1:3003').origin
assert.equal(new URL(origin).hostname,'127.0.0.1')
const minutes=Number(process.argv[3]??45)
assert.ok(Number.isInteger(minutes)&&minutes>=1)
const browser=await chromium.launch({executablePath:process.env.CAPY_BROWSER??'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true})
const dir='artifacts/visual/arena-06'
await mkdir(dir,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:720,height:1280}})
  let errors=[]
  page.on('pageerror',error=>errors.push(String(error)))
  await page.goto(origin+'/overlay');await page.locator('#scene[data-ready=true]').waitFor()
  await page.evaluate(()=>{
    window.sample={windows:0,smooth:0,gaps:0,packets:0,longest:0,frames:0}
    let prev=0
    document.querySelector('#scene').addEventListener('arena-fps',e=>{
      window.sample.windows++;window.sample.frames+=e.detail
      if(Math.round(e.detail)>=30)window.sample.smooth++
    })
    const token=fetch('/api/session',{headers:{'x-capy-panel':'local'}}).then(r=>r.json()).then(j=>j.token)
    let round=-1
    window.crowds=[]
    const socket=new WebSocket('ws://'+location.host+'/stream')
    socket.onmessage=async e=>{
      const s=JSON.parse(e.data)
      if(s.phase!=='celebrar'&&s.roundId!==round){
        round=s.roundId
        const result=await fetch('/api/control',{method:'POST',headers:{'Content-Type':'application/json','x-capy-session':await token},body:JSON.stringify({action:'crowd'})})
        window.crowds.push({round,accepted:result.ok})
      }
      const now=performance.now();if(prev)window.sample.longest=Math.max(window.sample.longest,now-prev)
      if(prev&&now-prev>1500)window.sample.gaps++
      prev=now;window.sample.packets++
    }
  })
  const start=Date.now(), samples=[]
  for(let i=1;i<=minutes;i++){
    await delay(Math.max(0,start+i*60000-Date.now()))
    const sample=await page.evaluate(()=>({...window.sample,units:document.querySelector('#scene').dataset.units,
      mode:document.querySelector('#mode').textContent,round:document.querySelector('#round').textContent,crowds:window.crowds.length}))
    samples.push({wallSeconds:Math.round((Date.now()-start)/1000),...sample})
    await writeFile(dir+'/sesion-carga-'+minutes+'min.json',JSON.stringify({viewport:'720x1280',metric:'actualizaciones del lienzo Phaser por segundo, redondeo al FPS más próximo',errors,samples},null,2))
    assert.equal(sample.mode,'MODO PRUEBA')
    assert.ok(i===1||sample.packets>samples[i-2].packets)
    if(i%5===0||i===minutes)console.log(i+' minutos · '+sample.packets+' snapshots · '+sample.gaps+' pausas de más de 1,5 s')
  }
  assert.deepEqual(errors,[])
  assert.ok(samples.at(-1).windows>=minutes*50,'Faltan muestras del lienzo')
}finally{await browser.close()}
