import { loadImage } from '@napi-rs/canvas'
import { readFile } from 'node:fs/promises'
const manifest = JSON.parse(await readFile('assets/manifest.json','utf8'))
const ids = new Set()
for (const item of manifest) {
  if(ids.has(item.id)) throw Error('ID duplicado: ' + item.id)
  ids.add(item.id)
  const img = await loadImage('assets/generated/' + item.file)
  if(img.width !== item.w || img.height !== item.h) throw Error(item.file)
}
console.log(ids.size + ' recursos presentes con dimensiones válidas.')
