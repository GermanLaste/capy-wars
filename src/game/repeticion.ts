import settings from '../../config/game.json'
import { orders, teams, type Team, type Order } from '../contracts/arena'
import type { Finish, ReplayFrame, ReplayView } from '../contracts/programa'
import type { Round } from './round'

function finish(r:Round):Finish{return {score:{...r.score},fruit:{...r.oranges},winner:r.winner}}
export function fieldFrame(r:Round):ReplayFrame {
  return {score:{...r.score},dots:teams.flatMap(team=>[...r.actors.values()].filter(a=>a.team===team&&a.downUntil<=r.time)
    .slice(0,8).map(a=>[Math.round(a.x),Math.round(a.y),team] as [number,number,Team]))}
}
export class Repeticion {
  branch?:Round
  private team:Team='capi'
  private original:Order='guardia'
  private alternative:Order='atajo'
  private frames:ReplayFrame[]=[]
  private last?:{view:Omit<ReplayView,'frame'>,frames:ReplayFrame[]}
  private start=-Infinity
  private requestedRound=0
  get ready(){return !!this.last}

  before(r:Round){
    const last=settings.voteStarts.at(-1)!
    if(r.paused||r.phase!=='disputar'||r.elapsed+1!==(last+settings.voteDuration)*settings.tickHz)return
    for(const team of teams){
      const votes=r.tactics.votes[team]
      const original=orders.reduce((best,o)=>votes[o]>votes[best]?o:best)
      if(!votes[original]||!r.tactics.stock[team])continue
      for(const alternative of ['atajo','guardia','impulso'] as const){
        if(original===alternative)continue
        const branch=r.fork()
        branch.tactics.votes[team][alternative]=votes[original]+1
        branch.tick()
        if(branch.tactics.result[team]!==alternative)continue
        this.branch=branch;this.team=team;this.original=original;this.alternative=alternative
        this.frames=[fieldFrame(branch)]
        return
      }
    }
  }
  after(r:Round){
    const b=this.branch
    if(!b||r.paused)return
    if(b.ticks<r.ticks)b.tick()
    else if(r.tactics.result[this.team]!==this.original){this.branch=undefined;return}
    if(b.ticks%settings.tickHz===0)this.frames.push(fieldFrame(b))
    if(r.phase==='celebrar'){
      this.last={view:{round:r.roundId,team:this.team,original:this.original,alternative:this.alternative,official:finish(r),other:finish(b)},frames:this.frames}
      this.branch=undefined
    }
  }
  play(time:number){if(!this.last)return 'Hace falta cerrar una ronda con dos órdenes elegibles.';this.start=time;return 'Repetición en pantalla.'}
  request(time:number){
    if(this.last && this.requestedRound===this.last.view.round)return 'La tribuna ya pidió esta decisión.'
    if(this.last)this.requestedRound=this.last.view.round
    return this.view(time)?'La repetición ya está al aire.':this.play(time)
  }
  hide(){this.start=-Infinity}
  view(time:number):ReplayView|null{
    const age=time-this.start
    if(!this.last||age<0||age>=10)return null
    const frames=this.last.frames
    return {...this.last.view,frame:frames[Math.min(frames.length-1,Math.floor(age/8*frames.length))]}
  }
}
