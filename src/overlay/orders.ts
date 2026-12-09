import {orderGiftIcons,orderNames,orders,teams,type Snapshot,type Team} from '../contracts/arena'
import {theme} from '../contracts/tema'

const box=document.getElementById('order-card')!
const title=document.getElementById('order-title')!
const rows=document.getElementById('order-rows')!
let previous=''

function result(s:Snapshot,team:Team){
  const outcome=s.tactics.outcome?.[team]
  if(!outcome)return 'Sin votos'
  const score=outcome.votes+'–'+outcome.runnerUp
  const decision=orderNames[outcome.order]+(outcome.tied?' por desempate ':' ganó ')+score
  if(outcome.missing)return decision+' · '+(outcome.missing===1?'falta 1 naranja':'faltan '+outcome.missing+' naranjas')
  return decision+' · '+(outcome.affected?outcome.affected+' unidades · activa':'guardada, sin objetivo')
}

export function renderOrders(s?:Snapshot){
  const t=s?.tactics
  const open=!!t?.open
  const showing=!!s && !s.paused && (open || (!!t?.outcome && t.resultUntil>s.time))
  box.hidden=!showing
  if(!showing||!s||!t)return
  const source=t.ballot==='gift'?'regalos simulados':'chat'
  const heading=open?'Votá por '+source+' · '+t.seconds+' s':'Resultado de la orden'
  const lines=teams.map(team=>!open?result(s,team):orders.map(order=>
    (t.ballot==='gift'?orderGiftIcons[order]+' '+orderNames[order]:'!'+order)+' '+t.votes[team][order]
  ).join(' · '))
  const key=JSON.stringify([heading,lines])
  if(key===previous)return
  previous=key
  title.textContent=heading
  rows.replaceChildren(...teams.map((team,index)=>{
    const line=document.createElement('li')
    line.dataset.team=team
    const label=document.createElement('b')
    label.textContent=theme[team].short
    const text=document.createElement('span')
    text.textContent=lines[index]
    line.append(label,text)
    return line
  }))
}
