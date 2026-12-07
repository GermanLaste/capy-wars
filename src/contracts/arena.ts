import { z } from 'zod'
import type { StudioState } from './studio'
import type { Rank } from './progress'

export const commandSchema = z.object({
  alias: z.string().trim().min(1).max(24).regex(/^[\p{L}\p{N}_ -]+$/u),
  command: z.enum(['!capi', '!ganso'])
})
export type Team = 'capi' | 'ganso'
export const arenaCommandSchema = commandSchema.extend({ command: z.enum(['!capi','!ganso','!salpicar']) })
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
  splash?: { alias: string, team: Team, at: number, x: number, y: number, count: number, final: boolean }
  phase: 'unavailable' | 'scheduled' | 'warning' | 'active' | 'defeated' | 'escaped',
  seconds: number, health: number, maxHealth: number
}
export type Snapshot = {
  studio?: StudioState
  seq: number, roundId: number, phase: Phase, left: number, time: number, paused: boolean,
  score: Pair, oranges: Pair, boost: Pair, control: Team | null, controlSeconds: number,
  winner: Team | 'empate' | null,
  units: Unit[], log: { id: number, text: string, team?: Team }[], waiting: number,
  rain: Rain, croc: CrocEvent
  evolutions: { alias: string, team: Team, rank: Rank }[], progressMessage: string
}
export const names = { capi: 'Capibaras', ganso: 'Gansos' }
export const spawnY = { capi: 477, ganso: 178 }
export const center = { x: 182, y: 327 }
