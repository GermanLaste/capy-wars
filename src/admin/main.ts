import './style.css'
import { connect, clock, phases } from '../contracts/live'
import type { Snapshot } from '../contracts/arena'
import { profile } from '../contracts/progress'
const el=(id:string)=>document.getElementById(id)!
const input=(id:string)=>el(id) as HTMLInputElement
let token='', online=false, busy=false, state:Snapshot|undefined
function feedback(text:string,error=false){el('feedback').textContent=text;el('feedback').classList.toggle('error',error)}
function buttons(){
  for (const id of ['read','skip','clear','voice','gift']) {
    const requiresRunning = id==='read' || id==='gift'
    const control=el(id) as HTMLButtonElement
    control.disabled=!online || !token || busy || (requiresRunning && !!state?.paused)
  }
  const splash = el('splash') as HTMLButtonElement
  splash.hidden = state?.croc.phase !== 'active'
  splash.disabled = !online || !token || busy || !!state?.paused;
  (el('rain') as HTMLButtonElement).disabled = !online || !token || busy || !!state?.paused ||
    state?.phase !== 'disputar' || state.rain?.phase !== 'scheduled';
  (el('croc') as HTMLButtonElement).disabled = !online || !token || busy || !!state?.paused ||
    state?.phase !== 'disputar' || state.croc?.phase !== 'scheduled'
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
    if (result.ok && (path==='command' || path==='rehearse')) await readProfile()
  }catch{feedback('Se interrumpió la conexión con el juego.',true)}
  finally{busy=false;buttons()}
}
const picks=Array.from(document.querySelectorAll<HTMLButtonElement>('.pick'))
function select(){
  for(const b of picks){
    const active=b.dataset.command===input('cmd').value.trim().toLowerCase()
    b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))
  }
}
picks.forEach(b=>b.onclick=()=>{input('cmd').value=b.dataset.command!;select()})
input('cmd').oninput=select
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
el('splash').onclick=()=>void send('command',{alias:input('alias').value.trim(),command:'!salpicar'})
el('pause').onclick=()=>void send('control',{action:state?.paused?'resume':'pause'})
el('crowd').onclick=()=>void send('control',{action:'crowd'})
el('rain').onclick=()=>void send('control',{action:'rain'})
el('croc').onclick=()=>void send('control',{action:'croc'})
el('read').onclick=()=>void send('studio',{action:'read',alias:input('alias').value.trim(),text:input('comment').value.trim()})
el('gift').onclick=()=>void send('studio',{action:'gift',alias:input('alias').value.trim(),count:Number(input('roses').value),eventId:crypto.randomUUID()})
for(const action of ['skip','clear']) el(action).onclick=()=>void send('studio',{action})
el('voice').onclick=()=>void send('studio',{action:state?.studio?.muted?'unmute':'mute'})
let lastGiftRevision=''
async function updateGiftList(){
  try {
    const response=await fetch('/api/studio/gifts',{cache:'no-store'})
    if (!response.ok) return
    const rows:{alias:string,count:number}[]=await response.json()
    el('gift-list').replaceChildren(...rows.map(row=>{
      const li=document.createElement('li');li.textContent=row.alias+' · 🌹 ×'+row.count;return li
    }))
  } catch { el('gift-list').textContent='No se pudo leer el resumen.' }
}
el('gift-summary').ontoggle=()=>{if((el('gift-summary') as HTMLDetailsElement).open)void updateGiftList()}
let logId=-1
connect(s=>{
  if (s.phase==='celebrar' && (state?.phase!=='celebrar' || state?.roundId!==s.roundId || state?.progressMessage!==s.progressMessage)) void readProfile()
  el('save-warning').textContent=s.progressMessage || ''
  el('save-warning').hidden=!s.progressMessage
  if(s.studio){
    el('voice').textContent=s.studio.muted?'Activar voz':'Silenciar'
    el('studio-status').textContent=(s.studio.comment?'Al aire · '+s.studio.comment.alias:'Cabina lista')+' · En cola: '+s.studio.queued
    const revision=s.studio.session+'/'+s.studio.storm
    if(lastGiftRevision!==revision && (el('gift-summary') as HTMLDetailsElement).open)void updateGiftList()
    lastGiftRevision=revision
  }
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
