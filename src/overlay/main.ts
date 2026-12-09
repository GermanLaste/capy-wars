import {applyTheme,theme} from '../contracts/tema'
import Phaser from 'phaser'
import './style.css'
import { renderProgram } from './programa'
import {bossKinds,bosses,type BossKind} from '../contracts/boss'
import {drawBossAttack} from './boss'
import {placeUnitLabel} from './unit-labels'
import {renderOrders} from './orders'
import {renderRosters} from './rosters'
import { drawGift } from './regalos-mapa'
import { renderStudio, disconnectStudio, manualBroadcast } from './studio'
import { center, teams, orders, names, roleHealth, type Snapshot, type Unit } from '../contracts/arena'
import { clock, connect, phases } from '../contracts/live'
import settings from '../../config/game.json'

applyTheme()
const find = (id: string) => document.getElementById(id)!
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const colors = { capi: parseInt(theme.capi.color.slice(1),16), ganso:parseInt(theme.ganso.color.slice(1),16) }
function set(id: string, value: string) {
  const el = find(id)
  if (el.textContent !== value) el.textContent = value
}
let latest: Snapshot | undefined
let welcome: { unit: Unit, until: number } | undefined
let noticeKey = ''
function announcement(s: Snapshot) {
  const enemy=bosses[s.bossKind??'croc'].name
  let kind = '', title = '', caption = '', icon = 'orange'
  if (s.paused) {
    kind = 'pause'; caption = 'ESTANQUE'; title = 'Ronda en pausa'
  } else if (s.phase === 'celebrar' && s.evolutions?.length && s.left <= 4) {
    const index = Math.floor((settings.celebration - s.left) / 2) % s.evolutions.length
    const evolution = s.evolutions[index]
    kind = 'evolution'; icon = evolution.team
    caption = '¡EVOLUCIONÓ! · ' + evolution.rank.toUpperCase()
    title = s.evolutions.length > 4 ? evolution.alias+' +'+(s.evolutions.length-1) : evolution.alias
  } else if (s.winner) {
    kind = 'win'; caption = s.exhibition ? 'EXHIBICIÓN' : 'FINAL DE RONDA'
    title = s.winner === 'empate' ? '¡Empate!' : '¡Ganan los ' + names[s.winner] + '!'
    if (s.winner !== 'empate') icon = s.winner
  } else if(s.legacyBoss && s.croc.phase==='active'){
    kind='croc';icon='croc';title='¡Derriben al jefe!';caption='TREGUA · !SALPICAR'
  } else if (s.croc.phase === 'warning') {
    kind = 'croc'; icon = s.bossKind??'croc'; title = '¡'+enemy.toUpperCase()+' A LA VISTA!'
    caption = 'SALPICÁ POR TU EQUIPO EN ' + clock(s.croc.seconds)
  } else if (s.croc.phase === 'active') {
    kind='croc'; icon=s.bossKind??'croc'; title=s.boss?enemy+' en combate':'¿Quién espanta al cocodrilo?'
    caption=(s.boss?'TROPAS ATACANDO · ':'')+'!SALPICAR · '+clock(s.croc.seconds)
  } else if (s.croc.winner && s.croc.seconds>0) {
    icon=s.croc.winner; kind='croc'; title=names[s.croc.winner]+' ganan Guardia'
    caption=s.tactics.effects[s.croc.winner] ? '🛡 GUARDIA · '+s.croc.seconds+' S' : 'GUARDIA EN EL DEPÓSITO'
  } else if(s.boss?.phase==='active'){
    kind='croc';icon=s.boss.kind;title=enemy+' en combate';caption=bosses[s.boss.kind].ability.toUpperCase()
  } else if(s.boss?.finishedAt && s.time-s.boss.finishedAt<3){
    kind='croc';icon=s.boss.kind;title=enemy+(s.boss.phase==='defeated'?' · victoria':' se sumergió')
    caption=s.boss.phase==='defeated'?'NARANJAS POR DAÑO':'FIN DE LA INVASIÓN'
  } else if (['escaped','tied'].includes(s.croc.phase) && s.croc.seconds>0) {
    kind='croc'; icon='croc'; title=enemy+' se retiró'
    caption=s.croc.phase==='tied' ? 'EMPATE DE SALPICONES' : 'TIEMPO AGOTADO'
  } else if (s.tactics.open && !s.tactics.ballot) {
    kind='vote'; title='!guardia · !atajo · !impulso'; caption='VOTÁ POR TU EQUIPO · '+s.tactics.seconds+' S'
  } else if (s.tactics.resultUntil>s.time && !s.tactics.outcome) {
    kind='order'; title=theme.capi.short+' · '+s.tactics.result.capi; caption=names.ganso.toUpperCase()+' · '+s.tactics.result.ganso.toUpperCase()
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
    img.src = icon==='capi'||icon==='ganso'?theme[icon].portrait:bossKinds.includes(icon as BossKind)?'/'+icon+'.png':'/orange-portrait.png'
    box.classList.remove('pop')
    if (kind && !reduced.matches) { void box.offsetWidth; box.classList.add('pop') }
  }
  set('notice-kind',caption)
  set('notice-title',title)
}

type Figure = {
  sprite: Phaser.GameObjects.Image, armor: Phaser.GameObjects.Image, label: Phaser.GameObjects.Text, cargo: Phaser.GameObjects.Image,
  badge:Phaser.GameObjects.Image, health: number, downUntil: number, hitAt: number
}
class Pond extends Phaser.Scene {
  private figures = new Map<string, Figure>()
  private fruit = new Map<number, Phaser.GameObjects.Image>()
  private crocodile?: Phaser.GameObjects.Image
  private sliceMarker!: Phaser.GameObjects.Image
  private ring!: Phaser.GameObjects.Ellipse
  private crowdSeats: {image:Phaser.GameObjects.Image, team:Unit['team'], restY:number}[] = []
  private windowAt=0
  private frameCount=0
  private session=''
  private masked=false
  private round = -1
  private lastTime = -1
  private ink!: Phaser.GameObjects.Graphics
  private bossInk!:Phaser.GameObjects.Graphics
  private labelLayoutFor?:Snapshot
  private labelObstacles:NonNullable<ReturnType<typeof placeUnitLabel>>[]=[]
  private giftInk!: Phaser.GameObjects.Graphics

  preload() {
    for (const order of orders) this.load.image(order,'/orden-'+order+'.png')
    this.load.image('pond',theme.map)
    this.load.image('orange','/orange-portrait.png')
    for(const kind of bossKinds)this.load.image(kind,'/'+kind+'.png')
    for (const team of teams) for (const tier of ['warrior','legendary'])
      this.load.image(team+tier,theme[team].sprites+'-'+tier+'.png')
    for (const team of teams) for (const role of ['guardian','runner','skirmisher'])
      this.load.image(team + role, theme[team].sprites+'-'+role+'.png')
  }
  create() {
    this.add.image(0,0,'pond').setOrigin(0).setDisplaySize(360,640)
    this.sliceMarker=this.add.image(center.x,center.y,'orange').setDisplaySize(27,27).setDepth(2).setVisible(false)
    this.ring = this.add.ellipse(center.x,center.y,114,54).setDepth(1)
    for(const [side,team] of [[-1,'capi'],[1,'ganso']] as const) {
      for(let seat=0;seat<3;seat++){
        const x=center.x+side*(67-seat*3), y=center.y-7+seat*8
        const image=this.add.image(x,y,team+'guardian').setOrigin(.5,.8)
          .setDisplaySize(11,11).setFlipX(side===1).setDepth(y)
        this.crowdSeats.push({image,team,restY:y})
      }
    }
    this.bossInk=this.add.graphics().setDepth(717)
    this.ink = this.add.graphics().setDepth(719)
    this.giftInk = this.add.graphics().setDepth(718)
    this.cameras.main.setZoom(1.53).centerOn(center.x,center.y)
    find('scene').dataset.ready = 'true'
    find('scene').dataset.camera = 'arena'
  }
  private clearRound() {
    for (const f of this.figures.values()) { f.sprite.destroy(); f.armor.destroy(); f.label.destroy(); f.cargo.destroy(); f.badge.destroy() }
    this.figures.clear()
    for (const item of this.fruit.values()) item.destroy()
    this.fruit.clear()
    if (this.crocodile) {
      this.crocodile.destroy()
      this.crocodile = undefined
    }
  }
  private drawCrocodile(s: Snapshot) {
    const b=s.boss
    const visible=b?b.phase==='active'||b.phase==='warning':s.croc.phase==='warning'||s.croc.phase==='active'
    const kind=b?.kind??'croc'
    this.bossInk.clear()
    if(b)drawBossAttack(this.bossInk,b,s.time,reduced.matches||s.studio?.effectsEnabled===false)
    if (!this.crocodile && visible) {
      this.crocodile=this.add.image(center.x,center.y,kind).setOrigin(.5,.84)
        .setDisplaySize(88,88).setDepth(center.y+.5)
    }
    this.crocodile?.setVisible(visible)
    if(this.crocodile && visible){
      const impact=b && b.phase==='active' && b.zones.length && s.time>=b.impact && !reduced.matches && s.studio?.effectsEnabled!==false
      this.crocodile.setTexture(kind).setDisplaySize(88,kind==='croc'?88:68)
      const dash=impact&&kind==='shark'&&b?Math.sin(2*Math.PI*(s.time-b.impact))*42:0
      this.crocodile.setPosition(center.x+dash,center.y+(impact?3:0))
    }
    const splash=s.croc.splash
    if (splash && s.time-splash.at<.7) this.crocodile?.setTint(colors[splash.team])
    else this.crocodile?.clearTint()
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
  private labelLayout(s:Snapshot){
    if(this.labelLayoutFor===s)return this.labelObstacles.slice()
    this.labelLayoutFor=s
    const view=this.cameras.main.worldView
    const canvas=find('scene').getBoundingClientRect()
    const sx=view.width/canvas.width,sy=view.height/canvas.height
    this.labelObstacles=[]
    for(const selector of ['.hud','#boss-status','#objective','#host-rail','#bubble','#radio-caption',
      '#gift-rail','#chat-bursts','#notice','.lower-hud']){
      const rect=document.querySelector(selector)?.getBoundingClientRect()
      if(!rect?.width||!rect.height)continue
      this.labelObstacles.push({x:view.left+(rect.left+rect.width/2-canvas.left)*sx,
        y:view.top+(rect.bottom-canvas.top)*sy,width:rect.width*sx,height:rect.height*sy})
    }
    return this.labelObstacles.slice()
  }
  update(_time: number, delta: number) {
    const s = latest
    this.giftInk.clear()
    if (!s) return
    if (!manualBroadcast && !s.paused && s.studio?.effectsEnabled && s.support?.cue) {
      drawGift(this.giftInk,s.support.cue,Date.now(),reduced.matches)
    }
    this.frameCount++
    if(_time-this.windowAt>=1000){
      if(this.windowAt)find('scene').dispatchEvent(new CustomEvent('arena-fps',{detail:this.frameCount*1000/(_time-this.windowAt)}))
      this.windowAt=_time;this.frameCount=0
    }
    if (this.round !== s.roundId || this.lastTime > s.time || this.session!==s.studio?.session || this.masked!==!!s.studio?.aliasesHidden) {
      this.clearRound()
      this.round = s.roundId
      this.session=s.studio?.session??''
      this.masked=!!s.studio?.aliasesHidden
    }
    this.lastTime = s.time
    const animate = !reduced.matches && s.studio?.effectsEnabled!==false
    const color = s.control ? colors[s.control] : 0xffefb6
    const slice=s.slice
    this.sliceMarker.setVisible(slice?.phase==='active'||slice?.phase==='warning')
    if(slice)this.sliceMarker.setPosition(slice.x,center.y-5).setAlpha(slice.phase==='warning'?.55:1)
    this.ring.setX(slice?.phase==='active'?slice.x:center.x)
    this.ring.setFillStyle(color,s.control ? .17 : .035).setStrokeStyle(s.control ? 2.4 : 1,color,.9)
    this.drawFruit(s,animate)
    this.drawCrocodile(s)
    this.ink.clear()
    if (animate && s.phase === 'disputar') {
      for (const ko of s.knockouts ?? []) {
        const t = (s.time-ko.at)/0.6
        if (t < 0 || t >= 1) continue
        const spread=1+t*1.7
        this.ink.fillStyle(0x752638,(1-t)*.8).fillRect(ko.x-3*spread,ko.y,6*spread,2)
        for (let i=0; i<10; i++) {
          const angle = (i+0.5)*Math.PI/10
          const x = ko.x + Math.cos(angle)*(4+20*t)
          const y = ko.y - 5 - Math.sin(angle)*(5+31*t) + 24*t*t
          this.ink.fillStyle(i%2 ? 0xaa2344 : 0xec4955, 1-t*t)
            .fillRect(Math.round(x), Math.round(y), i%3+2, i%2+2)
        }
      }
    }
    const splash = s.croc.splash
    if (splash && animate) {
      const t = (s.time-splash.at)/.6
      if (t >= 0 && t < 1) {
        const x = animate ? splash.x+(center.x-splash.x)*t : center.x
        const y = animate ? splash.y+(center.y-splash.y)*t-24*Math.sin(t*Math.PI) : center.y
        this.ink.fillStyle(colors[splash.team]).fillCircle(x,y,4)
        this.ink.fillStyle(0xc1ffff).fillCircle(x-1,y-1,2)
      }
    }
    const dense = s.units.length > 16
    for(const [index,seat] of this.crowdSeats.entries()){
      const cheering = animate && !dense && s.phase==='disputar' && s.control===seat.team
      seat.image.y=seat.restY-(cheering ? Math.max(0,Math.sin(s.time*5+index)) * 2.3 : 0)
    }
    const newest = s.units.filter(u => !u.npc && !u.id.startsWith('sim:')).slice(-3).map(u => u.id)
    const captionOrder=dense?[]:s.units.filter(u=>!u.npc && (u.downUntil<=s.time || s.phase==='celebrar'))
    const captionAnchors=new Map<string,{figure:Figure,x:number,y:number}>()
    for (const u of s.units) {
      let f = this.figures.get(u.id)
      if (!f) {
        const sprite = this.add.image(u.x,u.y,u.team + u.role).setOrigin(.5,.78)
        const label = this.add.text(0,0,u.alias,{ fontFamily:'Arial',fontStyle:'bold',fontSize:'9px',
          resolution:3,color:'#fffbe6',backgroundColor:u.team === 'capi' ? '#734425' : '#23575e',padding:{x:3,y:1} }).setOrigin(.5,1)
        const cargo = this.add.image(0,0,'orange').setDisplaySize(10,10)
        const armor = this.add.image(u.x,u.y,u.team+'warrior').setOrigin(.5,.78)
        const badge=this.add.image(u.x,u.y,'guardia').setDisplaySize(10,10).setDepth(721)
        f = { badge, sprite, armor, label, cargo, health:u.health, downUntil:u.downUntil, hitAt:-10 }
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
      const effect=s.tactics.effects[u.team]
      const enhanced=effect?.ids.includes(u.id)
      f.badge.setVisible(alive && !!enhanced)
      if (enhanced && effect) f.badge.setTexture(effect.order).setPosition(f.sprite.x-13,f.sprite.y-size*.70)
      const label=u.alias
      if (f.label.text!==label) f.label.setText(label)
      const barY = f.sprite.y-size*.58
      const showHealth = alive && (u.health < roleHealth[u.role] || (!dense && !u.npc && age < 4))
        && (!dense || newest.includes(u.id) || hit > 0)
      if (showHealth) {
        this.ink.fillStyle(0x173934).fillRect(f.sprite.x-9,barY,18,3)
        this.ink.fillStyle(colors[u.team]).fillRect(f.sprite.x-8,barY+1,16*u.health/roleHealth[u.role],1)
      }
      f.label.setVisible(false)
      if(alive)captionAnchors.set(u.id,{figure:f,x:f.sprite.x,y:barY-(showHealth ? 2 : 0)})
    }
    const placed=this.labelLayout(s)
    const obstacleCount=placed.length
    const view=this.cameras.main.worldView
    for(const unit of captionOrder){
      const anchor=captionAnchors.get(unit.id)
      if(!anchor)continue
      const {figure,x,y}=anchor
      const label=placeUnitLabel({x,y,width:figure.label.width,height:figure.label.height},placed,view.left+3,view.right-3)
      if(!label)continue
      placed.push(label)
      figure.label.setPosition(label.x,label.y).setDepth(720).setVisible(true)
      if(label.x!==x || label.y!==y)this.ink.lineStyle(1,colors[unit.team],.7)
        .lineBetween(x,y+1,label.x,label.y+(label.y>y?-label.height:0))
    }
    find('scene').dataset.names=String(dense?find('arena-rosters').querySelectorAll('li').length:placed.length-obstacleCount)
    find('scene').dataset.units = String(this.figures.size)
  }
}

new Phaser.Game({ type: Phaser.CANVAS, width:360,height:640,parent:'scene',backgroundColor:'#51afab',
  pixelArt:true, antialias:false, audio:{noAudio:true}, banner:false, scene:Pond,
  scale:{mode:Phaser.Scale.NONE}, fps:{target:60,limit:60} })
let lastLeader:Unit['team']|null=null, leadUntil=0
connect(s => {
  renderStudio(s.studio,s.paused,s.support,s)
  renderOrders(s)
  renderRosters(s)
  renderProgram(s,manualBroadcast)
  const previous = latest
  const samePlay=previous?.roundId===s.roundId && previous.studio?.session===s.studio?.session &&
    previous.time<=s.time && s.time-previous.time<1
  if(!samePlay){lastLeader=null;leadUntil=0}
  const leader=s.score.capi===s.score.ganso?null:s.score.capi>s.score.ganso?'capi':'ganso'
  if(leader && lastLeader && lastLeader!==leader){
    leadUntil=s.time+2.5
    set('lead-change','↗ '+names[leader])
  }
  if(leader)lastLeader=leader
  find('lead-change').hidden=s.phase!=='disputar'||s.time>=leadUntil||s.studio?.effectsEnabled===false
  for(const team of teams){
    const scoreBox=find(team==='capi'?'c-score':'g-score').closest('.team')!
    if(samePlay && s.oranges[team]>previous.oranges[team] && s.studio?.effectsEnabled!==false && !reduced.matches){
      scoreBox.classList.remove('delivery');void (scoreBox as HTMLElement).offsetWidth;scoreBox.classList.add('delivery')
    }
  }
  latest = s
  if (!previous || previous.studio?.session!==s.studio?.session || previous.studio?.aliasesHidden!==s.studio?.aliasesHidden || previous.roundId !== s.roundId || previous.time > s.time) welcome = undefined
  if (!previous || s.time<previous.time || s.time-previous.time<1.1) {
    const sameRound=previous && previous.studio?.session===s.studio?.session && previous.studio?.aliasesHidden===s.studio?.aliasesHidden && previous.roundId===s.roundId && previous.time<=s.time
    const known=new Set(sameRound ? previous.units.map(u=>u.id) : [])
    const joined = s.units.find(u => !u.npc && !u.id.startsWith('sim:') && !known.has(u.id) && s.time-u.born < 1.1)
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
    : s.phase === 'celebrar' ? (s.exhibition?'EXHIBICIÓN':'RESULTADO DE RONDA')
    : activeControl ? 'CONTROL · '+names[activeControl].toUpperCase() : 'ISLOTE DISPUTADO'
  const direction=(s.slice?.x??center.x)<center.x?'←':'→'
  set('objective-title',s.legacyBoss && croc==='active'?'TREGUA · ATAQUEN AL JEFE':s.slice?.phase==='active'?'GAJO '+direction+' · '+(activeControl?names[activeControl].toUpperCase():'EN DISPUTA'):objective)
  const loser=s.winner==='capi'?'ganso':s.winner==='ganso'?'capi':null
  const closing=s.phase==='celebrar' && s.left>4
  find('rematch').hidden=!closing
  if(closing){
    const fruit=loser?s.oranges[loser]:0, hits=loser?s.croc.hits[loser]:0
    const play=loser && fruit?names[loser]+' · '+fruit+(fruit===1?' naranja':' naranjas'):
      loser && hits?names[loser]+' · '+hits+(hits===1?' salpicón':' salpicones'):'El islote vuelve a estar en juego'
    set('rematch',play+' · ¿Revancha?')
  }
  const controlTime = find('control-time')
  controlTime.hidden = s.phase!=='disputar'
  set('control-time',s.legacyBoss?(croc==='active'?'CONTROL EN PAUSA':activeControl?'+1 PUNTO/S':'') : s.pressure.capi+' / '+s.pressure.ganso+(activeControl?' · +1 PUNTO/S':' · SIN PUNTO'))
  const bossStatus=find('boss-status')
  const b=s.boss, enemy=bosses[s.bossKind??'croc'].name
  bossStatus.dataset.encounter=b?'true':'false'
  bossStatus.hidden=b?!['warning','active'].includes(b.phase):!['warning','active'].includes(croc)
  const portrait=bossStatus.querySelector('img')!
  const src='/'+(b?.kind??'croc')+'.png'
  if(portrait.getAttribute('src')!==src)portrait.src=src
  set('boss-name',b?enemy+' · '+b.hp+'/'+b.maxHp+' PV':'Salud del cocodrilo')
  set('boss-skill',b && b.phase==='active'?(b.zones.length?(s.time<b.impact?'AVISO · ':'IMPACTO · ')+bosses[b.kind].ability:'Atacan ambos equipos'):'Invasión inminente')
  find('team-meters').hidden=!!s.legacyBoss||!!b
  find('shared-boss').hidden=!s.legacyBoss&&!b
  if(b||s.legacyBoss){
    const meter=find('shared-meter') as HTMLProgressElement
    meter.max=b?.maxHp??s.legacyBoss?.maxHealth??1;meter.value=b?.hp??s.legacyBoss?.health??0
  }
  find('order-stock').hidden=!!s.legacyBoss
  for (const team of teams) {
    const meter=find('meter-'+team) as HTMLProgressElement
    meter.max=s.croc.goals[team]
    meter.value=s.croc.hits[team]
    set('hits-'+team,s.croc.hits[team]+'/'+s.croc.goals[team])
  }
  const rematchHint = s.autoRematch ? 'Tu personaje vuelve · Elegí otro bando para cambiar' : 'Para cambiar de bando, elegí el otro equipo ahora'
  set('order-stock',closing?rematchHint:'Órdenes '+s.tactics.stock.capi+' / '+s.tactics.stock.ganso+(s.cheers?'　·　!alentar '+s.cheers.capi+' / '+s.cheers.ganso:''))
  const eventTimer = b?.phase==='active'?enemy.toUpperCase()+' · '+clock(Math.max(0,Math.ceil(b.end-s.time))):croc === 'scheduled' ? enemy.toUpperCase()+' EN '+clock(s.croc.seconds)
    : croc === 'warning' ? 'INVASIÓN EN '+clock(s.croc.seconds)
    : croc === 'active' ? 'INVASIÓN · '+clock(s.croc.seconds)
    : croc === 'defeated' ? enemy.toUpperCase()+' · FIN'
    : croc === 'escaped' ? enemy.toUpperCase()+' · FIN'
    : s.rain.phase === 'scheduled' || s.rain.phase === 'warning'
      ? 'LLUVIA EN '+clock(s.rain.seconds)
      : s.rain.phase === 'active' ? 'LLUVIA · '+clock(s.rain.seconds) : 'LLUVIA · FINALIZADA'
  set('event-timer',s.phase==='celebrar' ? 'REVANCHA · '+({rain:'LLUVIA',croc:'JEFE',slice:'GAJO'}[s.nextEvent??(s.roundId%2?'croc':'rain')]) :
    s.slice ? (s.slice.phase==='finished'?'GAJO · FINALIZADO':('GAJO '+direction+' '+clock(s.slice.seconds))) : croc==='tied' && b?.phase!=='active' ? 'SALPICÓN EMPATADO' : eventTimer)
  announcement(s)
},status => {
  set('mode',status ? (manualBroadcast||latest?.manualMode?'CHAT MANUAL':'MODO PRUEBA') : 'RECONECTANDO')
  if (!status) { latest = undefined; welcome = undefined; disconnectStudio(); renderProgram();renderOrders();renderRosters() }
})
