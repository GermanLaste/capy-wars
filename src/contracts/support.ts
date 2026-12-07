import { z } from 'zod'
import type { Team } from './arena'

export const designs=['storm','wave','flag','parade'] as const
export type Design=typeof designs[number]
export const designNames:Record<Design,string>={storm:'Tormenta',wave:'Ola',flag:'Bandera',parade:'Desfile'}
export const giftFields={
  source:z.literal('simulator').optional(),version:z.literal(1).optional(),
  eventId:z.string().uuid(), count:z.number().int().min(1).max(99),
  giftId:z.string().min(1).max(64).optional(),participant:z.string().uuid().optional(), streak:z.string().uuid().optional(),
  stage:z.enum(['partial','final']).optional(), design:z.enum(designs).optional(),
  occurredAt:z.number().int().nonnegative().optional()
}
export const catalog:Readonly<Record<string,Design>>={'sim-rosa':'storm','sim-ola':'wave','sim-bandera':'flag','sim-desfile':'parade'}
export const giftSchema=z.object(giftFields)
export type GiftInput={alias:string} & z.infer<typeof giftSchema>
export type Side=Team|'neutral'
export type SupportCue={design:Design,side:Side,start:number,end:number}
export type SupportView={session?:string,totals:Record<Side,number>,revision:number,donors:{alias:string,count:number}[],cue:SupportCue|null,partial:number}
