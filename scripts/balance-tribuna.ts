import {Round} from '../src/game/round'
import type {Team} from '../src/contracts/arena'
import config from '../config/game.json'

for (const [a,b] of [[5,5],[8,3]]) {
  for (const votes of ['ninguno','solo A','ambos']) {
    const results=[]
    for (const mirror of [false,true]) {
      const teamA:Team=mirror?'ganso':'capi', teamB:Team=mirror?'capi':'ganso'
      const totals={capi:0,ganso:0,empate:0,ordenesA:0,ordenesB:0}
      for(let seed=571;seed<671;seed++){
        const r=new Round(undefined,seed)
        for(let tick=0;r.phase!=='celebrar';tick++){
          if(tick<180)for(let i=0;i<a+b;i++){
            if((seed*(i+1)*17)%180===tick)r.join('Agente '+i,i<a?teamA:teamB)
          }
          if(r.phase==='disputar' && config.voteStarts.some(t=>r.elapsed===(t+1)*config.tickHz)){
            if(votes!=='ninguno')r.vote('Agente 0','guardia')
            if(votes==='ambos')r.vote('Agente '+a,'guardia')
          }
          r.tick()
        }
        totals[r.winner!]++
        for(const h of r.orderHistory)if(h.result==='guardia')totals[h.team===teamA?'ordenesA':'ordenesB']++
      }
      results.push({teamA,...totals})
    }
    console.log(JSON.stringify({a,b,votes,results}))
  }
}
