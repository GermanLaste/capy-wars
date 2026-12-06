import Phaser from 'phaser'
import './style.css'
import { names, type Snapshot } from '../contracts/arena'
import { clock, connect, phases } from '../contracts/live'

let latest: Snapshot | undefined
const find = (id: string) => document.getElementById(id)!
const set = (id:string,value:string) => { const el=find(id); if(el.textContent!==value)el.textContent=value }
let online = false
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
type Figure = { sprite: Phaser.GameObjects.Image, label: Phaser.GameObjects.Text, lastBorn: number }
class Pond extends Phaser.Scene {
  figures = new Map<string, Figure>()
  round = -1
  preload() {
    this.load.image('pond','/pond.png')
    for (const team of ['capi','ganso']) for (const role of ['guardian','runner','skirmisher'])
      this.load.image(team + role, '/' + team + '-' + role + '.png')
  }
  create() {
    this.add.image(0,0,'pond').setOrigin(0).setDisplaySize(360,640)
    find('scene').dataset.ready = 'true'
  }
  update(_time:number, delta:number) {
    const s = latest
    if(!s)return
    if(this.round!==s.roundId){
      for(const f of this.figures.values()){f.sprite.destroy();f.label.destroy()}
      this.figures.clear()
      this.round=s.roundId
    }
    const animate=!s.paused && !reduced
    const density=s.units.length>16
    const targetSize=density?25:39
    const newest=s.units.filter(u=>!u.npc && !u.id.startsWith('sim:')).slice(-3).map(u=>u.id)
    for(const u of s.units){
      let f=this.figures.get(u.id)
      if(!f){
        const sprite=this.add.image(u.x,u.y,u.team+u.role).setOrigin(.5,.78).setDisplaySize(targetSize,targetSize)
        const label=this.add.text(0,0,u.alias,{fontFamily:'Arial',fontStyle:'bold',fontSize:'9px',
          resolution:3,color:'#fffae5',backgroundColor:'#315447',padding:{x:3,y:1}}).setOrigin(.5,1)
        f={sprite,label,lastBorn:u.born}
        this.figures.set(u.id,f)
        if(!reduced && s.time-u.born<1 && !u.npc){
          const ring=this.add.ellipse(u.x,u.y,14,6).setStrokeStyle(1.5,0xffe4a3).setDepth(u.y+.2)
          this.tweens.add({targets:ring,scale:2.7,alpha:0,duration:800,onComplete:()=>ring.destroy()})
        }
      }
      const alive=u.downUntil<=s.time
      const bob=animate && s.phase==='disputar' ? Math.sin(s.time*8+u.x)*.9 : 0
      const blend=Math.min(1,delta/60)
      f.sprite.x+=(u.x-f.sprite.x)*blend
      f.sprite.y+=(u.y+bob-f.sprite.y)*blend
      f.sprite.setVisible(alive).setDepth(u.y+1).setFlipX(u.facing<0).setDisplaySize(targetSize,targetSize)
      const show=alive && (newest.includes(u.id) || (!density && (u.npc || s.time-u.born<5)))
      f.label.setPosition(f.sprite.x,f.sprite.y-targetSize*.57).setDepth(720).setVisible(show)
    }
    find('scene').dataset.units=String(this.figures.size)
  }
}
new Phaser.Game({ type: Phaser.CANVAS, width:360,height:640,parent:'scene',backgroundColor:'#51afab',
  pixelArt:true, antialias:false, audio:{noAudio:true}, banner:false, scene:Pond,
  scale:{mode:Phaser.Scale.NONE}, fps:{target:30} })
connect(s=>{
  latest=s
  set('round','RONDA '+String(s.roundId).padStart(2,'0'))
  set('timer',clock(s.left));set('phase',s.paused?'PAUSA':phases[s.phase].toUpperCase())
  set('c-score',String(s.score.capi));set('g-score',String(s.score.ganso))
  set('fruit','Naranjas · '+s.oranges.capi+' / '+s.oranges.ganso)
  set('objective',s.control?'Control de '+names[s.control]:'Capturá el islote')
  const text=s.paused?'Ronda en pausa':s.winner?(s.winner==='empate'?'¡Empate en el estanque!':'¡Ganan los '+names[s.winner]+'!'):''
  set('banner',text);find('banner').hidden=!text
},status=>{
  if(online!==status || !status)set('mode',status?'MODO PRUEBA':'RECONECTANDO')
  online=status
})
