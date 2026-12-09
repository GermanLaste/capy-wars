import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { chromium } from 'playwright-core'

const dir='artifacts/visual/programa'
await mkdir(dir,{recursive:true})
const socket=createServer()
socket.listen(0,'127.0.0.1');await once(socket,'listening')
const port=socket.address().port
await new Promise(resolve=>socket.close(resolve))
const origin='http://127.0.0.1:'+port
const recordDir=await mkdtemp(join(tmpdir(),'capy-record-prueba-'))
const server=spawn(process.execPath,['--import','tsx','src/server/main.ts'],{env:{...process.env,PORT:String(port),CAPY_ENSAYO:'1',CAPY_RECORD_DIR:recordDir},windowsHide:true,stdio:['ignore','pipe','inherit']})
let browser
try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Falló el servidor')})])
  browser=await chromium.launch({executablePath:process.env.CAPY_BROWSER??'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'})
  const panel=await browser.newPage({viewport:{width:1280,height:900}})
  const arena=await browser.newPage({viewport:{width:360,height:640}})
  const errors=[];for(const page of [arena,panel])page.on('pageerror',e=>errors.push(e.message))
  await Promise.all([panel.goto(origin+'/admin'),arena.goto(origin+'/overlay')])
  const card=arena.locator('#program-card')
  const mode=name=>arena.locator('#program-card[data-mode="'+name+'"]:visible').waitFor()
  const air=name=>panel.locator('[data-air="'+name+'"]').click()
  const cmd=name=>panel.locator('[data-command-show="'+name+'"]').click()
  await panel.locator('#demo-program').click()
  await panel.locator('[data-air="repetir"]:enabled').waitFor()
  await arena.locator('#audio-on').click()
  await arena.locator('#host-rail.talking').waitFor()
  await air('repetir');await mode('replay');await card.getByText(/Oficial/).waitFor()
  assert.match(await arena.locator('#program-detail').innerText(),/33–35 · Gansos/)
  assert.match(await arena.locator('#program-command').innerText(),/34–33 · Capibaras/)
  await arena.screenshot({path:dir+'/repeticion.png'})
  await air('ocultar')
  await air('lancha');await mode('boat')
  assert.equal(await arena.locator('#replay-field').isVisible(),false)
  await panel.locator('#alias').fill('Ganso 1')
  await panel.getByText('Participar con el alias elegido').click()
  await cmd('!puente')
  await arena.locator('#program-title').getByText('Relevo al muelle').waitFor({timeout:12000})
  await cmd('!relevo');await arena.screenshot({path:dir+'/lancha.png'})
  await arena.locator('#program-title').getByText('Gansos al muelle').waitFor({timeout:18000})
  await air('lancha');await arena.locator('#program-detail').getByText(/Huella de/).waitFor()
  await air('ocultar')
  await cmd('!fruta');await mode('pledge');await arena.screenshot({path:dir+'/desafio.png'})
  await air('tapa');await mode('cover');await cmd('!tapa2')
  await arena.screenshot({path:dir+'/tapa.png'})
  await air('centro');await mode('desk')
  await arena.locator('#radio-caption:visible').getByText(/Yo me quedo con el centro/).waitFor()
  await arena.locator('#program-kicker').getByText(/EL CORREDOR/).waitFor({timeout:8500})
  await arena.locator('#radio-caption:visible').getByText(/Seguí al corredor/).waitFor()
  await arena.locator('#program-command').getByText(/entregas/).waitFor({timeout:8500})
  await panel.locator('#comment').fill('Mirá al corredor. La naranja ya está en camino.')
  const response=arena.waitForResponse(r=>r.url().includes('/radio/comentario/'))
  await panel.locator('#read').click()
  const wav=await response
  const hasModel=existsSync('data/voz/es_ES-davefx-medium.onnx')
  if(hasModel){
    assert.equal(wav.status(),200);const bytes=await wav.body();assert.equal(bytes.subarray(0,4).toString(),'RIFF')
    await writeFile(dir+'/comentario.wav',bytes)
    await arena.locator('#host-rail.talking').waitFor()
  }
  await panel.locator('#voice').click();await arena.locator('#host-rail.talking').waitFor({state:'hidden'})
  const muted=await arena.request.get(wav.url());assert.equal(muted.status(),404)
  await panel.locator('#aliases').click();await arena.locator('#bubble').waitFor({state:'hidden'})
  await panel.locator('#formatos').scrollIntoViewIfNeeded();await panel.screenshot({path:dir+'/cabina.png'})
  await panel.setViewportSize({width:375,height:812})
  assert(await panel.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'El panel móvil tiene desborde horizontal')
  await panel.screenshot({path:dir+'/movil.png'})
  assert.deepEqual(errors,[]);console.log('Seis formatos, portada votada, récord, audio, silencio, privacidad y panel móvil verificados.')
}finally{
  await browser?.close()
  if(server.exitCode===null)server.kill()
  await rm(recordDir,{recursive:true,force:true})
}
