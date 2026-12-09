import {center, type Unit} from '../contracts/arena'
import {bosses,inZone,type BossState,type BossKind,type Zone} from '../contracts/boss'
import settings from '../../config/game.json'

export function bossHealth(population:number){
  // Two NPCs alone can land at most 34 damage before the invasion ends.
  return Math.max(35,10+population*6)
}
export function createBoss(kind:BossKind,start:number,population:number):BossState{
  const hp=bossHealth(population)
  return {kind,phase:'warning',hp,maxHp:hp,start,end:start+settings.crocDuration,impact:0,cycle:-1,
    damageBy:{capi:0,ganso:0},hitUnits:{capi:0,ganso:0},zones:[],strikes:[],strikeAt:-1}
}
function pattern(kind:BossKind,cycle:number):Zone[]{
  const {x,y}=center,side=cycle%2?-1:1
  switch(kind){
    case 'croc':return [{shape:'circle',x:x+side*10,y,rx:34,ry:25}]
    case 'shark':return [{shape:'lane',x,y:y+side*8,rx:72,ry:14}]
    case 'jelly':return [-1,0,1].map(n=>({shape:'circle',x:x+n*28,y:y+(n===0?-1:1)*side*11,rx:18,ry:18}))
    case 'whale':return [{shape:'ring',x,y,rx:58,ry:42,inner:0.33}]
  }
}
export function fightBoss<T extends Unit>(boss:BossState,time:number,actors:Iterable<T>,hurt:(unit:T,amount:number)=>void,attack:(unit:T)=>number){
  if(boss.phase==='defeated'||boss.phase==='escaped'||time<boss.start)return
  if(boss.hp===0){boss.phase='defeated';boss.zones=[];return}
  if(time>=boss.end){boss.phase='escaped';boss.zones=[];return}
  boss.phase='active'
  const tick=Math.round((time-boss.start)*settings.tickHz)
  const cycle=Math.floor(tick/(4*settings.tickHz)), beat=tick%(4*settings.tickHz)
  if(boss.cycle!==cycle){
    boss.cycle=cycle
    boss.zones=pattern(boss.kind,cycle)
    boss.impact=boss.start+cycle*4+1.5
  }
  if(beat===1.5*settings.tickHz){
    for(const unit of actors){
      if(unit.downUntil>time || !boss.zones.some(z=>inZone(z,unit.x,unit.y)))continue
      hurt(unit,bosses[boss.kind].damage)
      boss.hitUnits[unit.team]++
    }
  }
  if(beat===2*settings.tickHz)boss.zones=[]
  if(tick===0||tick%settings.tickHz)return
  boss.strikes=[]
  boss.strikeAt=time
  for(const unit of actors){
    if(unit.downUntil>time || Math.hypot(unit.x-center.x,unit.y-center.y)>56)continue
    unit.attackAt=time
    unit.facing=Math.sign(center.x-unit.x)||unit.facing
    const damage=attack(unit)
    boss.damageBy[unit.team]+=damage
    boss.hp=Math.max(0,boss.hp-damage)
    if(!boss.strikes.some(s=>s.team===unit.team))boss.strikes.push({x:unit.x,y:unit.y,team:unit.team})
  }
  if(boss.hp===0){boss.phase='defeated';boss.zones=[]}
}
