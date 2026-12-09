import { z } from 'zod'
import type { Team } from './arena'

export const designs=['storm','wave','flag','parade','comet','fireflies','confetti','drum'] as const
export type Design=typeof designs[number]
export const gifts = {
  storm:{id:'sim-rosa',emoji:'🌹',art:'🌩️',name:'Rosa',effect:'Lluvia y rayos sobre el islote',seconds:2},
  wave:{id:'sim-ola',emoji:'🌊',art:'🌊',name:'Ola',effect:'Una ola atraviesa el estanque',seconds:3},
  flag:{id:'sim-bandera',emoji:'🚩',art:'🚩',name:'Bandera',effect:'Banderines tras la jugada',seconds:4},
  parade:{id:'sim-desfile',emoji:'🎺',art:'🎺',name:'Desfile',effect:'Desfile de lanchas al cierre',seconds:5},
  comet:{id:'sim-cometa',emoji:'☄️',art:'☄️',name:'Meteorito',effect:'Cae un meteorito y abre un cráter',seconds:3},
  fireflies:{id:'sim-luciernagas',emoji:'✨',art:'✨',name:'Luciérnagas',effect:'Luciérnagas rodean la terma',seconds:3},
  confetti:{id:'sim-confeti',emoji:'🎉',art:'🎊',name:'Confeti',effect:'Confeti desde ambas orillas',seconds:3},
  drum:{id:'sim-tambor',emoji:'🥁',art:'🥁',name:'Tambor',effect:'Los tambores dibujan ondas',seconds:2}
} satisfies Record<Design,{id:string,emoji:string,art:string,name:string,effect:string,seconds:number}>
export const giftFields={
  testTeam:z.enum(['capi','ganso']).optional(),
  source:z.literal('simulator').optional(),version:z.literal(1).optional(),
  eventId:z.string().uuid(), count:z.number().int().min(1).max(99),
  giftId:z.string().min(1).max(64).optional(),participant:z.string().uuid().optional(), streak:z.string().uuid().optional(),
  stage:z.enum(['partial','final']).optional(), design:z.enum(designs).optional(),
  occurredAt:z.number().int().nonnegative().optional()
}
export const catalog:Readonly<Record<string,Design>>=Object.fromEntries(designs.map(d=>[gifts[d].id,d]))
export const giftSchema=z.object(giftFields)
export type GiftInput={alias:string} & z.infer<typeof giftSchema>
export type Side=Team|'neutral'
export type SupportCue={design:Design,side:Side,start:number,end:number}
export type SupportView={available?:readonly Design[],session?:string,totals:Record<Side,number>,revision:number,donors:{alias:string,count:number}[],thanks?:{alias:string,count:number},cue:SupportCue|null,partial:number}
// Rules shown in the paid-power rehearsal, per confirmed gift unit.
export const powerRules = {
  storm:'Rivales a media velocidad · 4 s',
  wave:'Aliados +50 % velocidad · 4 s',
  flag:'+2 puntos para tu equipo',
  parade:'+3 naranjas para tu equipo',
  comet:'3 de daño al rival más cerca del objetivo',
  fireflies:'Cura hasta 2 PV por aliado en pie',
  confetti:'+1 punto y +1 naranja',
  drum:'Aliados con daño doble · 4 s'
} satisfies Record<Design,string>
export type Grant={design:Design,team:Team,count:number,at:number,rematch:boolean}
