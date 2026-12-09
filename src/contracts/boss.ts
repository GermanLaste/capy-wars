import type { Pair,Team } from './arena'

export const bossKinds=['croc','shark','jelly','whale'] as const
export type BossKind=typeof bossKinds[number]
export const bosses={
  croc:{name:'Cocodrilo',ability:'Coletazo',color:0xf6b848,damage:1},
  shark:{name:'Tiburón',ability:'Embestida',color:0xff765a,damage:2},
  jelly:{name:'Medusa',ability:'Descarga triple',color:0xd693ff,damage:1},
  whale:{name:'Ballena',ability:'Onda de marea',color:0x62e7ef,damage:2}
} as const
export type Zone={shape:'circle'|'lane'|'ring',x:number,y:number,rx:number,ry:number,inner?:number}
export type BossState={
  kind:BossKind,phase:'warning'|'active'|'defeated'|'escaped',hp:number,maxHp:number,
  start:number,end:number,impact:number,cycle:number,damageBy:Pair,hitUnits:Pair,
  zones:Zone[],strikes:{x:number,y:number,team:Team}[],strikeAt:number,finishedAt?:number
}
export function inZone(z:Zone,x:number,y:number){
  const dx=Math.abs(x-z.x)/z.rx,dy=Math.abs(y-z.y)/z.ry
  if(z.shape==='lane')return dx<=1 && dy<=1
  const distance=dx*dx+dy*dy
  return distance<=1 && distance>=(z.inner??0)**2
}
