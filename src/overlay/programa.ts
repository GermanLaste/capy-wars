import {theme} from '../contracts/tema'
import { names, type Snapshot } from '../contracts/arena'
import type { Finish, ReplayFrame } from '../contracts/programa'

const byId=(id:string)=>document.getElementById(id)!
const card=byId('program-card'), tracks=byId('boat-tracks')
const miniature=byId('replay-field') as HTMLCanvasElement
const pond=new Image()
pond.src=theme.map
const cap=byId('boat-cap'),goose=byId('boat-goose'),ghost=byId('boat-ghost')
const photo=byId('cover-photo') as HTMLImageElement
let capture='',lastRound=0,lastSession=''
const put=(id:string,text:string)=>{const el=byId(id);if(el.textContent!==text)el.textContent=text}
const score=(s:Finish)=>s.score.capi+'–'+s.score.ganso+' · '+(s.winner==='empate'?'empate':s.winner?names[s.winner]:'')+(s.score.capi===s.score.ganso?' · fruta '+s.fruit.capi+'–'+s.fruit.ganso:'')
function drawFrame(frame:ReplayFrame){
  const ctx=miniature.getContext('2d')
  if(!ctx)return
  ctx.clearRect(0,0,180,66)
  if(pond.complete&&pond.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.drawImage(pond,0,pond.naturalHeight*145/640,pond.naturalWidth,pond.naturalHeight*330/640,0,0,180,66)}
  for(const [x,y,team] of frame.dots){
    ctx.fillStyle='#223c32';ctx.fillRect(x/2-3,(y-145)/5-1,6,6)
    ctx.fillStyle=theme[team].color;ctx.fillRect(x/2-2,(y-145)/5,4,4)
  }
  ctx.fillStyle='#243e34';ctx.fillRect(2,1,42,13);ctx.fillStyle='#fff5d5';ctx.font='bold 10px sans-serif';ctx.fillText(frame.score.capi+' – '+frame.score.ganso,5,11)
}
export function renderProgram(s?:Snapshot,manual=false){
  const p=s?.program
  if(!p||!s){card.hidden=true;capture='';photo.removeAttribute('src');lastRound=0;return}
  if(s.studio?.aliasesHidden||s.studio?.session!==lastSession){capture='';photo.removeAttribute('src')}
  if(!s.studio?.aliasesHidden && s.phase==='celebrar' && lastRound===s.roundId && capture!==s.studio?.session+'/'+s.roundId){
    const canvas=document.querySelector<HTMLCanvasElement>('#scene canvas')
    if(canvas){photo.src=canvas.toDataURL('image/jpeg',.8);capture=s.studio?.session+'/'+s.roundId}
  }
  lastRound=s.roundId;lastSession=s.studio?.session??''
  const lane=p.race
  let title='',eyebrow='',detail='',command='',mode=''
  if(p.highlight){
    mode='highlight';eyebrow='MEJOR JUGADA · REPETICIÓN'
    title=p.highlight.title
    drawFrame(p.highlight.frame)
  }else if(p.replay){
    const r=p.replay
    mode='replay';eyebrow='REPETICIÓN · RONDA '+r.round
    title=names[r.team]+' · '+r.original+' → '+r.alternative
    detail='Oficial · '+score(r.official);command='Alternativa · '+score(r.other)
    drawFrame(r.frame)
  }else if(p.coverVisible&&p.cover){
    const c=p.cover,w=c.votes[1]>c.votes[0]?1:0
    mode='cover';eyebrow='LA FOTO DE TAPA · RONDA '+c.round
    title=c.titles[w];detail=(c.effect&&!manual?c.effect+'   ·   ':'')+'1. '+c.titles[0]+'   /   2. '+c.titles[1]
    command=p.coverOpen?'!tapa1  '+c.votes[0]+'     ·     !tapa2  '+c.votes[1]:c.votes[0]===c.votes[1]?(c.votes[0]?'Empate de tapas':'Tapa de la redacción'):'Tapa elegida por la tribuna'
  }else if(p.raceVisible&&lane){
    mode='boat';eyebrow='LA ÚLTIMA LANCHA · 3 CONTRA 3'
    title=lane.phase==='voto'?'Elegí la ruta · '+lane.left+' s':lane.phase==='final'?(lane.winner==='empate'?'Llegaron a la par':names[lane.winner!]+' al muelle'):'Relevo al muelle'
    for(const [team,icon] of [['capi',cap],['ganso',goose]] as const){
      icon.style.left=lane.progress[team]+'%'
      const i=Math.min(2,Math.floor(lane.progress[team]/34))
      put('runner-'+team,lane.teams[team][i]+' · '+(lane.phase==='voto'?'largada':lane.routes[team]))
    }
    ghost.hidden=lane.ghost===null;ghost.style.left=(lane.ghost??0)+'%'
    detail=lane.phase==='final'?theme.capi.short+' '+lane.finish.capi.toFixed(2)+' s  ·  '+theme.ganso.short+' '+lane.finish.ganso.toFixed(2)+' s':lane.record?'Huella de '+lane.recordName+' · '+lane.record+' s':'Primera marca del circuito'
    command=lane.phase==='voto'?'Votá  !puente  o  !orilla':lane.phase==='carrera'?'Titular del tramo · !relevo':'Resultado de carrera'
  }else if(p.pledge){
    const g=p.pledge
    mode='pledge';eyebrow='EL GOLPE ANUNCIADO · '+names[g.team]
    title=g.kind==='terma'?'Sostener la terma':'Entregar dos naranjas'
    detail=g.value+' de '+g.target+(g.kind==='terma'?' segundos consecutivos':' entregas')
    command=g.done?(g.value>=g.target?'Promesa cumplida':'Se cerró la ventana'):'Quedan '+g.left+' s'
  }else if(p.desk){
    mode='desk';eyebrow='DOS RELATORES · '+(p.focus==='centro'?'EL CENTRO':'EL CORREDOR')
    title=p.focus==='centro'?'¿Quién sostiene la terma?':'¿Quién llega con la naranja?'
    const runner=s.units.find(a=>a.carrying)||s.units.find(a=>a.role==='runner')
    detail=p.focus==='centro'?'Presión · '+s.pressure.capi+' / '+s.pressure.ganso:runner?names[runner.team]+' · '+runner.alias:'Esperando un corredor'
    command=p.deskResult|| (p.focus==='centro'?'Lectura de cancha':'Seguimiento de la carrera')
  }
  card.hidden=!mode;card.dataset.mode=mode;tracks.hidden=mode!=='boat';miniature.hidden=mode!=='replay'&&mode!=='highlight'
  photo.hidden=mode!=='cover'||!capture||capture!==s.studio?.session+'/'+p.cover?.round
  if(mode==='cover'&&photo.hidden&&p.cover?.frame){miniature.hidden=false;drawFrame(p.cover.frame)}
  byId('program-image').hidden=miniature.hidden&&photo.hidden
  const effect=mode==='cover'&&!manual&&s.studio?.effectsEnabled?p.cover?.effect:''
  byId('cover-effect').hidden=!effect
  if(effect)put('cover-effect',(effect.startsWith('Bandera')?'⚑ ':effect.startsWith('Ola')?'≈ ':'✦ ')+effect)
  if(mode){put('program-kicker',eyebrow);put('program-title',title);put('program-detail',detail);put('program-command',command)}
}
