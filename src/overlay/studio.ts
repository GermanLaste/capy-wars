import type { StudioState } from '../contracts/studio'

const node = (id:string)=>document.getElementById(id)!
const button = node('audio-on') as HTMLButtonElement
const synth = window.speechSynthesis
const preview = window.self !== window.top
let enabled = false, session = '', lastComment = -1, lastStorm = -1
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

export function renderStudio(s:StudioState|undefined, paused:boolean) {
  if(!s)return
  const fresh=session!==s.session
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
  if(fresh || lastStorm!==s.storm){
    node('donors').replaceChildren(...s.gifts.map(row=>{
      const item=document.createElement('li')
      const name=document.createElement('span')
      name.textContent=row.alias
      const count=document.createElement('b')
      count.textContent='🌹×'+row.count
      item.append(name,count)
      return item
    }))
    lastStorm=s.storm
  }
  node('field').classList.toggle('storm',!paused && s.storm>0 && Date.now()-s.stormAt<2600)
}
export function disconnectStudio(){
  stop()
  session=''
  node('bubble').hidden=true
  node('donors').replaceChildren()
  node('field').classList.remove('storm')
}
