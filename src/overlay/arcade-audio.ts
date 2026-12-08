import musicUrl from '../../assets/arcade/muelle.ogg?url'
import impactUrl from '../../assets/arcade/impacto.ogg?url'
import type { Snapshot } from '../contracts/arena'

const music = new Audio(musicUrl)
music.loop=true
music.preload='none'
const voices=Array.from({length:4},()=>{const v=new Audio(impactUrl);v.preload='none';return v})
let lastTime=-1, session='', round=-1, wantsMusic=false
let timers:ReturnType<typeof setTimeout>[]=[]
function stopHits(){
  for(const t of timers)clearTimeout(t)
  timers=[]
  for(const v of voices)v.pause()
}
export function stopArcade(){
  music.pause();wantsMusic=false
  stopHits();session='';round=-1;lastTime=-1
}
export function arcadeAudio(s:Snapshot, enabled:boolean, speaking:boolean, denied:()=>void){
  const st=s.studio
  const changed=session!==st?.session || round!==s.roundId || s.time<lastTime
  const running=enabled&&!s.paused
  const requestMusic=running&&!!st?.musicEnabled
  music.volume=speaking ? .17 : .38
  if(requestMusic!==wantsMusic){
    wantsMusic=requestMusic
    if(requestMusic)void music.play().catch(e=>{
      if(wantsMusic&&e.name==='NotAllowedError'){wantsMusic=false;denied()}
    })
    else music.pause()
  }
  if((changed||!running||!st?.hitsEnabled) && timers.length)stopHits()
  const falls=(s.knockouts??[]).filter(k=>k.at>lastTime)
  if(!changed&&running&&st?.hitsEnabled&&falls.length&&s.phase==='disputar'){
    // One short arpeggio for simultaneous KOs; snapshots and resumes cannot retrigger it.
    stopHits()
    for(let i=0;i<Math.min(falls.length,voices.length);i++){
      timers.push(setTimeout(()=>{
        const v=voices[i];v.currentTime=0;v.volume=(speaking ? .34 : .65)/Math.sqrt(i+1)
        v.preservesPitch=false;v.playbackRate=1+i*.14
        void v.play().catch(()=>{})
      },i*42))
    }
  }
  lastTime=s.time;session=st?.session??'';round=s.roundId
}
