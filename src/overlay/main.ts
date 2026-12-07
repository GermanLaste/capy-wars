import Phaser from 'phaser'
import './style.css'
import { renderStudio, disconnectStudio } from './studio'
import { center, names, roleHealth, type Snapshot, type Unit } from '../contracts/arena'
import { clock, connect, phases } from '../contracts/live'
import settings from '../../config/game.json'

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
  } else if (s.phase === 'celebrar' && s.evolutions?.length && s.left > 3) {
    const index = Math.floor((settings.celebration - s.left) / 2) % s.evolutions.length
    const evolution = s.evolutions[index]
    kind = 'evolution'; icon = evolution.team
    caption = '¡EVOLUCIONÓ! · ' + evolution.rank.toUpperCase()
    title = s.evolutions.length > 4 ? evolution.alias+' +'+(s.evolutions.length-1) : evolution.alias
  } else if (s.winner) {
    kind = 'win'; caption = 'FINAL DE RONDA'
    title = s.winner === 'empate' ? '¡Empate!' : '¡Ganan los ' + names[s.winner] + '!'
    if (s.winner !== 'empate') icon = s.winner
  } else if (s.croc.phase === 'warning') {
    kind = 'croc'; icon = 'croc'; title = '¡INVASIÓN DEL COCODRILO!'
    caption = 'TREGUA EN ' + clock(s.croc.seconds)
  } else if (s.croc.phase === 'active') {
    kind = 'croc'; icon = 'croc'; title = '¡DERRIBEN AL JEFE!'
    const splash = s.croc.splash
    caption = splash && s.time-splash.at < 3 ? splash.alias+' SALPICÓ · '+splash.count+' 💧' : '!SALPICAR · '+clock(s.croc.seconds)
  } else if (s.croc.phase === 'defeated' && s.croc.seconds > 0) {
    kind = 'croc'; icon = 'croc'; title = '¡COCODRILO DERROTADO!'
    caption = s.croc.splash?.final ? s.croc.splash.alias+' DIO EL ÚLTIMO SALPICÓN' : 'AMBAS BASES RECIBEN REFUERZO'
  } else if (s.croc.phase === 'escaped' && s.croc.seconds > 0) {
    kind = 'croc'; icon = 'croc'; title = 'EL COCODRILO ESCAPÓ'
    caption = 'SIN REFUERZO'
  } else if (welcome && welcome.until > s.time) {
    kind = 'entry'; icon = welcome.unit.team; caption = 'ENTRÓ A ' + names[welcome.unit.team].toUpperCase()
    if (welcome.unit.rank !== 'Común') caption += ' · ' + welcome.unit.rank.toUpperCase()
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
    img.src = icon === 'croc' ? '/croc.png' : '/' + icon + '-portrait.png'
    box.classList.remove('pop')
    if (kind && !reduced.matches) { void box.offsetWidth; box.classList.add('pop') }
  }
  set('notice-kind',caption)
  set('notice-title',title)
}

type Figure = {
  sprite: Phaser.GameObjects.Image, armor: Phaser.GameObjects.Image, label: Phaser.GameObjects.Text, cargo: Phaser.GameObjects.Image,
  health: number, downUntil: number, hitAt: number
}
type CrocodileFigure = {
  sprite: Phaser.GameObjects.Image, healthBack: Phaser.GameObjects.Rectangle, healthFill: Phaser.GameObjects.Rectangle
}
class Pond extends Phaser.Scene {
  private figures = new Map<string, Figure>()
  private fruit = new Map<number, Phaser.GameObjects.Image>()
  private crocodile?: CrocodileFigure
  private ring!: Phaser.GameObjects.Ellipse
  private crowdSeats: {image:Phaser.GameObjects.Image, team:Unit['team'], restY:number}[] = []
  private round = -1
  private lastTime = -1
  private ink!: Phaser.GameObjects.Graphics

  preload() {
    this.load.image('pond','/pond.png')
    this.load.image('orange','/orange-portrait.png')
    this.load.image('croc','/croc.png')
    for (const team of ['capi','ganso']) for (const tier of ['warrior','legendary'])
      this.load.image(team+tier,'/'+team+'-'+tier+'.png')
    for (const team of ['capi','ganso']) for (const role of ['guardian','runner','skirmisher'])
      this.load.image(team + role, '/' + team + '-' + role + '.png')
  }
  create() {
    this.add.image(0,0,'pond').setOrigin(0).setDisplaySize(360,640)
    this.ring = this.add.ellipse(center.x,center.y,114,54).setDepth(1)
    for(const [side,team] of [[-1,'capi'],[1,'ganso']] as const) {
      for(let seat=0;seat<3;seat++){
        const x=center.x+side*(67-seat*3), y=center.y-7+seat*8
        const image=this.add.image(x,y,team+'guardian').setOrigin(.5,.8)
          .setDisplaySize(11,11).setFlipX(side===1).setDepth(y)
        this.crowdSeats.push({image,team,restY:y})
      }
    }
    this.ink = this.add.graphics().setDepth(719)
    this.cameras.main.setZoom(1.53).centerOn(center.x,center.y)
    find('scene').dataset.ready = 'true'
    find('scene').dataset.camera = 'arena'
  }
  private clearRound() {
    for (const f of this.figures.values()) { f.sprite.destroy(); f.armor.destroy(); f.label.destroy(); f.cargo.destroy() }
    this.figures.clear()
    for (const item of this.fruit.values()) item.destroy()
    this.fruit.clear()
    if (this.crocodile) {
      this.crocodile.sprite.destroy()
      this.crocodile.healthBack.destroy()
      this.crocodile.healthFill.destroy()
      this.crocodile = undefined
    }
  }
  private drawCrocodile(s: Snapshot) {
    const visible = s.croc.phase === 'warning' || s.croc.phase === 'active'
    if (!this.crocodile && visible) {
      const sprite = this.add.image(center.x,center.y,'croc').setOrigin(.5,.84)
        .setDisplaySize(88,88).setDepth(center.y+.5)
      const healthBack = this.add.rectangle(center.x,center.y-13,84,8,0x203d36,.96).setDepth(center.y+2)
      const healthFill = this.add.rectangle(center.x-38,center.y-13,76,4,0xb7dc68,1)
        .setOrigin(0,.5).setDepth(center.y+3)
      this.crocodile = {sprite,healthBack,healthFill}
    }
    if (!this.crocodile) return
    this.crocodile.sprite.setVisible(visible).setDepth(center.y+.5)
    this.crocodile.healthBack.setVisible(visible)
    this.crocodile.healthFill.setVisible(visible)
    const ratio = s.croc.maxHealth ? Phaser.Math.Clamp(s.croc.health/s.croc.maxHealth,0,1) : 0
    this.crocodile.healthFill.setPosition(center.x-38,center.y-13).setSize(76*ratio,4)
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
    this.drawCrocodile(s)
    this.ink.clear()
    const splash = s.croc.splash
    if (splash) {
      const t = (s.time-splash.at)/.6
      if (t >= 0 && t < 1) {
        const x = animate ? splash.x+(center.x-splash.x)*t : center.x
        const y = animate ? splash.y+(center.y-splash.y)*t-24*Math.sin(t*Math.PI) : center.y
        this.ink.fillStyle(0x1b839d).fillCircle(x,y,4)
        this.ink.fillStyle(0xc1ffff).fillCircle(x-1,y-1,2)
      }
    }
    const dense = s.units.length > 16
    for(const [index,seat] of this.crowdSeats.entries()){
      const cheering = animate && !dense && s.phase==='disputar' && s.control===seat.team
      seat.image.y=seat.restY-(cheering ? Math.max(0,Math.sin(s.time*5+index)) * 2.3 : 0)
    }
    const newest = s.units.filter(u => u.id.startsWith('local:')).slice(-3).map(u => u.id)
    for (const u of s.units) {
      let f = this.figures.get(u.id)
      if (!f) {
        const sprite = this.add.image(u.x,u.y,u.team + u.role).setOrigin(.5,.78)
        const label = this.add.text(0,0,u.alias,{ fontFamily:'Arial',fontStyle:'bold',fontSize:'9px',
          resolution:3,color:'#fffbe6',backgroundColor:u.team === 'capi' ? '#734425' : '#23575e',padding:{x:3,y:1} }).setOrigin(.5,1)
        const cargo = this.add.image(0,0,'orange').setDisplaySize(10,10)
        const armor = this.add.image(u.x,u.y,u.team+'warrior').setOrigin(.5,.78)
        f = { sprite, armor, label, cargo, health:u.health, downUntil:u.downUntil, hitAt:-10 }
        this.figures.set(u.id,f)
      }
      const alive = u.downUntil <= s.time || s.phase === 'celebrar'
      const downed = u.downUntil > f.downUntil
      if (u.health < f.health || downed) {
        f.hitAt = s.time
      }
      f.health = u.health
      f.downUntil = u.downUntil
      const hit = Math.max(0,1-(s.time-f.hitAt)*4)
      const age = s.time-u.born
      const landing = animate && !u.npc && age < .65 ? Math.sin(age/.65*Math.PI) : 0
      const moving = Math.hypot(u.x-f.sprite.x,u.y-f.sprite.y) > .7
      const bob = animate && s.phase === 'disputar' && moving ? Math.sin(s.time*9+u.x)*1.3 : 0
      const size = dense ? (newest.includes(u.id) ? 35 : 25) : 43
      const blend = Math.min(1,delta/55)
      const attackAge = s.time-(u.attackAt ?? -10)
      const strike = animate && attackAge < .5 ? Math.sin(Math.PI*attackAge/.5) : 0
      const reach = u.team === 'ganso' ? 8 : 4
      f.sprite.x += (u.x+u.facing*reach*strike-f.sprite.x)*blend
      f.sprite.y += (u.y+bob-landing*7-f.sprite.y)*blend
      f.sprite.setVisible(alive).setDepth(u.y+1).setFlipX(u.facing<0)
        .setDisplaySize(size*(1+landing*.2+.12*strike),size*(1+landing*.1-.08*strike)).setAngle(animate ? (hit*12-strike*9)*u.facing : 0)
      f.armor.setVisible(alive && (u.rank === 'Guerrero' || u.rank === 'Legendario'))
      if (f.armor.visible) {
        const texture = u.team + (u.rank === 'Legendario' ? 'legendary' : 'warrior')
        if (f.armor.texture.key !== texture) f.armor.setTexture(texture)
        f.armor.setPosition(f.sprite.x,f.sprite.y).setAngle(f.sprite.angle).setFlipX(f.sprite.flipX)
          .setDisplaySize(f.sprite.displayWidth,f.sprite.displayHeight).setDepth(u.y+1.4)
      }
      f.cargo.setPosition(f.sprite.x+u.facing*size*.32,f.sprite.y-size*.29).setDepth(u.y+2).setVisible(alive && u.carrying)
      const show = alive && (newest.includes(u.id) || (!dense && age<4 && !u.npc))
      const barY = f.sprite.y-size*.58
      const showHealth = alive && (u.health < roleHealth[u.role] || (show && age < 4)) && (!dense || show || hit > 0)
      if (showHealth) {
        this.ink.fillStyle(0x173934).fillRect(f.sprite.x-9,barY,18,3)
        this.ink.fillStyle(colors[u.team]).fillRect(f.sprite.x-8,barY+1,16*u.health/roleHealth[u.role],1)
      }
      f.label.setPosition(f.sprite.x,barY-(showHealth ? 2 : 0)).setDepth(720).setVisible(show)
    }
    find('scene').dataset.units = String(this.figures.size)
  }
}

new Phaser.Game({ type: Phaser.CANVAS, width:360,height:640,parent:'scene',backgroundColor:'#51afab',
  pixelArt:true, antialias:false, audio:{noAudio:true}, banner:false, scene:Pond,
  scale:{mode:Phaser.Scale.NONE}, fps:{target:30} })
connect(s => {
  renderStudio(s.studio,s.paused)
  const previous = latest
  latest = s
  if (!previous || previous.roundId !== s.roundId || previous.time > s.time) welcome = undefined
  if (previous && s.time >= previous.time && s.time-previous.time < 1.1) {
    const known = new Set(previous.roundId === s.roundId ? previous.units.map(u=>u.id) : [])
    const joined = s.units.find(u => u.id.startsWith('local:') && !known.has(u.id) && s.time-u.born < 1.1)
    if (joined) welcome = { unit:joined, until:s.time+3 }
  }
  set('round','RONDA '+String(s.roundId).padStart(2,'0'))
  set('timer',clock(s.left))
  const phaseLabel = s.phase === 'disputar' ? 'FIN DE RONDA' : s.phase === 'celebrar' ? 'SIGUIENTE RONDA' : phases[s.phase].toUpperCase()
  set('phase',s.paused?'PAUSA':phaseLabel)
  set('c-score',String(s.score.capi)); set('g-score',String(s.score.ganso))
  const total = s.score.capi+s.score.ganso
  find('tug').style.setProperty('--share',(total ? 100*s.score.capi/total : 50)+'%')
  set('fruit','Naranjas · '+s.oranges.capi+' / '+s.oranges.ganso+' · desempate')
  find('field').dataset.control = s.control ?? 'neutral'
  const activeControl = s.phase === 'disputar' ? s.control : null
  const croc = s.croc.phase
  const objective = s.phase === 'preparar' ? 'DISPUTA EN BREVE'
    : s.phase === 'celebrar' ? 'RESULTADO DE RONDA'
    : croc === 'active' ? 'TREGUA · ATAQUEN AL JEFE'
    : croc === 'warning' ? 'INVASIÓN DEL COCODRILO'
    : croc === 'defeated' && s.croc.seconds > 0 ? 'COCODRILO DERROTADO'
    : croc === 'escaped' && s.croc.seconds > 0 ? 'EL COCODRILO ESCAPÓ'
    : activeControl ? 'CONTROL · '+names[activeControl].toUpperCase() : 'ISLOTE DISPUTADO'
  set('objective-title',objective)
  const controlTime = find('control-time')
  const frozenControl = s.phase === 'disputar' && croc === 'active'
  controlTime.hidden = !activeControl && !frozenControl
  set('control-time',frozenControl
    ? activeControl ? 'CONGELADO · '+names[activeControl].toUpperCase()+' · '+clock(s.controlSeconds) : 'CONTROL EN PAUSA'
    : activeControl ? clock(s.controlSeconds)+' · +1 PUNTO/S' : '')
  const bossStatus = find('boss-status')
  bossStatus.hidden = croc !== 'warning' && croc !== 'active'
  const bossHealth = find('boss-health') as HTMLProgressElement
  bossHealth.max = s.croc.maxHealth || 1
  bossHealth.value = s.croc.health
  set('boss-health-text',s.croc.health+' / '+s.croc.maxHealth)
  const eventTimer = croc === 'scheduled' ? 'COCODRILO EN '+clock(s.croc.seconds)
    : croc === 'warning' ? 'INVASIÓN EN '+clock(s.croc.seconds)
    : croc === 'active' ? 'INVASIÓN · '+clock(s.croc.seconds)
    : croc === 'defeated' ? 'COCODRILO DERROTADO'
    : croc === 'escaped' ? 'COCODRILO ESCAPÓ'
    : s.rain.phase === 'scheduled' || s.rain.phase === 'warning'
      ? 'LLUVIA EN '+clock(s.rain.seconds)
      : s.rain.phase === 'active' ? 'LLUVIA · '+clock(s.rain.seconds) : 'LLUVIA · FINALIZADA'
  set('event-timer',eventTimer)
  announcement(s)
},status => {
  set('mode',status ? 'MODO PRUEBA' : 'RECONECTANDO')
  if (!status) { latest = undefined; welcome = undefined; disconnectStudio() }
})
