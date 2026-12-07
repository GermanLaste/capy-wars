import { z } from 'zod'
import { commandSchema } from './arena'

const alias = commandSchema.shape.alias
export const studioAction = z.discriminatedUnion('action',[
  z.object({action:z.literal('read'),alias,text:z.string().trim().min(1).max(100)}),
  z.object({action:z.literal('gift'),alias,eventId:z.string().uuid(),count:z.number().int().min(1).max(99)}),
  z.object({action:z.enum(['skip','clear','mute','unmute'])})
])
export type GiftRow = {alias:string,count:number}
export type StudioState = {
  session:string, muted:boolean, queued:number,
  comment: {id:number,alias:string,text:string,voice:boolean,started:number} | null,
  gifts:GiftRow[], storm:number, stormAt:number
}
