import { names, teams, type Pair, type Team } from '../contracts/arena'
import type { Lane, ProgramView, RaceRecord } from '../contracts/programa'
import type { Round } from './round'

const pair=():Pair=>({capi:0,ganso:0})
type Runner={id:string,alias:string}
export class Lancha {
  private seats:Record<Team,Runner[]>={capi:[],ganso:[]}
  private rotation=pair()
  private votes:Record<Team,Record<Lane,number>>={capi:{puente:0,orilla:0},ganso:{puente:0,orilla:0}}
  private voted=new Set<string>()
  private boosts=pair()
  private relay=new Set<string>()
  private startTime=0
  private route:Record<Team,Lane>={capi:'orilla',ganso:'orilla'}
  private progress=pair()
  private finish=pair()
  private trace:Record<Team,number[]>={capi:[],ganso:[]}
  private ghost:RaceRecord|null=null
  private community=''
  phase:'voto'|'carrera'|'final'|null=null
  winner:Team|'empate'|null=null

  start(r:Round,community:string,record:RaceRecord|null){
    if(this.phase==='voto'||this.phase==='carrera')return 'Ya hay una carrera en curso.'
    const roster=teams.map(team=>[...r.actors.values()].filter(a=>a.team===team&&!a.npc))
    if(roster.some(list=>list.length<3))return 'Anotá tres participantes por bando o usá Simular 50.'
    if(r.phase!=='disputar'||r.snapshot().left<26)return 'La lancha necesita 26 segundos de disputa disponibles.'
    for(const [i,team] of teams.entries()){
      const list=roster[i]
      this.seats[team]=[0,1,2].map(k=>list[(this.rotation[team]+k)%list.length]).map(({id,alias})=>({id,alias}))
      this.rotation[team]=(this.rotation[team]+3)%list.length
      this.votes[team]={puente:0,orilla:0}
    }
    this.boosts=pair();this.finish=pair();this.progress=pair();this.relay.clear();this.voted.clear()
    this.trace={capi:[],ganso:[]};this.ghost=record;this.community=community
    this.winner=null;this.phase='voto';this.startTime=r.time
    return 'La lancha abre ocho segundos de voto.'
  }
  input(team:Team,id:string,choice:Lane|'relevo'){
    if(choice==='relevo'){
      const segment=Math.min(2,Math.floor(this.progress[team]/34))
      if(this.phase!=='carrera'||this.finish[team]||this.seats[team][segment]?.id!==id)return 'El relevo corresponde al titular del tramo en curso.'
      if(this.relay.has(id))return 'Tu relevo ya cuenta.'
      this.relay.add(id);this.boosts[team]++
      return 'Relevo de '+names[team]+'.'
    }
    if(this.phase!=='voto')return 'La votación de ruta está cerrada.'
    if(this.voted.has(id))return 'Tu ruta ya cuenta.'
    this.voted.add(id);this.votes[team][choice]++
    return 'Ruta votada para '+names[team]+'.'
  }
  tick(r:Round):RaceRecord|null{
    if(!this.phase||this.phase==='final')return null
    const age=r.time-this.startTime
    if(this.phase==='voto'){
      if(age<8)return null
      for(const team of teams)this.route[team]=this.votes[team].puente>this.votes[team].orilla?'puente':'orilla'
      this.phase='carrera'
    }
    const elapsed=age-8
    for(const team of teams){
      const bridge=this.route[team]==='puente'
      const crowded=bridge && this.route.capi===this.route.ganso
      const rate=bridge?(crowded?7:8.6):8
      this.progress[team]=Math.min(100,elapsed*rate+this.boosts[team]*3)
      if(this.progress[team]>=100&&!this.finish[team])this.finish[team]=Math.round(elapsed*100)/100
      const index=Math.floor((elapsed+0.001)*4)
      if(index>=this.trace[team].length)this.trace[team].push(this.progress[team])
    }
    if(!this.finish.capi||!this.finish.ganso)return null
    this.phase='final'
    this.winner=this.finish.capi===this.finish.ganso?'empate':this.finish.capi<this.finish.ganso?'capi':'ganso'
    const team=this.winner==='empate'?'capi':this.winner
    if(this.ghost&&this.ghost.seconds<=this.finish[team])return null
    return {course:1,team,community:this.community,seconds:this.finish[team],trace:[...this.trace[team]]}
  }
  view(now:number,mask:boolean):ProgramView['race']{
    if(!this.phase)return null
    const elapsed=now-this.startTime-8
    const roster=(team:Team)=>this.seats[team].map((a,i)=>mask?'Titular '+(i+1):a.alias)
    return {phase:this.phase,left:Math.max(0,Math.ceil(-elapsed)),teams:{capi:roster('capi'),ganso:roster('ganso')},
      routes:{...this.route},progress:{...this.progress},finish:{...this.finish},winner:this.winner,
      record:this.ghost?.seconds??null,recordName:this.ghost?.community??'',ghost:this.ghost?(elapsed>=this.ghost.seconds?100:this.ghost.trace[Math.max(0,Math.floor(elapsed*4))]??0):null}
  }
}
