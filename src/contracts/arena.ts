import {teamCommand,theme} from './tema'
import { z } from 'zod'
import type { StudioState } from './studio'
import type { Rank } from './progress'
import { commandsShow, type ProgramView } from './programa'

export const commandSchema = z.object({
  alias: z.string().trim().min(1).max(24).regex(/^[\p{L}\p{N}_ -]+$/u),
  command: z.preprocess(teamCommand,z.enum(['!capi', '!ganso']))
})
export type Team = 'capi' | 'ganso'
export const arenaCommandSchema = commandSchema.extend({ participant:z.string().uuid().optional(), command: z.preprocess(teamCommand,z.enum(['!capi','!ganso','!alentar','!salpicar','!guardia','!atajo','!impulso',...commandsShow])) })
export const teams = ['capi','ganso'] as const
export const orders = ['guardia','atajo','impulso'] as const
export type Order = typeof orders[number]
export const orderNames={guardia:'Guardia',atajo:'Atajo',impulso:'Impulso'}
export const orderGiftIcons={guardia:'🛡️',atajo:'🐾',impulso:'💧'}
export type OrderOutcome={order:Order, votes:number, runnerUp:number, affected:number, missing?:number, tied:boolean}
export type Effect = { order:Order, until:number, ids:string[] }
export type Tactics = {
  stock:Pair, overflow:Pair, open:boolean, seconds:number,
  votes:Record<Team,Record<Order,number>>, effects:Record<Team,Effect|null>,
  result:Record<Team,string>, resultUntil:number,
  ballot?:'chat'|'gift', outcome?:Partial<Record<Team,OrderOutcome>>
}
export const emptyBallot=()=>({guardia:0,atajo:0,impulso:0})
export const emptyTactics=():Tactics=>({
  stock:{capi:0,ganso:0},overflow:{capi:0,ganso:0},open:false,seconds:0,
  votes:{capi:emptyBallot(),ganso:emptyBallot()},effects:{capi:null,ganso:null},
  result:{capi:'',ganso:''},resultUntil:0
})
export type Phase = 'preparar' | 'disputar' | 'celebrar'
export type Role = 'guardian' | 'runner' | 'skirmisher'
export const roleHealth = { guardian: 5, runner: 3, skirmisher: 4 }
export type Unit = {
  id: string, alias: string, team: Team, role: Role, npc: boolean, x: number, y: number,
  born: number, downUntil: number, health: number, carrying: boolean, facing: number, rank: Rank, attackAt?: number
}
export type Pair = Record<Team, number>
export type OrangeDrop = { id: number, team: Team, x: number, y: number, landedAt: number }
export type Rain = {
  phase: 'scheduled' | 'warning' | 'active' | 'finished', seconds: number, drops: OrangeDrop[]
}
export type CrocEvent = {
  splash?: { alias: string, team: Team, at: number, x: number, y: number, count: number }
  phase: 'unavailable' | 'scheduled' | 'warning' | 'active' | 'defeated' | 'escaped' | 'tied',
  seconds: number, hits: Pair, goals: Pair, winner: Team | null
}
export type Snapshot = {
  manualMode?:boolean
  autoRematch?: boolean
  knockouts?: {x:number,y:number,at:number}[]
  chatBursts?: {command:string,count:number,at:number}[]
  lastPower?:import('./support').Grant
  pilot?:string
  powersAvailable?:boolean
  giftsPowered?:boolean
  boss?:import('./boss').BossState
  bossKind?:import('./boss').BossKind
  program?:ProgramView
  legacyBoss?: {health:number,maxHealth:number}
  studio?: StudioState
  support?: import('./support').SupportView
  eventType?: 'rain' | 'croc' | 'slice'
  nextEvent?: 'rain'|'croc'|'slice'
  slice?: {x:number, phase:'warning'|'active'|'scheduled'|'finished', seconds:number}
  cheers?: Pair
  seq: number, roundId: number, phase: Phase, left: number, time: number, paused: boolean,
  score: Pair, oranges: Pair, canAdvance:boolean, pressure: Pair, exhibition:boolean, tactics:Tactics, control: Team | null, controlSeconds: number,
  winner: Team | 'empate' | null,
  units: Unit[], log: { id: number, at:number, text: string, team?: Team }[], waiting: number,
  rain: Rain, croc: CrocEvent
  evolutions: { alias: string, team: Team, rank: Rank }[], progressMessage: string
}
export const names = { capi: theme.capi.name, ganso: theme.ganso.name }
export const spawnY = { capi: 477, ganso: 177 }
export const center = { x: 182, y: 327 }
