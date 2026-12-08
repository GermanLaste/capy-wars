import type Phaser from 'phaser'
import {center} from '../contracts/arena'
import {bosses,type BossState} from '../contracts/boss'

export function drawBossAttack(ink:Phaser.GameObjects.Graphics,b:BossState,time:number,reduced:boolean){
  if(b.phase!=='active')return
  const hit=time>=b.impact, color=bosses[b.kind].color
  ink.fillStyle(color,hit?.48:.19).lineStyle(hit?2.5:1.2,color,.95)
  for(const z of b.zones){
    const w=2*z.rx,h=2*z.ry
    if(z.shape==='lane'){
      ink.fillRect(z.x-z.rx,z.y-z.ry,w,h).strokeRect(z.x-z.rx,z.y-z.ry,w,h)
      for(let dx=-40;dx<=40;dx+=20)ink.lineBetween(z.x+dx,z.y-4,z.x+dx+6,z.y).lineBetween(z.x+dx+6,z.y,z.x+dx,z.y+4)
    }else if(z.shape==='ring'){
      const inner=z.inner??0
      for(let r=inner;r<1;r+=.055)ink.lineStyle(2,color,hit?.5:.20).strokeEllipse(z.x,z.y,w*r,h*r)
      ink.lineStyle(1.3,color,.95).strokeEllipse(z.x,z.y,w,h).strokeEllipse(z.x,z.y,w*inner,h*inner)
    }else{
      ink.fillEllipse(z.x,z.y,w,h).strokeEllipse(z.x,z.y,w,h)
      if(b.kind==='jelly')ink.lineBetween(z.x-4,z.y+4,z.x,z.y-3).lineBetween(z.x,z.y-3,z.x+4,z.y)
    }
  }
  if(!reduced && time-b.strikeAt<.35){
    for(const s of b.strikes){
      ink.lineStyle(1.6,s.team==='capi'?0xffbb64:0x88efff,.9).lineBetween(s.x,s.y-6,center.x,center.y-12)
    }
  }
}
