import './style.css'
import { connect, clock, phases } from '../contracts/live'
import type { Snapshot } from '../contracts/arena'
const el=(id:string)=>document.getElementById(id)!
const input=(id:string)=>el(id) as HTMLInputElement
let token='', online=false, busy=false, state:Snapshot|undefined
function feedback(text:string,error=false){el('feedback').textContent=text;el('feedback').classList.toggle('error',error)}
function buttons(){
  (el('rain') as HTMLButtonElement).disabled = !online || !token || busy || !!state?.paused ||
    state?.phase !== 'disputar' || state.rain?.phase !== 'scheduled'
  for(const id of ['pause','crowd','submit'])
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
el('join').onsubmit=e=>{e.preventDefault();void send('command',{alias:input('alias').value.trim(), command:input('cmd').value.trim().toLowerCase()})}
el('pause').onclick=()=>void send('control',{action:state?.paused?'resume':'pause'})
el('crowd').onclick=()=>void send('control',{action:'crowd'})
el('rain').onclick=()=>void send('control',{action:'rain'})
let logId=-1
connect(s=>{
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
  if(s && !online)void authenticate().catch(()=>feedback('No se pudo iniciar la sesión local. Recargá esta página.',true))
  online=s;el('connection').textContent=s?'Conectado':'Reconectando'
  el('connection').classList.toggle('online',s);buttons()
})
