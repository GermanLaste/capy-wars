import type {Round} from './round'
import {fieldFrame} from './repeticion'
import {bosses} from '../contracts/boss'
import {orderNames,teams,type Team} from '../contracts/arena'
import type {HighlightView,ReplayFrame} from '../contracts/programa'
import settings from '../../config/game.json'

export const highlightSeconds=3

export class Jugada {
  private round=0
  private leader?:Team
  private frames:ReplayFrame[]=[]
  private best?:{title:string,priority:number,frames:ReplayFrame[]}
  private started?:number
  private used=false

  observe(r:Round) {
    if(r.roundId!==this.round){
      this.round=r.roundId;this.leader=undefined;this.frames=[]
      this.best=undefined;this.used=false;this.started=undefined
    }
    if(r.phase!=='disputar')return
    const ahead=r.score.capi===r.score.ganso?undefined:r.score.capi>r.score.ganso?'capi':'ganso'
    const reversal=ahead&&this.leader&&ahead!==this.leader
    if(ahead)this.leader=ahead
    let title='',priority=0
    if(reversal){title='Cambio de líder';priority=3}
    else if(r.boss?.phase==='defeated'&&r.boss.finishedAt===r.time){
      title=bosses[r.boss.kind].name+' derrotado';priority=2
    }else if(r.tactics.resultUntil===r.time+settings.effectSeconds){
      const team=teams.find(team=>r.tactics.outcome?.[team]?.affected)
      if(team){title=orderNames[r.tactics.outcome![team]!.order]+' en acción';priority=1}
    }
    if(r.ticks%(settings.tickHz/2)===0)this.frames=[...this.frames.slice(-4),fieldFrame(r)]
    if(priority>(this.best?.priority??0))this.best={title,priority,frames:[...this.frames,fieldFrame(r)]}
  }

  available(r:Round){
    return !!this.best && !this.used && !r.paused && r.roundId===this.round && r.phase==='celebrar'
      && r.elapsed<=(settings.celebration-highlightSeconds)*settings.tickHz
  }
  play(r:Round){
    if(!this.available(r))return false
    this.used=true;this.started=r.time;return true
  }
  hide(){this.started=undefined}
  view(r:Round):HighlightView|undefined {
    if(this.started===undefined||!this.best||r.phase!=='celebrar'||r.roundId!==this.round)return
    const age=r.time-this.started
    if(age>=highlightSeconds)return
    const index=Math.min(this.best.frames.length-1,Math.floor(age*this.best.frames.length/2.5))
    return {title:this.best.title,frame:this.best.frames[index]}
  }
}
