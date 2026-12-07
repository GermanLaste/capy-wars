import { createHmac, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import lockfile from 'proper-lockfile'
import { z } from 'zod'
import { awardXP } from '../contracts/progress'

const schema = z.object({
  version: z.literal(1),
  salt: z.string().regex(/^[0-9a-f]{64}$/),
  xp: z.record(z.number().int().nonnegative()),
  lastRound: z.record(z.number().int().positive())
})
type Data = z.infer<typeof schema>

// The lock spans read, award and atomic replacement, including across local servers.
export class Profiles {
  private file: string
  private data: Data
  warning = ''

  constructor(private directory: string) {
    mkdirSync(directory,{recursive:true})
    this.file = join(directory,'profiles.json')
    const unlock = lockfile.lockSync(directory)
    try {
      this.data = this.read()
      if (!existsSync(this.file)) this.replace(this.file,this.data)
    } finally { unlock() }
  }
  private read(): Data {
    for (const path of [this.file,this.file+'.bak']) {
      if (!existsSync(path)) continue
      let data: Data
      try { data = schema.parse(JSON.parse(readFileSync(path,'utf8'))) }
      catch { continue }
      if (path !== this.file) {
        this.replace(this.file,data)
        this.warning = 'Se recuperó la última copia válida del progreso.'
      }
      return data
    }
    if (existsSync(this.file) || existsSync(this.file+'.bak')) throw Error('No hay una copia válida de los perfiles.')
    return { version:1,salt:randomBytes(32).toString('hex'),xp:{},lastRound:{} }
  }
  private replace(path: string, data: Data) {
    const temp = path+'.tmp'
    writeFileSync(temp,JSON.stringify(data),{encoding:'utf8',flush:true})
    renameSync(temp,path)
  }
  private key(identity: string) {
    return createHmac('sha256',this.data.salt).update(identity).digest('hex')
  }
  xp(identity: string) { return this.data.xp[this.key(identity)] ?? 0 }

  settle(session: string, round: number, identities: string[]) {
    if (!identities.length) return
    const unlock = lockfile.lockSync(this.directory)
    try {
      this.data = this.read()
      if ((this.data.lastRound[session] ?? 0) >= round) return
      const next: Data = { ...this.data, xp:{...this.data.xp}, lastRound:{...this.data.lastRound,[session]:round} }
      for (const identity of new Set(identities)) next.xp[this.key(identity)] = this.xp(identity)+awardXP
      this.replace(this.file+'.bak',this.data)
      this.replace(this.file,next)
      this.data = next
    } finally { unlock() }
  }
}
