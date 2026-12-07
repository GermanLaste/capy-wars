import {Round, type TargetPolicy} from '../src/game/round'
import config from '../config/game.json'
import {center, orders, type Team, type Order} from '../src/contracts/arena'

// Rotate the lateral destination together with the two teams in a mirrored replay.
class ReflectedSlice extends Round {
  override get sliceX(){return 2*center.x-super.sliceX}
}
function play(seed:number, a:number, b:number, mirror:boolean, policy:Order|'auto'|'none'='auto',
  cap=config.pressureCap, window=0, targets:TargetPolicy='first',slice=false) {
  const Arena=slice && mirror?ReflectedSlice:Round
  const round=new Arena(undefined,seed,cap,targets)
  const teamA:Team=mirror?'ganso':'capi'
  const teamB:Team=mirror?'capi':'ganso'
  // Alternate the two events with the same event in both paired runs.
  if(slice){while(round.roundId<3)round.tick()}
  else if (seed%2===0) while (round.roundId===1) round.tick()
  const arrivals=Array.from({length:a+b},(_,i)=>({
    alias:'Agente '+i, team:i<a?teamA:teamB, at:(seed*(i+1)*17)%180
  }))
  let saturated=0, saturationPoints=0, previous=0
  let secondsBOnIsland=0, secondsBAtCap=0, knockoutsA=0, knockoutsB=0
  const start=round.ticks
  while(round.phase!=='celebrar'){
    for(const actor of arrivals) if(round.ticks-start===actor.at) round.join(actor.alias,actor.team)
    if(round.phase==='disputar' && round.elapsed%config.tickHz===0){
      const sec=round.elapsed/config.tickHz
      for(const [i,actor] of arrivals.entries()){
        if(config.voteStarts.some(t=>sec===t+(i+seed)%5)){
          const order=actor.team===teamA && sec>=window && (!window || sec<window+config.voteDuration) ? policy : actor.team===teamA && window ? 'none' : 'auto'
          if(order!=='none') round.vote(actor.alias,order==='auto'?orders[(seed+i)%3]:order)
        }
        if(round.croc.phase==='active' && sec===config.crocAtBattleSecond+(i+seed)%8)
          round.splash(actor.alias)
      }
    }
    round.tick()
    if(round.elapsed%config.tickHz===0){
      if (round.phase !== 'preparar' && round.ticks > start + config.preparation * config.tickHz) {
        const pressure = round.pressure[teamB]
        if (pressure > 0) secondsBOnIsland++
        if (pressure === cap) secondsBAtCap++
        for (const unit of round.actors.values()) {
          if (unit.npc || unit.downUntil !== round.time + config.respawnSeconds) continue
          if (unit.team === teamA) knockoutsA++
          else knockoutsB++
        }
      }
      const total=round.score.capi+round.score.ganso
      if(round.pressure.capi===cap && round.pressure.ganso===cap){
        saturated++
        saturationPoints+=total-previous
      }
      previous=total
    }
  }
  return {margin:round.score[teamA]-round.score[teamB],fruitA:round.oranges[teamA],fruitB:round.oranges[teamB],
    result:round.winner===teamA?1:round.winner===teamB?-1:0,saturated,saturationPoints,
    secondsBOnIsland, secondsBAtCap, knockoutsA, knockoutsB, redundantDamage:round.redundantDamage}
}

function compareTargets() {
  function paired(seed:number, targets:TargetPolicy) {
    return [false,true].map(mirror=>play(seed,35,15,mirror,'auto',config.pressureCap,0,targets))
  }
  function summarize(runs:ReturnType<typeof play>[]) {
    const mean = (key:keyof ReturnType<typeof play>) => runs.reduce((total,run)=>total+run[key],0)/runs.length
    return {
      rounds:runs.length, minorityWins:runs.filter(run=>run.result===-1).length, draws:runs.filter(run=>run.result===0).length,
      meanMargin:mean('margin'), meanSecondsMinorityOnIsland:mean('secondsBOnIsland'), meanSecondsMinorityAtCap:mean('secondsBAtCap'),
      meanMajorityKnockouts:mean('knockoutsA'), meanMinorityKnockouts:mean('knockoutsB'), meanBothAtCap:mean('saturated'),
      meanMajorityFruit:mean('fruitA'), meanMinorityFruit:mean('fruitB'), meanRedundantDamage:mean('redundantDamage')
    }
  }
  const replays = Array.from({length:200},(_,i)=>{
    const seed = 571+i
    return {seed, first:paired(seed,'first'), nearest:paired(seed,'nearest'), spread:paired(seed,'spread')}
  })
  for (const event of ['all','rain','croc']) {
    const group = replays.filter(({seed})=>event==='all' || seed%2===(event==='rain'?1:0))
    const first=group.flatMap(replay=>replay.first)
    const nearest=group.flatMap(replay=>replay.nearest)
    const mirrorMismatches = (policy:TargetPolicy) => group.filter(replay=>
      JSON.stringify(replay[policy][0])!==JSON.stringify(replay[policy][1])
    ).length
    console.log(JSON.stringify({event, seeds:group.length, first:summarize(first), nearest:summarize(nearest),
      spread:summarize(group.flatMap(replay=>replay.spread)), spreadMirrorMismatches:mirrorMismatches('spread'),
      firstMirrorMismatches:mirrorMismatches('first'), nearestMirrorMismatches:mirrorMismatches('nearest'),
      smallerMargin:nearest.filter((run,i)=>run.margin<first[i].margin).length,
      increasedMargin:nearest.filter((run,i)=>run.margin>first[i].margin).length}))
  }
}

function fullBalance() {
for(const [a,b] of [[0,0],[1,0],[1,1],[3,0],[5,5],[25,25],[35,15],[50,0]]){
  let wins=0, losses=0, draws=0, mismatch=0, diff=0, min=Infinity,max=-Infinity
  let fruitA=0,fruitB=0,saturated=0,saturationPoints=0
  for(let seed=571;seed<771;seed++){
    const original=play(seed,a,b,false), mirror=play(seed,a,b,true)
    if(JSON.stringify(original)!==JSON.stringify(mirror)) mismatch++
    for(const run of [original,mirror]){
      if(run.result===1)wins++; else if(run.result===-1)losses++; else draws++
      diff+=run.margin; min=Math.min(min,run.margin);max=Math.max(max,run.margin)
      fruitA+=run.fruitA;fruitB+=run.fruitB;saturated+=run.saturated;saturationPoints+=run.saturationPoints
    }
  }
  console.log(JSON.stringify({a,b,n:400,wins,losses,draws,mismatch,meanMargin:diff/400,min,max,fruitA,fruitB,saturated,saturationPoints}))
}
for(const window of config.voteStarts) for(const order of orders){
  let margin=0,wins=0
  for(let seed=571;seed<771;seed++){
    const base=play(seed,5,5,false,'none'), active=play(seed,5,5,false,order,config.pressureCap,window)
    margin+=active.margin-base.margin
    wins+=Number(active.result===1)-Number(base.result===1)
  }
  console.log(JSON.stringify({window,order,pairs:200,marginChange:margin/200,winChangePP:wins/2}))
}

for (const cap of [4,8]) {
  let minorityWins=0,draws=0,margin=0
  for(let seed=571;seed<771;seed++) for(const mirror of [false,true]){
    const run=play(seed,35,15,mirror,'auto',cap)
    minorityWins+=Number(run.result===-1)
    draws+=Number(run.result===0)
    margin+=run.margin
  }
  console.log(JSON.stringify({cap,a:35,b:15,n:400,minorityWins,draws,meanMargin:margin/400}))
}
}

function compareSlice(){
  for(const [a,b] of [[0,0],[1,0],[1,1],[3,0],[5,5],[25,25],[35,15],[50,0]]){
    let wins=0,losses=0,draws=0,margin=0,mismatches=0
    for(let seed=571;seed<771;seed++){
      const pair=[false,true].map(mirror=>play(seed,a,b,mirror,'auto',config.pressureCap,0,'first',true))
      if(JSON.stringify(pair[0])!==JSON.stringify(pair[1]))mismatches++
      for(const run of pair){
        if(run.result===1)wins++;else if(run.result===-1)losses++;else draws++
        margin+=run.margin
      }
    }
    console.log(JSON.stringify({event:'slice',a,b,rounds:400,wins,losses,draws,meanMargin:margin/400,mirrorMismatches:mismatches}))
  }
}
if(process.argv.includes('--slice'))compareSlice()
else if (process.argv.includes('--targets')) compareTargets()
else fullBalance()
