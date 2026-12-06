import { cpus, totalmem } from 'node:os'
import { existsSync } from 'node:fs'
console.log('Node', process.version, '/', process.platform, '/', cpus()[0]?.model, '/', Math.round(totalmem()/2**30), 'GiB RAM')
for(const path of ['package-lock.json','node_modules/phaser/dist/phaser.min.js','config/game.json']){
  console.log(existsSync(path) ? 'OK' : 'FALTA', path)
  if(!existsSync(path)) process.exitCode=1
}
