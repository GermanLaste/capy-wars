import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const origin=new URL(process.argv[2]??'http://127.0.0.1:3003').origin
if(new URL(origin).hostname!=='127.0.0.1')throw Error('El ensayo usa una instancia local.')
const path='artifacts/visual/arena-06'
await mkdir(path,{recursive:true})
const executablePath=[process.env.CAPY_BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({executablePath,headless:false,args:['--start-maximized','--disable-background-timer-throttling']})
const context=await browser.newContext({viewport:null})
const page=await context.newPage()
try {
  await page.goto(origin+'/ensayo')
  await page.bringToFront()
  await page.evaluate(()=>{
    const ws=new WebSocket('ws://'+location.host+'/stream')
    ws.onmessage=e=>window.demoState=JSON.parse(e.data)
  })
  const arena=page.frameLocator('#arena')
  let evidence=[]
  const shot=async(name)=>{await page.screenshot({path:path+'/'+name+'.png'})}
  const scene=async(name)=>{
    const before=await page.evaluate(()=>window.demoState?.studio.session)
    await page.locator('[data-scene="'+name+'"]').click()
    await page.waitForFunction(([name,before])=>window.demoState?.pilot===name && window.demoState.studio.session!==before,[name,before])
  }
  const observe=async(label)=>{
    const v=await page.evaluate(()=>{
      const s=window.demoState
      return {round:s.roundId,time:s.time,score:s.score,winner:s.winner,croc:s.croc.winner,
        oranges:s.oranges,cheers:s.cheers,queue:s.waiting,totals:s.support.totals,cue:s.support.cue,slice:s.slice}
    })
    evidence.push({label,...v});console.log(label,JSON.stringify(v));return v
  }
  await scene('libre')
  for(const [alias,cmd] of [['Luna','!ganso'],['Sol','!capi']]){
    await page.locator('#alias').fill(alias)
    await page.locator('[data-cmd="'+cmd+'"]').click()
    await page.waitForFunction(a=>window.demoState.units.some(u=>u.alias===a),alias)
  }
  await page.locator('[data-cmd="!alentar"]').click()
  await page.waitForFunction(()=>window.demoState.cheers.capi===1)
  await page.waitForFunction(()=>window.demoState.tactics.open,null,{timeout:50000})
  await page.locator('[data-cmd="!guardia"]').click()
  await page.waitForFunction(()=>window.demoState.tactics.votes.capi.guardia===1)
  await shot('voto');await observe('Voto gratuito')
  await scene('orden');await page.locator('#alias').fill('Capi 1')
  await page.waitForFunction(()=>window.demoState.tactics.open)
  await page.locator('[data-cmd="!guardia"]').click()
  await page.waitForFunction(()=>window.demoState.tactics.effects.capi?.order==='guardia')
  await shot('guardia-por-voto');await observe('Guardia activada con fruta y voto')
  await scene('revancha')
  await arena.locator('#rematch:visible').waitFor()
  assert.match(await arena.locator('#rematch').innerText(),/Gansos · 1 naranja/)
  await page.locator('#alias').fill('Luna')
  await page.locator('[data-cmd="!ganso"]').click()
  await page.waitForFunction(()=>window.demoState.waiting===1)
  await shot('revancha');await observe('Reserva de Luna')
  await page.waitForFunction(()=>window.demoState.roundId===2&&window.demoState.units.filter(u=>u.alias==='Luna').length===1)
  await observe('Luna desplegada')
  let score
  for(const [name,design] of [['ola','wave'],['bandera','flag']]){
    await scene(name)
    await arena.locator('#gift-rail[data-design="'+design+'"]').waitFor()
    const shown=await observe(name)
    assert.equal(shown.cue.end-shown.cue.start,2000)
    assert.equal(shown.croc,name==='ola'?null:'ganso')
    assert.equal(Number(await arena.locator('#scene').getAttribute('data-units')),12)
    await shot(name)
    await arena.locator('#gift-rail[data-design="'+design+'"]').waitFor({state:'hidden'})
    await page.waitForFunction(()=>window.demoState.time>=184)
    const end=await observe(name+' resuelta')
    assert.equal(end.croc,'ganso')
    if(score)assert.deepEqual(end.score,score);score=end.score
  }
  await scene('gajo')
  await page.waitForFunction(()=>window.demoState.slice?.phase==='active')
  await shot('gajo');await observe('Objetivo lateral')
  await page.locator('#pause').click()
  await arena.locator('#notice-title').getByText('Ronda en pausa').waitFor()
  await page.locator('#arena').evaluate(f=>f.contentWindow.location.reload())
  await arena.locator('#scene[data-ready=true]').waitFor()
  await arena.locator('#objective-title').getByText(/GAJO/).waitFor()
  await page.locator('#pause').click()
  await page.waitForFunction(()=>window.demoState.slice?.phase==='finished')
  await observe('Regreso al islote')
  const admin=await page.context().newPage()
  await admin.goto(origin+'/admin');await admin.bringToFront()
  await admin.locator('#alias').fill('Capi 1')
  await admin.locator('#roses').fill('3')
  await admin.locator('#partial').click()
  await admin.getByText(/Combo pendiente ×3/, {exact:false}).last().waitFor()
  await admin.screenshot({path:path+'/racha.png'})
  await admin.reload();await admin.locator('#gift:enabled').waitFor()
  assert.equal(await admin.locator('#alias').inputValue(),'Capi 1')
  await admin.locator('#gift').click()
  await admin.locator('#repeat').click()
  await admin.locator('#feedback').getByText(/Evento repetido/).waitFor()
  await admin.locator('#effects').click()
  await admin.locator('#gift').click()
  await admin.locator('#support-info').getByText(/Capibaras 6/).waitFor()
  await admin.locator('#aliases').click()
  await page.waitForFunction(()=>window.demoState.studio.aliasesHidden && !JSON.stringify(window.demoState).includes('Capi 1'))
  await admin.locator('#aliases').click()
  await admin.locator('#rehearse').click()
  await page.waitForFunction(()=>window.demoState.phase==='celebrar')
  const journal=await (await admin.request.get(origin+'/api/export')).json()
  assert.equal(journal.duplicates,1)
  assert.equal(journal.summary.units.capi,6)
  assert.equal(journal.summary.rounds,1)
  assert.deepEqual(Object.values(journal.streaks).map(r=>r.status).sort(),['muted','shown'])
  await writeFile(path+'/sesion-sintetica.json',JSON.stringify(journal,null,2)+'\n')
  await admin.locator('#effects').click()
  await admin.locator('#design').selectOption('parade')
  await page.waitForFunction(()=>window.demoState.phase==='celebrar' && window.demoState.left<=3)
  await admin.locator('#gift').click()
  await page.bringToFront()
  await arena.locator('#gift-rail[data-design="parade"]').waitFor()
  await shot('desfile');await observe('Desfile durante el resultado')
  await page.waitForFunction(()=>window.demoState.roundId===4)
  await arena.locator('#gift-rail[data-design="parade"]').waitFor({state:'hidden',timeout:1200})
  await admin.close();await page.bringToFront()
  await writeFile(path+'/recorrido.json',JSON.stringify(evidence,null,2)+'\n')
  await scene('libre')
  console.log('Demo verificada. La ventana queda abierta en ronda libre.')
} catch(error){
  console.error(error)
  await page.screenshot({path:path+'/incidencia.png'}).catch(()=>{})
  process.exitCode=1
  await browser.close()
}
