import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

const executablePath = [
  process.env.CAPY_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'
].find(path => path && existsSync(path))
if (!executablePath) throw Error('Indicá la ruta del navegador en CAPY_BROWSER.')
if (!existsSync('dist/overlay/index.html')) throw Error('Primero ejecutá npm run build.')

const reservation = createServer()
reservation.listen(0,'127.0.0.1')
await once(reservation,'listening')
const port = reservation.address().port
await new Promise(resolve => reservation.close(resolve))
const origin = 'http://127.0.0.1:' + port
const dataDir = await mkdtemp(join(tmpdir(),'capy-browser-'))
let browser, service
async function startService() {
  service = spawn(process.execPath,['--import','tsx','src/server/main.ts'],{
    env:{...process.env,PORT:String(port),CAPY_DATA_DIR:dataDir},windowsHide:true,stdio:['ignore','pipe','inherit']
  })
  await Promise.race([
    once(service.stdout,'data'),
    once(service,'exit').then(([code])=>{ throw Error('No arrancó el servidor de prueba: '+code) }),
    delay(15000,null,{ref:false}).then(()=>{ throw Error('Tiempo de inicio agotado') })
  ])
}
async function stopService() {
  if (!service || service.exitCode !== null || service.signalCode !== null) return
  const stopped=once(service,'exit')
  service.kill()
  await stopped
}
try {
  await startService()
  browser = await chromium.launch({executablePath,headless:true})
  const ctx = await browser.newContext({viewport:{width:390,height:700},reducedMotion:'reduce'})
  const admin = await ctx.newPage(), arena = await ctx.newPage()
  async function recordArena(name) {
    if (!process.env.CAPY_VIDEO) return async()=>{}
    const dir='artifacts/visual'
    const context=await browser.newContext({viewport:{width:390,height:700},recordVideo:{dir,size:{width:390,height:700}}})
    const page=await context.newPage()
    await page.goto(origin+'/overlay')
    await page.locator('#scene[data-ready=true]').waitFor()
    return async()=>{
      const video=page.video()
      await context.close()
      await video.saveAs(dir+'/'+name+'.webm')
      await video.delete()
    }
  }
  const errors = []
  for(const tab of [admin,arena]) tab.on('pageerror',e=>errors.push(e.message))
  await admin.goto(origin+'/admin')
  await arena.goto(origin+'/overlay')
  await arena.locator('#scene[data-ready=true]').waitFor()
  await mkdir('artifacts/visual',{recursive:true})
  await admin.getByLabel('Nombre del espectador').fill('Naranja')
  const hasVoice = await arena.evaluate(()=>window.speechSynthesis?.getVoices().some(v=>v.localService && /^es/i.test(v.lang)))
  if(hasVoice){
    await arena.locator('#audio-on').click()
    await arena.locator('#host-rail.talking').waitFor({timeout:7000})
    console.log('La voz española local inició reproducción en el navegador.')
  } else console.log('El navegador de prueba carece de voz española local; se verifican los subtítulos.')
  await admin.locator('#comment').fill('¡Vamos, carpinchos!')
  await admin.getByRole('button',{name:'Aprobar y leer'}).click()
  await arena.locator('#quote').getByText('¡Vamos, carpinchos!').waitFor()
  await admin.locator('#submit').click()
  await admin.locator('#roses').fill('3')
  await admin.locator('#gift').click()
  await arena.locator('#donors li').filter({hasText:'Naranja'}).getByText('🌹×3',{exact:true}).waitFor()
  await arena.locator('#field.storm').waitFor()
  await arena.screenshot({path:'artifacts/visual/cabina.png'})
  await admin.getByRole('button',{name:'Desactivar efectos'}).click()
  await arena.locator('#field.effects-off').waitFor()
  await admin.getByRole('button',{name:'Activar efectos'}).click()
  await arena.locator('#field.effects-off').waitFor({state:'hidden'})
  await admin.locator('#clear').click()
  await arena.locator('#bubble').waitFor({state:'hidden'})
  assert.match(await arena.locator('#event-timer').innerText(),/LLUVIA EN/)
  const send = admin.locator('#submit')
  await send.click()
  await arena.locator('#donors').getByText('Naranja',{exact:true}).waitFor()
  await mkdir('artifacts/visual',{recursive:true})
  await arena.screenshot({path:'artifacts/visual/entrada.png'})
  await send.click()
  await admin.getByText('Naranja ya está en Capibaras.').waitFor()
  assert.equal(await admin.locator('#people').innerText(),'1')
  await admin.getByRole('button',{name:/Simular 50/}).click()
  await arena.locator('#scene[data-units="53"]').waitFor()
  await arena.getByText('FIN DE RONDA',{exact:true}).waitFor({timeout:20000})
  assert.equal(await arena.locator('#scene').getAttribute('data-camera'),'arena')
  await admin.getByRole('button',{name:'Guardia',exact:false}).click({timeout:40000})
  await admin.getByText('Votaste guardia para Capibaras.').waitFor()
  await arena.getByText('!guardia · !atajo · !impulso').waitFor()
  await arena.screenshot({path:'artifacts/visual/votacion.png'})
  await arena.getByText(/^Capis · /).waitFor({timeout:10000})
  assert.match(await arena.locator('#notice-kind').innerText(),/GANSOS · SIN VOTOS/)
  const finishCrowd=await recordArena('cancha-50')
  await admin.getByRole('button',{name:/Adelantar lluvia/}).click({timeout:18000})
  await arena.getByText('Lluvia de naranjas',{exact:true}).waitFor()
  await arena.getByText(/RECOLECTÁ FRUTA/).waitFor()
  if(process.env.CAPY_VIDEO)await delay(4500)
  await arena.screenshot({path:'artifacts/visual/lluvia.png'})
  await finishCrowd()
  await admin.getByRole('button',{name:'Pausar ronda'}).click()
  await arena.getByText('Ronda en pausa',{exact:true}).waitFor()
  await arena.reload()
  await arena.locator('#scene[data-units="53"]').waitFor()
  await arena.getByText('Ronda en pausa',{exact:true}).waitFor()
  await admin.setViewportSize({width:1280,height:900})
  await admin.getByRole('button',{name:'Reanudar ronda'}).click()
  await arena.getByText('Lluvia de naranjas',{exact:true}).waitFor()
  await admin.screenshot({path:'artifacts/visual/panel.png'})
  const rehearse = admin.locator('#rehearse')
  for (let n=1;n<=10;n++) {
    if (n===4) await admin.locator('.pick[data-command="!ganso"]').click()
    await rehearse.click()
    await admin.getByText(new RegExp('Naranja · '+n*10+' XP ·')).waitFor()
    if (n===1) {
      // Queue the alias for the next (crocodile) round while the result is on screen.
      await send.click()
      await admin.locator('#croc:enabled').waitFor({timeout:35000})
      const finishSolo=await recordArena('cancha-solo')
      await admin.getByRole('button',{name:/Adelantar cocodrilo/}).click()
      await arena.getByText('¿Quién espanta al cocodrilo?').waitFor({timeout:45000})
      for(const team of ['capi','ganso']) assert.deepEqual(await arena.locator('#meter-'+team).evaluate(el=>[el.value,el.max]),[0,1])
      await arena.screenshot({path:'artifacts/visual/cocodrilo.png'})
      await admin.locator('#splash').click()
      await arena.getByText('Capibaras ganan Guardia').waitFor()
      await arena.screenshot({path:'artifacts/visual/salpicar.png'})
      if(process.env.CAPY_VIDEO)await delay(3500)
      await finishSolo()
    }
    if (n===3 || n===10) {
      const rank = n===3 ? 'Guerrero' : 'Legendario'
      await admin.getByText(rank,{exact:true}).waitFor()
      const notice = arena.locator('#notice[data-kind=evolution]')
      await notice.getByText('¡EVOLUCIONÓ! · '+rank.toUpperCase(),{exact:true}).waitFor()
      assert.equal(await notice.locator('strong').innerText(),'Naranja')
      assert.match(await notice.locator('img').getAttribute('src'),n===3 ? /capi-portrait/ : /ganso-portrait/)
      await arena.screenshot({path:'artifacts/visual/evolucion-'+rank+'.png'})
    }
  }
  await stopService()
  await startService()
  await admin.reload(); await arena.reload()
  await arena.locator('#scene[data-units="2"]').waitFor()
  await admin.getByLabel('Nombre del espectador').fill('NARANJA')
  await admin.getByText(/NARANJA · 100 XP ·/).waitFor()
  await admin.locator('.pick[data-command="!ganso"]').click()
  await send.click()
  await admin.getByText('NARANJA se unió a Gansos.',{exact:true}).waitFor()
  await arena.getByText('ENTRÓ A GANSOS · LEGENDARIO',{exact:true}).waitFor()
  assert.deepEqual(errors,[])
  console.log('Panel y overlay verificados: cabina, tormenta, salpicón, cámara fija, lluvia, pausa, evoluciones y persistencia.')
} finally {
  await browser?.close()
  await stopService()
  await rm(dataDir,{recursive:true,force:true})
}
