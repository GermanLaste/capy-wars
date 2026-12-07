import { designNames, type SupportView } from '../contracts/support'
import type { StudioState } from '../contracts/studio'

const node = (id:string)=>document.getElementById(id)!
const button = node('audio-on') as HTMLButtonElement
const synth = window.speechSynthesis
const preview = window.self !== window.top
let enabled = false, session = '', lastComment = -1, lastStorm = -1
const media=node('support-video') as HTMLVideoElement
const crest=node('support-crest') as HTMLImageElement
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let mediaKey=''
function clearMedia(){
  mediaKey=''
  media.pause()
  media.hidden=true
  crest.hidden=true
}
let hiddenAliases=false
let active: SpeechSynthesisUtterance | undefined
button.hidden = preview
const voice = ()=>synth?.getVoices().find(v=>v.localService && /^es(?:[-_]|$)/i.test(v.lang))

function stop() {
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
  synth.speak(line)
}
synth?.getVoices()
button.onclick=()=>{
  enabled=true
  button.hidden=true
  speak('Radio Terma al aire.')
}

export function renderStudio(s:StudioState|undefined, paused:boolean, support?:SupportView) {
  if(!s)return
  const fresh=session!==s.session || hiddenAliases!==!!s.aliasesHidden
  hiddenAliases=!!s.aliasesHidden
  session=s.session
  const comment=s.comment
  const id=comment?.id ?? 0
  if(fresh || id!==lastComment){
    stop()
    node('bubble').hidden=!comment
    node('speaker').textContent=comment?.alias ?? ''
    node('quote').textContent=comment?.text ?? ''
    if(comment && !fresh && !paused && !s.muted && comment.voice && enabled && !preview) speak(comment.text)
    lastComment=id
  }
  if(paused || s.muted)stop()
  const revision=support?.revision??s.storm
  if(fresh || lastStorm!==revision){
    node('donors').replaceChildren(...(support?.donors??s.gifts).map(row=>{
      const item=document.createElement('li')
      const name=document.createElement('span')
      name.textContent=row.alias
      const count=document.createElement('b')
      count.textContent='🌹×'+row.count
      item.append(name,count)
      return item
    }))
    lastStorm=revision
  }
  node('field').classList.toggle('effects-off',!s.effectsEnabled)
  const legacyStorm=!support && s.storm>0 && Date.now()-s.stormAt<2000
  const cue=s.effectsEnabled && !paused ? support?.cue??(legacyStorm?{design:'storm' as const,side:'neutral' as const,start:s.stormAt,end:s.stormAt+2000}:null) : null
  const rail=node('gift-rail')
  rail.dataset.design=cue?.design??''
  rail.dataset.side=cue?.side??''
  crest.hidden=!cue || cue.side==='neutral'
  if(cue && crest.dataset.side!==cue.side){
    crest.dataset.side=cue.side
    crest.src=cue.side==='ganso'?'/ganso-portrait.png':'/capi-portrait.png'
  }
  const effect=cue?.design==='wave'?'ola':cue?.design==='flag'?'bandera':''
  const key=effect && !reduced.matches && cue?s.session+'/'+cue.start:''
  if(!key){if(mediaKey)clearMedia();crest.hidden=!cue || cue.side==='neutral'}
  else if(mediaKey!==key && cue){
    mediaKey=key;media.hidden=true
    media.src='/media/tribuna/'+effect+'.webm'
    media.onloadedmetadata=()=>{
      if(mediaKey!==key)return
      const age=Math.max(0,(Date.now()-cue.start)/1000)
      if(Date.now()>=cue.end || !Number.isFinite(media.duration))return
      media.currentTime=age%media.duration
      media.play().then(()=>{if(mediaKey===key)media.hidden=false}).catch(()=>{})
    }
    media.loop=true
  }
  node('field').classList.toggle('storm',cue?.design==='storm')
  const label=(id:string,value:string)=>{if(node(id).textContent!==value)node(id).textContent=value}
  label('support-title',cue ? designNames[cue.design].toUpperCase() : 'TRIBUNA')
  label('support-art',cue ? {storm:'☁️ ϟ',wave:'🌊 ≋',flag:'⚑',parade:'🍊 🪶 🍊'}[cue.design] : '🍊 🪶')
  label('support-detail',cue ? (cue.side==='neutral'?'TRIBUNA':cue.side==='capi'?'CAPIBARAS':'GANSOS') :
    support?'APOYOS · '+support.totals.capi+' / '+support.totals.ganso:'ROSA · TORMENTA')
  label('combo',support?.partial?'Combo ×'+support.partial+' · en curso':'')
}
export function disconnectStudio(){
  clearMedia()
  stop()
  session=''
  node('bubble').hidden=true
  node('donors').replaceChildren()
  node('field').classList.remove('storm')
  node('gift-rail').dataset.design=''
  node('gift-rail').dataset.side=''
  node('support-title').textContent='TRIBUNA'
  node('support-detail').textContent='Reconectando'
  node('support-art').textContent='🍊 🪶'
  node('combo').textContent=''
}
