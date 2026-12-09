import {bosses,bossKinds} from '../contracts/boss'
import {applyTheme,theme} from '../contracts/tema'
import './style.css'
import './produccion.css'
import { connect, clock, phases } from '../contracts/live'
import { teams, names, type Snapshot } from '../contracts/arena'
import { studioAction } from '../contracts/studio'
import { designs, gifts, powerRules, type Design } from '../contracts/support'
import { profile } from '../contracts/progress'
applyTheme()
const el=(id:string)=>document.getElementById(id)!
const input=(id:string)=>el(id) as HTMLInputElement
const bossSelect=el('boss-kind') as HTMLSelectElement
for(const key of bossKinds)bossSelect.add(new Option(bosses[key].name+' · '+bosses[key].ability,key))
el('boss-start').onclick=async()=>{if(await send('ensayo',{scene:'jefes',boss:bossSelect.value}))input('alias').value='Capi 1'}
const giftSelect=el('design') as HTMLSelectElement
for(const design of designs){
  const gift=gifts[design], option=new Option(gift.emoji,design)
  option.title=gift.name+' · '+gift.effect+' · '+gift.seconds+' s'
  option.setAttribute('aria-label',option.title)
  giftSelect.add(option)
}
let token='', online=false, busy=false, state:Snapshot|undefined
function feedback(text:string,error=false){el('feedback').textContent=text;el('feedback').classList.toggle('error',error)}
function buttons(){
  for (const id of ['read','skip','clear','voice','gift','partial','repeat','cheer','aliases','effects','music','hits','demo-even','demo-powers','boss-start','flare-send']) {
    const requiresRunning = id==='read' || id==='cheer' || id==='flare-send'
    const control=el(id) as HTMLButtonElement
    control.disabled=(id==='repeat' && !lastGift) || !online || !token || busy || (requiresRunning && !!state?.paused)
  }
  el('votes').hidden=!state?.tactics.open
  el('vote-source').textContent=state?.tactics.ballot==='gift'?'Confirmar regalo de voto simulado':'Votar por chat'
  for (const b of Array.from(document.querySelectorAll<HTMLButtonElement>('[data-vote]'))) b.disabled=!online || !token || busy || !!state?.paused
  const splash = el('splash') as HTMLButtonElement
  const program=state?.program
  for(const b of Array.from(document.querySelectorAll<HTMLButtonElement>('[data-air],[data-command-show],#demo-program'))){
    b.disabled=!online||!token||busy||!program||!!state?.paused
    if(b.dataset.air==='repetir'&&!program?.hasReplay)b.disabled=true
    if(b.dataset.air==='jugada'&&!program?.canHighlight)b.disabled=true
    if(b.dataset.air==='tapa'&&!program?.cover)b.disabled=true
    const command=b.dataset.commandShow
    if((command==='!puente'||command==='!orilla')&&program?.race?.phase!=='voto')b.disabled=true
    if(command==='!relevo'&&program?.race?.phase!=='carrera')b.disabled=true
    if((command==='!tapa1'||command==='!tapa2')&&!program?.coverOpen)b.disabled=true
    if(b.dataset.air==='lancha'&&(program?.race?.phase==='voto'||program?.race?.phase==='carrera'))b.disabled=true
  }
  splash.hidden = state?.croc.phase !== 'active'
  splash.disabled = !online || !token || busy || !!state?.paused;
  (el('rain') as HTMLButtonElement).disabled = !online || !token || busy || !!state?.paused ||
    !state?.canAdvance || state.rain?.phase !== 'scheduled';
  (el('croc') as HTMLButtonElement).disabled = !online || !token || busy || !!state?.paused ||
    !state?.canAdvance || state.croc?.phase !== 'scheduled'
  for(const id of ['pause','crowd','submit','rehearse'])
    (el(id) as HTMLButtonElement).disabled=!online || !token || busy || (id!=='pause' && !!state?.paused)
}
async function authenticate(){
  const r=await fetch('/api/session',{headers:{'x-capy-panel':'local'},cache:'no-store'})
  if(!r.ok)throw Error('Reabrí el panel para volver a conectarte.')
  token=(await r.json()).token
  buttons()
}
async function send(path:string,payload:object){
  if(busy)return
  busy=true;buttons()
  try{
    const post=()=>fetch('/api/'+path,{method:'POST',headers:{'content-type':'application/json','x-capy-session':token},body:JSON.stringify(payload)})
    let result=await post()
    if(result.status===403){await authenticate();result=await post()}
    const data=await result.json()
    feedback(data.text,!result.ok)
    if(path==='studio' && 'action' in payload && payload.action==='gift')el('gift-result').textContent=data.text
    if(path==='studio' && 'action' in payload && payload.action==='flare')el('flare-result').textContent=data.text
    if (result.ok && (path==='command' || path==='rehearse')) await readProfile()
    return result.ok
  }catch{feedback('Se interrumpió la conexión con el juego.',true)}
  finally{busy=false;buttons()}
}
const picks=Array.from(document.querySelectorAll<HTMLButtonElement>('.pick'))
for(const btn of Array.from(document.querySelectorAll<HTMLButtonElement>('[data-air],[data-command-show],#demo-program'))){
  btn.onclick=async()=>{
    if(btn.id==='demo-program'){
      if(await send('ensayo',{scene:'programa'})){input('alias').value='Ganso 1';void readProfile()}
    }
    else if(btn.dataset.air)await send('programa',{action:btn.dataset.air,community:input('community').value.trim()||'Estanque local'})
    else await send('command',{alias:input('alias').value.trim(),command:btn.dataset.commandShow})
    el('format-feedback').textContent=el('feedback').textContent
  }
}
function select(){
  for(const b of picks){
    const active=theme[b.dataset.command==='!ganso'?'ganso':'capi'].command===input('cmd').value.trim().toLowerCase()
    b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))
  }
}
picks.forEach(b=>b.onclick=()=>{input('cmd').value=theme[b.dataset.command==='!ganso'?'ganso':'capi'].command;select()})
input('cmd').oninput=select
input('cmd').value=theme.capi.command
let revision = 0
let lookup: ReturnType<typeof setTimeout>
async function readProfile() {
  const alias = input('alias').value.trim(), request = ++revision
  const show = (p: ReturnType<typeof profile> | null, message?: string) => {
    if (request !== revision || input('alias').value.trim() !== alias) return
    el('rank').textContent = p?.rank ?? '—'
    el('xp-summary').textContent = message ?? (p ? alias+' · '+p.xp+' XP'+(p.next ? ' · Faltan '+(p.next-p.xp)+' XP' : ' · Evolución máxima') : 'Ingresá un alias válido para consultar su progreso.')
    const bar = el('xp-bar') as HTMLProgressElement
    bar.max = p?.next ?? 100
    bar.value = Math.min(p?.xp ?? 0,bar.max)
  }
  if (!alias) return show(null)
  if (!token) return show(null,'Conectá el panel para consultar el progreso.')
  try {
    const response = await fetch('/api/profile',{method:'POST',headers:{'content-type':'application/json','x-capy-session':token},body:JSON.stringify({alias})})
    if (!response.ok) return show(null,'No se pudo consultar el progreso ('+response.status+').')
    show(await response.json())
  } catch { show(null,'No se pudo consultar el progreso. Revisá la conexión.') }
}
input('alias').oninput=()=>{
  clearTimeout(lookup)
  lookup=setTimeout(()=>void readProfile(),160)
}
el('rehearse').onclick=()=>void send('rehearse',{alias:input('alias').value.trim(),command:input('cmd').value.trim().toLowerCase()})
el('join').onsubmit=e=>{e.preventDefault();void send('command',{alias:input('alias').value.trim(), command:input('cmd').value.trim().toLowerCase()})}
for (const b of Array.from(document.querySelectorAll<HTMLButtonElement>('[data-vote]')))
  b.onclick=()=>{
    const alias=input('alias').value.trim()
    if(state?.tactics.ballot==='gift'){
      void send('studio',{action:'order-gift',alias,order:b.dataset.vote,eventId:crypto.randomUUID(),roundId:state.roundId})
    }else void send('command',{alias,command:'!'+b.dataset.vote})
  }
el('aliases').onclick=()=>void send('studio',{action:state?.studio?.aliasesHidden?'aliases-on':'aliases-off'})
el('effects').onclick=()=>void send('studio',{action:state?.studio?.effectsEnabled?'effects-off':'effects-on'})
el('splash').onclick=()=>void send('command',{alias:input('alias').value.trim(),command:'!salpicar'})
el('pause').onclick=()=>void send('control',{action:state?.paused?'resume':'pause'})
el('crowd').onclick=()=>void send('control',{action:'crowd'})
el('flare-send').onclick=()=>void send('studio',{action:'flare',alias:input('flare-alias').value,team:input('flare-team').value})
el('rain').onclick=()=>void send('control',{action:'rain'})
el('croc').onclick=()=>void send('control',{action:'croc'})
el('read').onclick=()=>void send('studio',{action:'read',alias:input('alias').value.trim(),text:input('comment').value.trim()})
let draftSession=''
type Draft={alias:string,design:Design,id:string,count:number}
let streak:Draft|undefined
let lastGift:object|undefined
function saveDraft(){
  try{sessionStorage.setItem('capy-tribuna',JSON.stringify({session:draftSession,streak,lastGift}))}catch{}
}
function restoreDraft(session:string){
  if(session===draftSession)return
  draftSession=session;streak=undefined;lastGift=undefined
  try{
    const saved=JSON.parse(sessionStorage.getItem('capy-tribuna')??'null')
    if(saved?.session!==session)return
    if(saved.lastGift && studioAction.safeParse(saved.lastGift).success)lastGift=saved.lastGift
    if(saved.streak){
      const d=saved.streak
      if(studioAction.safeParse({action:'gift',alias:d.alias,design:d.design,count:d.count,eventId:d.id}).success){
        streak=d;input('alias').value=d.alias;input('design').value=d.design;input('roses').value=String(d.count)
      }
    }
  }catch{}
}
async function gift(partial:boolean){
  if(busy)return
  if(!state?.support){
    await send('studio',{action:'gift',alias:input('alias').value.trim(),count:Number(input('roses').value),eventId:crypto.randomUUID()})
    return
  }
  const source=streak??{alias:input('alias').value.trim(),design:giftSelect.value as Design,id:crypto.randomUUID(),count:1}
  const event={action:'gift',alias:source.alias,count:Number(input('roses').value),eventId:crypto.randomUUID(),
    streak:source.id,giftId:gifts[source.design].id,design:source.design,stage:partial?'partial':'final'}
  if(state.giftsPowered!==undefined)Object.assign(event,{testTeam:input('gift-team').value})
  if(!studioAction.safeParse(event).success){el('gift-result').textContent='Revisá el alias y la cantidad (1–99).';feedback('Revisá el alias y elegí entre 1 y 99 unidades.',true);return}
  // A retry after a lost response must use the same streak, even after reloading.
  streak={...source,count:event.count}
  saveDraft()
  if(await send('studio',event)){
    if(!partial){streak=undefined;lastGift=event}
    saveDraft();buttons()
  }
}
el('cheer').onclick=()=>void send('command',{alias:input('alias').value.trim(),command:'!alentar'})
el('gift').onclick=()=>void gift(false)
el('partial').onclick=()=>void gift(true)
el('repeat').onclick=()=>{if(lastGift)void send('studio',lastGift)}
for(const action of ['skip','clear']) el(action).onclick=()=>void send('studio',{action})
el('voice').onclick=()=>void send('studio',{action:state?.studio?.muted?'unmute':'mute'})
el('music').onclick=()=>void send('studio',{action:state?.studio?.musicEnabled?'music-off':'music-on'})
el('hits').onclick=()=>void send('studio',{action:state?.studio?.hitsEnabled?'hits-off':'hits-on'})
el('demo-powers').onclick=async()=>{if(await send('ensayo',{scene:'poderes'})){input('alias').value='Capi 1';void readProfile()}}
el('demo-even').onclick=async()=>{if(await send('ensayo',{scene:'parejo'})){input('alias').value='Ganso 1';void readProfile()}}
let lastGiftRevision=''
async function updateGiftList(){
  try {
    const response=await fetch('/api/studio/gifts',{cache:'no-store'})
    if (!response.ok) return
    const rows:{alias:string,count:number}[]=await response.json()
    el('gift-list').replaceChildren(...rows.map(row=>{
      const li=document.createElement('li');li.textContent=row.alias+' · 🎁 ×'+row.count;return li
    }))
  } catch { el('gift-list').textContent='No se pudo leer el resumen.' }
}
el('gift-summary').ontoggle=()=>{if((el('gift-summary') as HTMLDetailsElement).open)void updateGiftList()}
let logId=-1
connect(s=>{
  el('cabina-mode').textContent=s.manualMode?'EMISIÓN MANUAL':'SIMULADOR LOCAL'
  el('manual-flare').hidden=!s.manualMode
  el('synthetic-gifts').hidden=!!s.manualMode
  el('crowd').hidden=!!s.manualMode&&!s.pilot
  el('rehearse').hidden=!!s.manualMode&&!s.pilot
  el('boss-demo').hidden=!s.pilot||s.giftsPowered===undefined
  if(s.bossKind)el('croc').textContent='Adelantar '+bosses[s.bossKind].name.toLowerCase()
  el('demo-program').hidden=!s.pilot
  el('demo-powers').hidden=!s.powersAvailable
  el('demo-even').hidden=!s.pilot||!s.support?.available||!!s.manualMode
  el('gift-target').hidden=s.giftsPowered===undefined
  el('gift-mode').textContent=s.giftsPowered?'Los regalos activan poderes. Si el alias ya entró, se usa el equipo de su personaje.':'Escena de reconocimiento · festejos visuales'
  if(state?.studio?.session!==s.studio?.session)el('gift-result').textContent=''
  for(const option of Array.from(giftSelect.options)){
    const key=option.value as Design
    const title=gifts[key].name+' · '+((s.giftsPowered??(s.pilot==='poderes'))?powerRules[key]:gifts[key].effect)
    if(option.title!==title){option.title=title;option.setAttribute('aria-label',title)}
    option.disabled=!(s.support?.available??designs.slice(0,4)).includes(option.value as Design)
    option.hidden=option.disabled
  }
  if(giftSelect.selectedOptions[0]?.disabled)giftSelect.value='storm'
  const pg=s.program
  el('air-status').textContent=pg?.replay?'Repetición':pg?.coverVisible?'Portada':pg?.raceVisible?'Lancha':pg?.pledge?'Desafío':pg?.desk?'Relato':'Cancha'
  el('format-info').textContent=pg?.race?.phase==='voto'?'Votación de ruta abierta · '+pg.race.left+' s':pg?.race?.phase==='carrera'?names.capi+' y '+names.ganso+' en carrera':pg?.hasReplay?'Hay una decisión lista para repetir.':'La lancha necesita tres titulares por bando. La repetición se habilita tras una segunda votación con dos órdenes posibles.'
  if (s.phase==='celebrar' && (state?.phase!=='celebrar' || state?.roundId!==s.roundId || state?.progressMessage!==s.progressMessage)) void readProfile()
  el('save-warning').textContent=s.progressMessage || ''
  el('save-warning').hidden=!s.progressMessage
  if(s.studio){
    el('music').hidden=s.studio.musicEnabled===undefined
    el('hits').hidden=s.studio.hitsEnabled===undefined
    el('music').textContent=s.studio.musicEnabled?'Apagar música':'Activar música'
    el('hits').textContent=s.studio.hitsEnabled?'Apagar impactos':'Activar impactos'
    el('aliases').textContent=s.studio.aliasesHidden?'Mostrar alias':'Ocultar alias'
    el('effects').textContent=s.studio.effectsEnabled?'Desactivar efectos':'Activar efectos'
    el('voice').textContent=s.studio.muted?'Activar relato':'Silenciar relato'
    el('studio-status').textContent=(s.studio.comment?'Al aire · '+s.studio.comment.alias:'Cabina lista')+' · En cola: '+s.studio.queued
    const v=s.support
    el('support-info').textContent=v?names.capi+' '+v.totals.capi+' · '+names.ganso+' '+v.totals.ganso+' · Sin bando '+v.totals.neutral+(v.partial?' · Combo pendiente ×'+v.partial:''):''
    restoreDraft(v?.session??s.studio.session)
    const revision=s.studio.session+'/'+(v?.revision??s.studio.storm)
    if(lastGiftRevision!==revision && (el('gift-summary') as HTMLDetailsElement).open)void updateGiftList()
    lastGiftRevision=revision
  }
  for(const id of ['cheer','design','partial','repeat','aliases','export-session','design-caption'])el(id).hidden=!s.support
  el('order-info').hidden=!!s.legacyBoss
  el('order-info').textContent=teams.map(team=>{
    const votes=s.tactics.votes[team]
    const detail=s.tactics.open ? ' · 🛡 '+votes.guardia+' 🐾 '+votes.atajo+' 💧 '+votes.impulso : ''
    return names[team]+' · depósito '+s.tactics.stock[team]+'/1'+detail
  }).join('  |  ')
  state=s;el('round').textContent=String(s.roundId).padStart(2,'0')
  el('timer').textContent=clock(s.left);el('round-phase').textContent=s.paused?'En pausa':phases[s.phase]
  el('pause').textContent=s.paused?'Reanudar ronda':'Pausar ronda'
  el('score').textContent=s.score.capi+' : '+s.score.ganso
  el('people').textContent=String(s.units.filter(u=>!u.npc).length)
  if(s.log[0]?.id!==logId){
    logId=s.log[0]?.id ?? -1
    el('log').replaceChildren(...s.log.map(entry=>{
      const row=document.createElement('li');row.textContent=entry.text;row.className=entry.team || '';return row
    }))
  }
  buttons()
},s=>{
  if(s && !online)void authenticate().then(readProfile).catch(()=>feedback('No se pudo iniciar la sesión local. Recargá esta página.',true))
  online=s;el('connection').textContent=s?'Conectado':'Reconectando'
  el('connection').classList.toggle('online',s);buttons()
})
