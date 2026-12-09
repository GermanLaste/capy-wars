import type { Order, Pair, Team } from './arena'

export const commandsShow=['!puente','!orilla','!relevo','!terma','!fruta','!tapa1','!tapa2','!repetir'] as const
export type ShowCommand=typeof commandsShow[number]
export type Lane='puente'|'orilla'
export type RaceRecord={course:1,seconds:number,team:Team,community:string,trace:number[]}
export type Finish={score:Pair,fruit:Pair,winner:Team|'empate'|null}
export type ReplayFrame={score:Pair,dots:[number,number,Team][]}
export type ReplayView={round:number,team:Team,original:Order,alternative:Order,official:Finish,other:Finish,frame:ReplayFrame}
export type HighlightView={title:string,frame:ReplayFrame}
export type ProgramView={
  race:null|{phase:'voto'|'carrera'|'final',left:number,teams:Record<Team,string[]>,routes:Record<Team,Lane>,
    progress:Pair,finish:Pair,ghost:number|null,record:RaceRecord['seconds']|null,recordName:string,winner:Team|'empate'|null},
  pledge:null|{team:Team,kind:'terma'|'fruta',value:number,target:number,left:number,done:boolean},
  cover:null|{round:number,titles:[string,string],votes:[number,number],effect:string,frame:ReplayFrame},
  highlight?:HighlightView, canHighlight?:boolean,
  replay:ReplayView|null,hasReplay:boolean,desk:boolean,focus:'centro'|'corredor',deskResult:string,raceVisible:boolean,coverVisible:boolean,coverOpen:boolean
}
