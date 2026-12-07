import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const filename=process.argv[2]??'docs/ejemplo-sesion-06.json'
const data=JSON.parse(await readFile(filename,'utf8'))
assert.equal(data.source,'simulator')
assert.equal(data.version,1)

const seen=new Set(),streaks=new Map(),supporters=new Set()
const units={capi:0,ganso:0,neutral:0}
for(const event of data.history.filter(e=>e.type==='gift')){
  if(seen.has(event.eventId))continue
  seen.add(event.eventId)
  const key=event.participantKey+'/'+event.streakId
  const row=streaks.get(key)??{round:event.round,run:event.run,side:event.side,partial:0,count:0,closed:false}
  if(row.closed)continue
  row.partial=Math.max(row.partial,event.count)
  if(event.stage==='final'){
    row.closed=true;row.count=event.count
    units[row.side]+=row.count
    supporters.add(event.participantKey)
  }
  streaks.set(key,row)
}
assert.deepEqual([...seen].sort(),Object.keys(data.events).sort(),'IDs de eventos')
assert.equal(streaks.size,Object.keys(data.streaks).length,'Cantidad de rachas')
for(const [key,row] of streaks){
  for(const field of Object.keys(row))assert.equal(data.streaks[key]?.[field],row[field],key+' · '+field)
}
assert.deepEqual(data.summary.units,units,'Totales por bando')
assert.equal(data.summary.supporters,supporters.size,'Aportantes distintos')
const rounds=Object.values(data.rounds)
assert.equal(data.summary.rounds,rounds.length,'Resultados registrados')
for(const round of rounds){
  const margin=round.score.capi-round.score.ganso || round.oranges.capi-round.oranges.ganso
  assert.equal(round.winner,margin>0?'capi':margin<0?'ganso':'empate','Ganador de ronda '+round.round)
}
console.log('Conciliación verificada en '+filename)
console.table({unidades:units})
console.log('Rondas '+rounds.length+' · Rachas '+streaks.size+' · Aportantes '+supporters.size+' · Duplicados '+data.duplicates)
