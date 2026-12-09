import { z } from 'zod'
import { commandSchema, orders } from './arena'
import { giftFields } from './support'

const alias = commandSchema.shape.alias
export const studioAction = z.discriminatedUnion('action',[
  z.object({action:z.literal('read'),alias,text:z.string().trim().min(1).max(100)}),
  z.object({action:z.literal('flare'),alias,team:z.enum(['capi','ganso'])}).strict(),
  z.object({action:z.literal('gift'),alias,...giftFields}).strict(),
  z.object({action:z.literal('order-gift'),alias,participant:giftFields.participant,eventId:giftFields.eventId,
    stage:giftFields.stage,order:z.enum(orders),roundId:z.number().int().positive()}).strict(),
  z.object({action:z.enum(['skip','clear','mute','unmute','effects-on','effects-off','aliases-on','aliases-off','music-on','music-off','hits-on','hits-off'])})
])
export type GiftRow = {alias:string,count:number}
export type StudioState = {
  flare?:{alias:string,team:'capi'|'ganso',until:number},
  musicEnabled?:boolean, hitsEnabled?:boolean,
  aliasesHidden?:boolean, effectsEnabled:boolean, session:string, muted:boolean, queued:number,
  comment: {id:number,alias:string,text:string,voice:boolean,started:number} | null,
  gifts:GiftRow[], storm:number, stormAt:number
}
