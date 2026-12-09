import settings from '../config/game.json' with {type: 'json'}
import { Round } from '../src/game/round.ts'
import { bossKinds } from '../src/contracts/boss.ts'

const seeds = Array.from({length: 24}, (_, index) => 571 + index)
for (const [capi, ganso] of [[1,1], [5,5], [25,25], [35,15], [15,35]]) {
  for (const kind of bossKinds) {
    let impacts = 0, falls = 0, defeated = 0, seconds = 0
    for (const seed of seeds) {
      const round = new Round(undefined, seed)
      for (const [side, size] of [['capi', capi], ['ganso', ganso]]) {
        for (let i = 1; i <= size; i++) round.join(side + ' ' + i, side)
      }
      while (round.roundId === 1) round.tick()
      round.bossKind = kind
      while (round.boss?.phase !== 'active') round.tick()
      while (round.boss.phase === 'active') {
        const hits = round.boss.hitUnits.capi + round.boss.hitUnits.ganso
        round.tick()
        if (round.boss.hitUnits.capi + round.boss.hitUnits.ganso === hits) continue
        falls += round.snapshot().units.filter(unit => unit.downUntil === round.time + settings.respawnSeconds).length
      }
      impacts += round.boss.hitUnits.capi + round.boss.hitUnits.ganso
      defeated += Number(round.boss.phase === 'defeated')
      seconds += round.boss.finishedAt - round.boss.start
    }
    console.log(JSON.stringify({kind, capi, ganso, rounds:seeds.length, impacts, falls, defeated, seconds}))
  }
}
