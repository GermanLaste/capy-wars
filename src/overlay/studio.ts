import {theme} from '../contracts/tema'
import { arcadeAudio, stopArcade } from './arcade-audio'
import { designs, gifts, powerRules, type SupportView } from '../contracts/support'
import type { StudioState } from '../contracts/studio'
import type { Snapshot } from '../contracts/arena'
import script from '../../assets/radio/guion.json'

const node = (id:string)=>document.getElementById(id)!
const button = node('audio-on') as HTMLButtonElement
const giftMenu = node('gift-menu')
const chips=new Map(designs.map(design=>{
  const gift=gifts[design], chip=document.createElement('span')
  chip.textContent=gift.emoji
  chip.title=gift.name+' · '+gift.effect
  chip.setAttribute('role','img')
  chip.setAttribute('aria-label',chip.title)
  giftMenu.append(chip)
  return [design,chip] as const
}))
const sparks=node('sparkles')
const giftGuide=document.createElement('b')
giftGuide.id='gift-guide'
const powerLabel=document.createElement('small')
powerLabel.id='power-label'
giftMenu.prepend(powerLabel)
giftMenu.append(giftGuide)
const ranking=document.createElement('ol')
ranking.id='gift-ranking'
ranking.setAttribute('aria-label','Mayores aportes de la sesión')
const thanks=document.createElement('p')
thanks.id='gift-thanks'
giftMenu.append(ranking,thanks)
let rankingKey=''
const bursts=node('chat-bursts')
let burstKey=''
for(let i=0;i<5;i++)sparks.append(document.createElement('i'))
const synth = window.speechSynthesis
export const manualBroadcast=new URLSearchParams(location.search).get('emision')==='manual'
const preview = window.self !== window.top
// An OBS browser source can opt in to local audio whenever the scene is reopened.
let enabled = !preview && 'obsstudio' in window && new URLSearchParams(location.search).get('radio')==='1'
let session = '', lastComment = -1
const crest=node('support-crest') as HTMLImageElement
let hiddenAliases=false
let active: SpeechSynthesisUtterance | undefined
let player:HTMLAudioElement|undefined
let request:AbortController|undefined
let objectUrl=''
let captionTimeout:ReturnType<typeof setTimeout>|undefined
let lastCue='',silenced=true
button.hidden = preview || enabled
const voice = ()=>synth?.getVoices().find(v=>v.localService && /^es(?:[-_]|$)/i.test(v.lang))

function stop() {
  request?.abort();request=undefined
  clearTimeout(captionTimeout)
  if(player){player.onended=null;player.onerror=null;player.onplaying=null;player.pause();player.removeAttribute('src');player.load();player=undefined}
  node('radio-caption').hidden=true
  if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=''}
  const speaking=active
  active=undefined
  if (speaking) synth?.cancel()
  node('host-rail').classList.remove('talking')
}
function speak(text:string) {
  const selected=voice()
  if (!selected || !synth) {
    button.textContent='Sin voz ES · reintentar'
    button.hidden=false
    enabled=false
    return
  }
  const line=new SpeechSynthesisUtterance(text)
  line.voice=selected
  line.lang=selected.lang
  active=line
  line.onstart=()=>{if(active===line)node('host-rail').classList.add('talking')}
  line.onend=()=>{if(active===line){active=undefined;node('host-rail').classList.remove('talking')}}
  line.onerror=()=>{
    if(active!==line)return
    active=undefined
    node('host-rail').classList.remove('talking')
    enabled=false
    button.hidden=false
    button.textContent='Reactivar voz'
  }
  line.rate=0.96
  synth.speak(line)
}
async function play(url:string,caption:string,fallback:boolean){
  stop()
  if(fallback){
    const controller=new AbortController()
    request=controller
    try{
      const response=await fetch(url,{signal:controller.signal,cache:'no-store'})
      if(controller.signal.aborted)return
      if(!response.ok){if(response.status===503)speak(caption);return}
      const blob=await response.blob()
      if(controller.signal.aborted)return
      url=objectUrl=URL.createObjectURL(blob)
    }catch{return}
    finally{if(request===controller)request=undefined}
  }
  const audio=new Audio(url)
  player=audio
  const end=()=>{if(player===audio){player=undefined;node('radio-caption').hidden=true;node('host-rail').classList.remove('talking')}}
  audio.onplaying=()=>{
    if(player!==audio)return
    node('host-rail').classList.add('talking')
    if(!fallback){node('radio-caption').textContent=caption;node('radio-caption').hidden=false}
  }
  audio.onended=end
  const failed=()=>{if(player!==audio)return;end();if(fallback)speak(caption)}
  audio.onerror=failed
  void audio.play().catch(error=>{
    if(player===audio && error?.name==='NotAllowedError'){
      end();enabled=false;button.hidden=preview;button.textContent='Activar voz'
    }else failed()
  })
}
function editorial(s:Snapshot):keyof typeof script|''{
  const p=s.program
  if(p?.replay)return 'repeticion'
  if(p?.coverVisible)return 'portada'
  if(p?.raceVisible&&p.race)return p.race.phase==='voto'?'lancha':p.race.phase==='carrera'?'carrera':'final'
  if(p?.pledge&&!p.pledge.done)return p.pledge.kind
  if(p?.desk)return p.focus
  if(s.phase==='celebrar'&&s.winner)return s.winner
  if(s.tactics.open)return 'orden'
  if(s.croc.phase==='warning'&&(!s.bossKind||s.bossKind==='croc'))return 'cocodrilo'
  if(s.rain.phase==='warning')return 'lluvia'
  if(s.slice?.phase==='warning')return 'gajo'
  return ''
}
synth?.getVoices()
button.onclick=()=>{
  enabled=true
  button.hidden=true
  if(!silenced)play('/radio/cortina/aire',script.aire,false)
}

export function renderStudio(s:StudioState|undefined, paused:boolean, support?:SupportView, arena?:Snapshot) {
  giftMenu.hidden = !support || manualBroadcast || !!arena?.manualMode
  const donors=support?.donors??[]
  const keyRank=JSON.stringify(donors)
  if(keyRank!==rankingKey){
    ranking.replaceChildren(...donors.map(({alias,count},index)=>{
      const row=document.createElement('li')
      const name=document.createElement('em')
      name.textContent=alias;name.title=alias
      const total=document.createElement('b')
      total.textContent='×'+count
      row.append(String(index+1)+'. ',name,total)
      return row
    }))
    rankingKey=keyRank
  }
  ranking.hidden=!donors.length
  const receipt=support?.thanks
  thanks.hidden=!receipt
  if(receipt){
    const text='¡Gracias, '+receipt.alias+'! · Racha ×'+receipt.count
    if(thanks.textContent!==text)thanks.textContent=text
  }
  const messages=arena?.chatBursts??[]
  const key=messages.map(entry=>entry.command+' '+entry.count).join('|')
  if(burstKey!==key){
    bursts.replaceChildren(...messages.map(({command,count})=>{
      const label=document.createElement('b')
      const display=command==='!capi'?theme.capi.command:command==='!ganso'?theme.ganso.command:command
      label.textContent=display+(count>1?' ×'+count:'')
      return label
    }))
    burstKey=key
  }
  if(!s)return
  const flare=node('tribune-flare')
  flare.hidden=!s.flare||paused||!s.effectsEnabled
  if(s.flare){
    flare.dataset.team=s.flare.team
    const label='¡Gracias, '+s.flare.alias+'!'
    if(node('flare-name').textContent!==label)node('flare-name').textContent=label
  }
  const fresh=session!==s.session || hiddenAliases!==!!s.aliasesHidden
  hiddenAliases=!!s.aliasesHidden
  session=s.session
  const comment=s.comment
  const id=comment?.id ?? 0
  silenced=paused||s.muted
  if(fresh || id!==lastComment){
    stop()
    node('bubble').hidden=!comment
    node('speaker').textContent=comment?.alias ?? ''
    node('quote').textContent=comment?.text ?? ''
    if(comment && !fresh && !silenced && comment.voice && enabled && !preview)play('/radio/comentario/'+s.session+'/'+comment.id,comment.text,true)
    lastComment=id
  }
  const cueKey=arena?editorial(arena):''
  if(cueKey!==lastCue&&cueKey&&!fresh&&!paused&&!comment){
    if(!silenced&&enabled&&!preview)void play('/radio/cortina/'+cueKey,script[cueKey],false)
    else{
      clearTimeout(captionTimeout)
      node('radio-caption').textContent=script[cueKey];node('radio-caption').hidden=false
      captionTimeout=setTimeout(()=>{node('radio-caption').hidden=true},4000)
    }
  }
  lastCue=cueKey
  if(silenced&&(player||active||request))stop()
  if(arena)arcadeAudio(arena,enabled&&!preview,!!player||!!active,()=>{
    enabled=false;button.hidden=preview;button.textContent='Activar sonido'
  })
  node('field').classList.toggle('effects-off',!s.effectsEnabled)
  const legacyStorm=!support && s.storm>0 && Date.now()-s.stormAt<2000
  const cue=!manualBroadcast && !arena?.manualMode && s.effectsEnabled && !paused ? support?.cue??(legacyStorm?{design:'storm' as const,side:'neutral' as const}:null) : null
  const rail=node('gift-rail')
  const design=cue?.design
  const available=support?.available??designs.slice(0,4)
  const powered=arena?.giftsPowered??(arena?.pilot==='poderes')
  const grant=powered?arena?.lastPower:undefined
  powerLabel.hidden=!powered
  const heading=arena?.phase==='celebrar'?'PODER PARA LA REVANCHA':'GUERRA DE REGALOS'
  powerLabel.textContent=heading+' · '+(grant?gifts[grant.design].emoji+' ×'+grant.count+' '+theme[grant.team].short:'PODER POR UNIDAD')
  const spotlight=powered?undefined:design
  const featured=spotlight??available[Math.floor((arena?.time??0)/5)%available.length]
  if(featured){
    const item=gifts[featured]
    const explanation=item.emoji+'  '+(powered?powerRules[featured]:item.effect)
    if(giftGuide.textContent!==explanation)giftGuide.textContent=explanation
  }
  for(const [key,chip] of chips){
    chip.hidden=!available.includes(key)
    chip.classList.toggle('on',key===(powered?featured:design))
    const title=gifts[key].name+' · '+(powered?powerRules[key]:gifts[key].effect)
    if(chip.title!==title){chip.title=title;chip.setAttribute('aria-label',title)}
  }
  rail.hidden=!cue
  rail.dataset.design=design??''
  rail.dataset.side=cue?.side??''
  if(cue){
    const gift=gifts[cue.design]
    if(rail.ariaLabel!==gift.effect)rail.setAttribute('aria-label',gift.effect)
    if(node('support-art').textContent!==gift.art)node('support-art').textContent=gift.art
    crest.hidden=cue.side==='neutral'
    if(cue.side!=='neutral' && crest.dataset.side!==cue.side){
      crest.dataset.side=cue.side
      crest.src=theme[cue.side].portrait
    }
  }
  node('field').classList.toggle('storm',design==='storm')
}
export function disconnectStudio(){
  stopArcade()
  giftMenu.hidden = true
  node('gift-rail').hidden=true
  stop()
  session=''
  silenced=true;lastCue=''
  node('bubble').hidden=true
  node('field').classList.remove('storm')
}
