import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,writeFile} from 'node:fs/promises'
import {createServer} from 'node:net'
import {chromium} from 'playwright-core'
import WebSocket from 'ws'

const dir='artifacts/visual/invasiones'
await mkdir(dir,{recursive:true})
const slot=createServer().listen(0,'127.0.0.1')
await once(slot,'listening')
const port=slot.address().port
await new Promise(done=>slot.close(done))
const url='http://127.0.0.1:'+port
const server=spawn(process.execPath,['--import','tsx','scripts/cabina.ts'],{
  env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit'],windowsHide:true
})
let browser,stream
try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Falló la cabina')})])
  browser=await chromium.launch({executablePath:process.env.CAPY_BROWSER??'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'})
  const panel=await browser.newPage(),arena=await browser.newPage({viewport:{width:360,height:640}})
  const errors=[]
  for(const page of [panel,arena])page.on('pageerror',e=>errors.push(e.message))
  await Promise.all([panel.goto(url+'/admin'),arena.goto(url+'/overlay')])
  stream=new WebSocket('ws://127.0.0.1:'+port+'/stream',{origin:url})
  let latest
  stream.on('message',message=>{latest=JSON.parse(message)})
  await arena.locator('#scene[data-ready=true]').waitFor()
  const ledger=()=>fetch(url+'/api/export').then(r=>r.json())
  await panel.locator('#gift-team').selectOption('ganso')
  await panel.locator('#design').selectOption('flag')
  await panel.locator('#roses').fill('2')
  await panel.locator('#partial').click()
  await panel.locator('#gift-result').getByText(/pendiente/).waitFor()
  await panel.locator('#gift').click()
  await panel.locator('#gift-result').getByText(/ganso.*poder aplicado/).waitFor()
  await arena.locator('#g-score').getByText('4',{exact:true}).waitFor()
  await panel.locator('#repeat').click()
  await panel.locator('#gift-result').getByText(/repetido/).waitFor()
  await panel.locator('#submit').click() // The same alias now joins Capibaras.
  await panel.locator('#gift').click()
  await panel.locator('#gift-result').getByText(/capi.*poder aplicado/).waitFor()
  const data=await ledger()
  const grants=data.history.filter(row=>row.power).map(row=>row.power)
  assert.deepEqual(grants.map(g=>[g.team,g.count]),[['ganso',2],['capi',2]])
  assert.equal(data.duplicates,1)
  const results={}
  for(const [kind,name] of Object.entries({croc:'Cocodrilo',shark:'Tiburón',jelly:'Medusa',whale:'Ballena'})){
    await panel.locator('#boss-kind').selectOption(kind);await panel.locator('#boss-start').click()
    await arena.locator('#boss-name').getByText(new RegExp(name)).waitFor()
    await arena.locator('#boss-skill').getByText(/AVISO/).waitFor()
    if(kind==='shark'){
      await panel.locator('#pause').click()
      await arena.locator('#notice-title').getByText('Ronda en pausa',{exact:true}).waitFor()
      const meter=arena.locator('#shared-meter')
      const hp=await meter.getAttribute('value')
      await arena.reload()
      await arena.locator('#notice-title').getByText('Ronda en pausa',{exact:true}).waitFor()
      assert.equal(await meter.getAttribute('value'),hp)
      await panel.locator('#pause').click()
    }
    await arena.screenshot({path:dir+'/'+kind+'.png'})
    await arena.locator('#boss-skill').getByText(/IMPACTO/).waitFor()
    await arena.locator('#boss-status').waitFor({state:'hidden',timeout:22000})
    const {boss}=latest
    assert.equal(boss.phase,'defeated')
    for(const team of ['capi','ganso']){assert(boss.damageBy[team]>0);assert(boss.hitUnits[team]>0)}
    results[kind]={seconds:boss.finishedAt-boss.start,damage:boss.damageBy,hits:boss.hitUnits}
  }
  await panel.locator('#rehearse').click()
  await panel.locator('#feedback').getByText(/XP guardada/).waitFor()
  const settled=Object.values((await ledger()).rounds).at(-1)
  assert.equal(settled.boss.kind,'whale')
  assert.equal(settled.boss.phase,'defeated')
  assert.equal(settled.boss.hp,0)
  assert.deepEqual(settled.boss.hitUnits,results.whale.hits)
  assert.deepEqual(errors,[])
  await writeFile(dir+'/resultado.json',JSON.stringify({grants,duplicates:data.duplicates,results,errors},null,2))
  console.log(results)
}finally{stream?.close();await browser?.close();server.kill()}
