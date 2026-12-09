import settings from '../../config/game.json'
import { names, type Team } from '../contracts/arena'
import type { ProgramView, RaceRecord, ShowCommand } from '../contracts/programa'
import { Lancha } from './lancha'
import { Repeticion, fieldFrame } from './repeticion'
import { Jugada } from './jugada'
import type { Round } from './round'

export class Programa {
  readonly replay=new Repeticion()
  readonly highlight=new Jugada()
  readonly race=new Lancha()
  private raceUntil=-Infinity
  private coverUntil=-Infinity
  private cover:ProgramView['cover']=null
  private coverVotes=new Set<string>()
  private promise:ProgramView['pledge']=null
  private signed=new Set<Team>()
  private since=0
  private initialFruit=0
  private held=0
  private pledgeUntil=-Infinity
  private roundId=0
  private lastEffect=''
  private effectRound=0
  private deskUntil=-Infinity
  private deskResult=''
  private deskStart={points:0,fruit:0}
  private leader:Team|null=null
  private overtake=''
  private focus:ProgramView['focus']='centro'
  private record:RaceRecord|null
  warning=''
  constructor(record:RaceRecord|null,private saveRecord:(r:RaceRecord)=>RaceRecord){this.record=record}
  gift(round:number,description:string){this.effectRound=round;this.lastEffect=description}
  startRace(r:Round,community:string){
    if(r.paused)return 'Reanudá la ronda para largar.'
    const reply=this.race.start(r,community,this.record)
    if(this.race.phase==='voto'){this.raceUntil=Infinity;this.coverUntil=-Infinity;this.replay.hide()}
    return reply
  }
  desk(r:Round,focus:'centro'|'corredor'){
    if(r.phase!=='disputar'||settings.battle-r.elapsed/settings.tickHz<14)return 'Los relatores necesitan catorce segundos de disputa disponibles.'
    this.hide();this.focus=focus;this.deskUntil=r.time+14;this.deskResult=''
    this.deskStart={points:r.score.capi+r.score.ganso,fruit:r.oranges.capi+r.oranges.ganso}
    return 'Doble lectura en pantalla.'
  }
  hide(){this.coverUntil=-Infinity;this.raceUntil=-Infinity;this.deskUntil=-Infinity;this.replay.hide();this.highlight.hide();this.pledgeUntil=-Infinity}
  showCover(r:Round){
    if(!this.cover)return 'Primero tiene que terminar una ronda.'
    this.coverUntil=r.time+8;this.replay.hide();return 'Votación de tapa en pantalla.'
  }
  command(r:Round,id:string,cmd:ShowCommand){
    if(r.paused)return 'Reanudá la ronda para participar.'
    if(cmd==='!repetir')return this.replay.request(r.time)
    const actor=r.actors.get(id)
    if(!actor||actor.npc)return 'Entrá con !capi o !ganso para participar.'
    if(cmd==='!puente'||cmd==='!orilla'||cmd==='!relevo')return this.race.input(actor.team,id,cmd==='!puente'?'puente':cmd==='!orilla'?'orilla':'relevo')
    if(cmd==='!tapa1'||cmd==='!tapa2'){
      if(!this.cover||r.time>=this.coverUntil)return 'La votación de tapa está cerrada.'
      if(this.coverVotes.has(id))return 'Tu tapa ya cuenta.'
      this.coverVotes.add(id);this.cover.votes[cmd==='!tapa1'?0:1]++
      return 'Voto de portada registrado.'
    }
    if(r.phase!=='disputar'||r.snapshot().left<8||this.signed.has(actor.team)||this.promise&&!this.promise.done)return 'Esperá una ventana libre de ocho segundos o la próxima ronda.'
    const kind=cmd==='!terma'?'terma':'fruta'
    this.signed.add(actor.team);this.since=r.time;this.held=0;this.initialFruit=r.oranges[actor.team]
    this.promise={team:actor.team,kind,target:kind==='terma'?5:2,value:0,left:8,done:false}
    this.pledgeUntil=r.time+11
    return 'Desafío firmado por '+names[actor.team]+'.'
  }
  after(r:Round){
    this.replay.after(r)
    this.highlight.observe(r)
    if(this.roundId!==r.roundId){this.signed.clear();this.promise=null;this.leader=null;this.overtake='';this.roundId=r.roundId}
    const ahead=r.score.capi===r.score.ganso?null:r.score.capi>r.score.ganso?'capi':'ganso'
    if(ahead&&this.leader&&ahead!==this.leader)this.overtake=names[ahead]+' pasaron al frente · '+r.score.capi+'–'+r.score.ganso
    if(ahead)this.leader=ahead
    if(r.time<this.deskUntil && r.time>=this.deskUntil-4 && !this.deskResult){
      this.deskResult=(r.score.capi+r.score.ganso-this.deskStart.points)+' puntos en la terma · '+(r.oranges.capi+r.oranges.ganso-this.deskStart.fruit)+' entregas'
    }
    const p=this.promise
    if(p&&!p.done){
      this.held=r.control===p.team?this.held+1:0
      p.value=Math.min(p.target,p.kind==='fruta'?r.oranges[p.team]-this.initialFruit:Math.floor(this.held/settings.tickHz))
      p.left=Math.max(0,Math.ceil(8-(r.time-this.since)));p.done=p.value>=p.target||p.left===0||r.phase!=='disputar'
    }
    const racing=this.race.phase==='carrera'
    const record=this.race.tick(r)
    if(racing&&this.race.phase==='final'&&this.raceUntil===Infinity)this.raceUntil=r.time+7
    if(record){try{this.record=this.saveRecord(record);this.warning=''}catch{this.warning='No se pudo guardar el récord de la lancha.'}}
    if(r.phase==='celebrar'&&this.cover?.round!==r.roundId){
      const result=r.winner==='empate'?'Empate en la terma':names[r.winner!]+' ganan la ronda'
      const fruitTeam=r.oranges.capi>=r.oranges.ganso?'capi':'ganso'
      this.cover={round:r.roundId,titles:[this.overtake||result,names[fruitTeam]+' entregaron '+r.oranges[fruitTeam]+' naranjas'],votes:[0,0],
        effect:this.effectRound===r.roundId?this.lastEffect:'',frame:fieldFrame(r)}
      this.coverVotes.clear()
    }
  }
  snapshot(r:Round,masked:boolean):ProgramView{
    return {race:this.race.view(r.time,masked),raceVisible:r.time<this.raceUntil,pledge:r.time<this.pledgeUntil?this.promise:null,
      highlight:this.highlight.view(r),canHighlight:this.highlight.available(r),
      cover:this.cover,coverVisible:r.time<this.coverUntil+4,coverOpen:r.time<this.coverUntil,hasReplay:this.replay.ready,replay:this.replay.view(r.time),
      desk:r.time<this.deskUntil,focus:r.time<this.deskUntil-9?this.focus:this.focus==='centro'?'corredor':'centro',deskResult:this.deskResult}
  }
}
