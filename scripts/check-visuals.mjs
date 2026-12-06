import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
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
const service = spawn(process.execPath,['--import','tsx','src/server/main.ts'],{
  env:{...process.env,PORT:String(port)},windowsHide:true,stdio:['ignore','pipe','inherit']
})
let browser
try {
  await Promise.race([
    once(service.stdout,'data'),
    once(service,'exit').then(([code])=>{ throw Error('No arrancó el servidor de prueba: '+code) }),
    delay(15000,null,{ref:false}).then(()=>{ throw Error('Tiempo de inicio agotado') })
  ])
  browser = await chromium.launch({executablePath,headless:true})
  const ctx = await browser.newContext({viewport:{width:390,height:700},reducedMotion:'reduce'})
  const admin = await ctx.newPage(), arena = await ctx.newPage()
  const errors = []
  for(const tab of [admin,arena]) tab.on('pageerror',e=>errors.push(e.message))
  await admin.goto(origin+'/admin')
  await arena.goto(origin+'/overlay')
  await arena.locator('#scene[data-ready=true]').waitFor()
  await admin.getByLabel('Nombre del espectador').fill('Naranja')
  const send = admin.getByRole('button',{name:'Enviar'})
  await send.click()
  await arena.getByText('Naranja',{exact:true}).waitFor()
  await mkdir('artifacts/visual',{recursive:true})
  await arena.screenshot({path:'artifacts/visual/entrada.png'})
  await send.click()
  await admin.getByText('Naranja ya está en Capibaras.').waitFor()
  assert.equal(await admin.locator('#people').innerText(),'1')
  await admin.getByRole('button',{name:/Simular 50/}).click()
  await arena.locator('#scene[data-units="53"]').waitFor()
  await admin.getByRole('button',{name:/Adelantar lluvia/}).click({timeout:18000})
  await arena.getByText('Lluvia de naranjas',{exact:true}).waitFor()
  await arena.getByText(/RECOLECTÁ FRUTA/).waitFor()
  await arena.screenshot({path:'artifacts/visual/lluvia.png'})
  await admin.getByRole('button',{name:'Pausar ronda'}).click()
  await arena.getByText('Ronda en pausa',{exact:true}).waitFor()
  await arena.reload()
  await arena.locator('#scene[data-units="53"]').waitFor()
  await arena.getByText('Ronda en pausa',{exact:true}).waitFor()
  await admin.setViewportSize({width:1280,height:900})
  await admin.getByRole('button',{name:'Reanudar ronda'}).click()
  await arena.getByText('Lluvia de naranjas',{exact:true}).waitFor()
  await admin.screenshot({path:'artifacts/visual/panel.png'})
  assert.deepEqual(errors,[])
  console.log('Entrada, duplicados, 50 espectadores, lluvia, pausa y reconexión comprobados en el navegador.')
} finally {
  await browser?.close()
  service.kill()
}
