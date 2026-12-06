import Phaser from 'phaser'
import './style.css'
import { center, names, type Snapshot, type Unit } from '../contracts/arena'
import { clock, connect, phases } from '../contracts/live'

const find = (id: string) => document.getElementById(id)!
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const colors = { capi: 0xffa750, ganso: 0x74e3de }
function set(id: string, value: string) {
  const el = find(id)
  if (el.textContent !== value) el.textContent = value
}
let latest: Snapshot | undefined
let welcome: { unit: Unit, until: number } | undefined
let noticeKey = ''
function announcement(s: Snapshot) {
  let kind = '', title = '', caption = '', icon = 'orange'
  if (s.paused) {
    kind = 'pause'; caption = 'ESTANQUE'; title = 'Ronda en pausa'
  } else if (s.winner) {
    kind = 'win'; caption = 'FINAL DE RONDA'
    title = s.winner === 'empate' ? '¡Empate!' : '¡Ganan los ' + names[s.winner] + '!'
    if (s.winner !== 'empate') icon = s.winner
  } else if (welcome && welcome.until > s.time) {
    kind = 'entry'; icon = welcome.unit.team; caption = 'ENTRÓ A ' + names[welcome.unit.team].toUpperCase()
    title = welcome.unit.alias
  } else if (s.rain?.phase === 'active' || s.rain?.phase === 'warning') {
    kind = 'rain'; title = 'Lluvia de naranjas'
    caption = s.rain.phase === 'active' ? 'RECOLECTÁ FRUTA · ' + s.rain.seconds + ' S' : 'EMPIEZA EN ' + s.rain.seconds + ' S'
  }
  const box = find('notice')
  box.hidden = !kind
  const key = [kind,title,icon].join('/')
  if (key !== noticeKey) {
    noticeKey = key
    box.dataset.kind = kind
    const img = find('notice-icon') as HTMLImageElement
    img.src = '/' + icon + '-portrait.png'
    box.classList.remove('pop')
    if (kind && !reduced.matches) { void box.offsetWidth; box.classList.add('pop') }
  }
  set('notice-kind',caption)
  set('notice-title',title)
}

type Figure = {
  sprite: Phaser.GameObjects.Image, label: Phaser.GameObjects.Text, cargo: Phaser.GameObjects.Image,
  health: number, hitAt: number
}
class Pond extends Phaser.Scene {
  private figures = new Map<string, Figure>()
  private fruit = new Map<number, Phaser.GameObjects.Image>()
  private ring!: Phaser.GameObjects.Ellipse
  private round = -1
  private lastTime = -1

  preload() {
    this.load.image('pond','/pond.png')
    this.load.image('orange','/orange-portrait.png')
    for (const team of ['capi','ganso']) for (const role of ['guardian','runner','skirmisher'])
      this.load.image(team + role, '/' + team + '-' + role + '.png')
  }
  create() {
    this.add.image(0,0,'pond').setOrigin(0).setDisplaySize(360,640)
    this.ring = this.add.ellipse(center.x,center.y,114,54).setDepth(1)
    find('scene').dataset.ready = 'true'
  }
  private clearRound() {
    for (const f of this.figures.values()) { f.sprite.destroy(); f.label.destroy(); f.cargo.destroy() }
    this.figures.clear()
    for (const item of this.fruit.values()) item.destroy()
    this.fruit.clear()
  }
  private drawFruit(s: Snapshot, animate: boolean) {
    const seen = new Set<number>()
    for (const d of s.rain?.drops ?? []) {
      seen.add(d.id)
      let img = this.fruit.get(d.id)
      if (!img) {
        img = this.add.image(d.x,d.y,'orange').setDisplaySize(14,14)
        this.fruit.set(d.id,img)
      }
      const fall = animate ? Math.max(0,(d.landedAt-s.time)/.75) : 0
      img.setPosition(d.x, d.y - 4 - 55*fall*fall).setDepth(d.y + 2).setAngle(fall * 55)
    }
    for (const [id,img] of this.fruit) {
      if (!seen.has(id)) { img.destroy(); this.fruit.delete(id) }
    }
  }
  update(_time: number, delta: number) {
    const s = latest
    if (!s) return
    if (this.round !== s.roundId || this.lastTime > s.time) {
      this.clearRound()
      this.round = s.roundId
    }
    this.lastTime = s.time
    const animate = !reduced.matches
    const color = s.control ? colors[s.control] : 0xffefb6
    this.ring.setFillStyle(color,s.control ? .17 : .035).setStrokeStyle(s.control ? 2.4 : 1,color,.9)
    this.drawFruit(s,animate)
    const dense = s.units.length > 16
    const newest = s.units.filter(u => u.id.startsWith('local:')).slice(-3).map(u => u.id)
    for (const u of s.units) {
      let f = this.figures.get(u.id)
      if (!f) {
        const sprite = this.add.image(u.x,u.y,u.team + u.role).setOrigin(.5,.78)
        const label = this.add.text(0,0,u.alias,{ fontFamily:'Arial',fontStyle:'bold',fontSize:'9px',
          resolution:3,color:'#fffbe6',backgroundColor:u.team === 'capi' ? '#734425' : '#23575e',padding:{x:3,y:1} }).setOrigin(.5,1)
        const cargo = this.add.image(0,0,'orange').setDisplaySize(10,10)
        f = { sprite, label, cargo, health:u.health, hitAt:-10 }
        this.figures.set(u.id,f)
      }
      const alive = u.downUntil <= s.time
      if (u.health < f.health) f.hitAt = s.time
      f.health = u.health
      const hit = Math.max(0,1-(s.time-f.hitAt)*4)
      const age = s.time-u.born
      const landing = animate && !u.npc && age < .65 ? Math.sin(age/.65*Math.PI) : 0
      const moving = Math.hypot(u.x-f.sprite.x,u.y-f.sprite.y) > .7
      const bob = animate && s.phase === 'disputar' && moving ? Math.sin(s.time*9+u.x)*1.3 : 0
      const size = dense ? (newest.includes(u.id) ? 35 : 25) : 43
      const blend = Math.min(1,delta/55)
      f.sprite.x += (u.x-f.sprite.x)*blend
      f.sprite.y += (u.y+bob-landing*7-f.sprite.y)*blend
      f.sprite.setVisible(alive).setDepth(u.y+1).setFlipX(u.facing<0)
        .setDisplaySize(size*(1+landing*.2),size*(1+landing*.1)).setAngle(animate ? hit*u.facing*12 : 0)
      f.cargo.setPosition(f.sprite.x+u.facing*size*.32,f.sprite.y-size*.29).setDepth(u.y+2).setVisible(alive && u.carrying)
      const show = alive && (newest.includes(u.id) || (!dense && age<4 && !u.npc))
      f.label.setPosition(f.sprite.x,f.sprite.y-size*.6).setDepth(720).setVisible(show)
    }
    find('scene').dataset.units = String(this.figures.size)
  }
}

new Phaser.Game({ type: Phaser.CANVAS, width:360,height:640,parent:'scene',backgroundColor:'#51afab',
  pixelArt:true, antialias:false, audio:{noAudio:true}, banner:false, scene:Pond,
  scale:{mode:Phaser.Scale.NONE}, fps:{target:30} })
connect(s => {
  const previous = latest
  latest = s
  if (!previous || previous.roundId !== s.roundId || previous.time > s.time) welcome = undefined
  if (previous && s.time >= previous.time && s.time-previous.time < 1.1) {
    const known = new Set(previous.roundId === s.roundId ? previous.units.map(u=>u.id) : [])
    const joined = s.units.find(u => u.id.startsWith('local:') && !known.has(u.id) && s.time-u.born < 1.1)
    if (joined) welcome = { unit:joined, until:s.time+3 }
  }
  set('round','RONDA '+String(s.roundId).padStart(2,'0'))
  set('timer',clock(s.left)); set('phase',s.paused?'PAUSA':phases[s.phase].toUpperCase())
  set('c-score',String(s.score.capi)); set('g-score',String(s.score.ganso))
  set('fruit','Naranjas · '+s.oranges.capi+' / '+s.oranges.ganso)
  find('field').dataset.control = s.control ?? 'neutral'
  set('objective',s.control ? 'Islote · ' + names[s.control] : 'Capturá el islote')
  announcement(s)
},status => {
  set('mode',status ? 'MODO PRUEBA' : 'RECONECTANDO')
  if (!status) { latest = undefined; welcome = undefined }
})
