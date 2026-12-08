import type Phaser from 'phaser'
import type { SupportCue } from '../contracts/support'
import {center} from '../contracts/arena'
import {theme} from '../contracts/tema'

type Ink=Phaser.GameObjects.Graphics
const tau=Math.PI*2
const colors={capi:parseInt(theme.capi.color.slice(1),16),ganso:parseInt(theme.ganso.color.slice(1),16),neutral:0xffea9a}

function storm(g:Ink,x:number,t:number){
  for(let i=0;i<3;i++){
    const cx=116+i*61+Math.sin(t*4+i)*3, cy=267+(i%2)*6
    g.fillStyle(0x344c6d).fillRect(cx-16,cy,34,8).fillRect(cx-10,cy-5,18,7)
    g.fillStyle(0x8495a4).fillRect(cx-11,cy-4,14,3).fillRect(cx+6,cy-2,7,2)
  }
  for(let i=0;i<48;i++){
    const y=278+((i*29+t*240)%95), rx=83+((i*41+210-(y-278)*.23)%205)
    g.lineStyle(1.3,0x99e8ff,.85).lineBetween(rx,y,rx-2,y+5)
  }
  const stroke=t>.18&&t<.38 || t>.58&&t<.82
  if(stroke){
    const dx=t<.5?0:25
    const bx=x+dx
    g.lineStyle(4,0x475076).lineBetween(bx+8,276,bx-3,298).lineBetween(bx-3,298,bx+6,295).lineBetween(bx+6,295,bx-7,321)
    g.lineStyle(2,0xffed94).lineBetween(bx+8,276,bx-3,298).lineBetween(bx-3,298,bx+6,295).lineBetween(bx+6,295,bx-7,321)
    g.lineStyle(1.4,0xddffff,.9).strokeEllipse(bx-7,322,24,7)
  }
}
function meteor(g:Ink,x:number,y:number,t:number,side:number){
  if(t<.48){
    const a=t/.48, mx=x-side*57*(1-a), my=y-103*(1-a*a)
    g.lineStyle(1.5,0xffde82,.85).strokeEllipse(x,y,24-10*a,8-3*a)
    g.fillStyle(0xea6533).fillTriangle(mx-6,my+2,mx+7,my-4,mx-side*24,my-29)
    g.fillStyle(0xffcf59).fillTriangle(mx-3,my+1,mx+5,my-3,mx-side*14,my-18)
    g.fillStyle(0x493844).fillRect(mx-6,my-4,12,9).fillRect(mx-4,my-6,7,13)
    g.fillStyle(0xffa251).fillRect(mx+1,my-4,4,4).fillRect(mx-4,my,3,3)
  }else{
    const a=(t-.48)/.52
    g.fillStyle(0x644b42).fillEllipse(x,y,32,14)
    g.fillStyle(0xf6aa55).fillEllipse(x,y-1,26,10)
    g.fillStyle(0x443b40).fillEllipse(x,y-2,22,8)
    g.fillStyle(0xc57555).fillRect(x-5,y-3,4,2)
    if(a<.75)g.lineStyle(2,0xffdf92,1-a/.75).strokeEllipse(x,y-1,20+a*86,8+a*31)
    for(let i=0;i<9;i++){
      const angle=i*tau/9, px=x+Math.cos(angle)*(10+23*a),py=y+Math.sin(angle)*(4+10*a)-Math.sin(a*Math.PI)*14
      g.fillStyle(i%2?0xffb15c:0x725342,1-a*.55).fillRect(px,py,3,2)
    }
  }
}
function wave(g:Ink,t:number,side:number){
  const y=side>0?357-57*t:300+57*t
  for(let i=0;i<25;i++){
    const x=96+i*7, crest=y+Math.sin(i*.58-t*9)*3.5
    g.fillStyle(0x267fa2,.7).fillRect(x,crest,8,7)
    g.fillStyle(0x5adee1).fillRect(x,crest-2,7,3)
    if(i%3!==1)g.fillStyle(0xe4ffec).fillRect(x+1,crest-3,5,2)
  }
}
function pennant(g:Ink,x:number,y:number,color:number,flutter:number){
  g.fillStyle(0x4b4843).fillRect(x,y-18,2,19)
  g.fillStyle(color).fillTriangle(x+2,y-18,x+16,y-15+flutter,x+2,y-9)
  g.fillStyle(0xfff1cd).fillRect(x+3,y-16,4,2)
}
export function drawGift(g:Ink,cue:SupportCue,now:number,reduced:boolean){
  if(now<cue.start||now>=cue.end||cue.end<=cue.start)return
  const t=reduced ? .68 : (now-cue.start)/(cue.end-cue.start)
  const side=cue.side==='ganso'?-1:1,color=colors[cue.side]
  const x=center.x-side*32,y=center.y+8
  switch(cue.design){
    case 'storm':storm(g,x,t);break
    case 'comet':meteor(g,x,y,t,side);break
    case 'wave':wave(g,t,side);break
    case 'flag':
      for(let i=0;i<5;i++)pennant(g,107+i*34,335+Math.sin(i*1.5)*12,color,Math.sin(t*12+i)*3)
      break
    case 'parade':
      for(let i=0;i<5;i++){
        const px=88+((i*40+t*94)%190),py=359+Math.sin(i+t*9)*2
        g.fillStyle(0x503f3c).fillEllipse(px,py,22,9)
        g.fillStyle(0xe6a75e).fillRect(px-10,py-4,20,3)
        pennant(g,px-2,py-3,color,Math.sin(t*10+i)*2)
        g.lineStyle(1,0xc5f8ec).lineBetween(px-15,py+3,px-23,py+3)
      }
      break
    case 'fireflies':
      for(let i=0;i<20;i++){
        const px=99+(i*37)%164+Math.sin(t*7+i)*7,py=305+(i*19)%40+Math.cos(t*8+i)*7
        g.fillStyle(0xffe65b,.22).fillCircle(px,py,4).fillStyle(0xffffa0).fillRect(px-1,py-1,2.5,2.5)
      }
      break
    case 'confetti':
      for(let i=0;i<36;i++){
        const age=(t*1.55+i*.027)%1,dir=i%2?-1:1
        const px=center.x+dir*(74-age*(44+i%21)),py=349-Math.sin(age*Math.PI)*(36+i%29)
        g.fillStyle([color,0xef718c,0xf9df6d,0x79d8ec][i%4]).fillRect(px,py,2+i%3,2)
      }
      break
    case 'drum':
      for(const dir of [-1,1]){
        const px=center.x+dir*69,py=center.y+3
        for(let i=0;i<2;i++){
          const beat=(t*2+i*.5)%1
          g.lineStyle(2,color,1-beat).strokeEllipse(px,py,10+beat*55,5+beat*23)
        }
        g.fillStyle(0x5c4140).fillRect(px-6,py-7,12,10)
        g.fillStyle(color).fillRect(px-5,py-6,10,7)
        g.fillStyle(0xffefce).fillEllipse(px,py-7,13,4)
      }
  }
}
