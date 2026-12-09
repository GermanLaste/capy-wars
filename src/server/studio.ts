import { randomUUID } from 'node:crypto'
import type { z } from 'zod'
import type { GiftRow, StudioState, studioAction } from '../contracts/studio'
import { localIdentity } from '../contracts/progress'

type Action = z.infer<typeof studioAction>
type Comment = {alias:string,text:string,received:number}
export class Studio {
  readonly session = randomUUID()
  private comment: StudioState['comment'] = null
  private queue: Comment[] = []
  private nextId = 0
  private until = 0
  private aliasesHidden=false
  private effectsEnabled = true
  private musicEnabled = true
  private hitsEnabled = true
  private muted = false
  private totals = new Map<string,GiftRow>()
  private giftIds = new Set<string>()
  private stormAt = 0
  private flare?:StudioState['flare']

  constructor(private clock:()=>number = Date.now) {}

  private advance() {
    const now = this.clock()
    if (this.comment && now<this.until) return
    this.comment = null
    this.queue = this.queue.filter(c=>now-c.received<15000)
    const next = this.queue.shift()
    if (!next) return
    this.comment = {id:++this.nextId, alias:next.alias,text:next.text,voice:!this.muted,started:now}
    this.until = now+Math.max(3500,1200+next.text.length*105)
  }
  act(input: Action) {
    this.advance()
    if(input.action==='flare'){
      const now=this.clock()
      if(this.flare && now<this.flare.until)return 'La bengala anterior sigue al aire.'
      this.flare={alias:input.alias,team:input.team,until:now+4500}
      return 'Bengala al aire para '+input.alias+'.'
    }
    if(input.action==='music-on'||input.action==='music-off'){
      this.musicEnabled=input.action==='music-on'
      return this.musicEnabled?'Música activada.':'Música apagada.'
    }
    if(input.action==='hits-on'||input.action==='hits-off'){
      this.hitsEnabled=input.action==='hits-on'
      return this.hitsEnabled?'Impactos activados.':'Impactos apagados.'
    }
    if(input.action==='aliases-off'||input.action==='aliases-on'){
      this.aliasesHidden=input.action==='aliases-off'
      return this.aliasesHidden?'Alias ocultos en la arena.':'Alias visibles en la arena.'
    }
    if (input.action==='effects-on' || input.action==='effects-off') {
      this.effectsEnabled=input.action==='effects-on'
      return this.effectsEnabled ? 'Efectos activados.' : 'Efectos desactivados.'
    }
    if (input.action==='gift') {
      if (this.giftIds.has(input.eventId)) return 'Esta racha ya se contabilizó.'
      this.giftIds.add(input.eventId)
      const key=localIdentity(input.alias)
      const count=(this.totals.get(key)?.count ?? 0)+input.count
      this.totals.delete(key)
      this.totals.set(key,{alias:input.alias,count})
      this.stormAt=this.clock()
      return input.alias+' activó la tormenta.'
    }
    if (input.action==='read') {
      if (/^!|https?:|www\.|@|\d[\s().-]*(?:\d[\s().-]*){6}/iu.test(input.text)) return 'Omitido: comando, enlace o dato de contacto.'
      const key=localIdentity(input.alias)
      const repeated=(c:{alias:string,text:string})=>localIdentity(c.alias)===key && c.text===input.text
      if ((this.comment && repeated(this.comment)) || this.queue.some(repeated)) return 'Ese mensaje ya está al aire o en espera.'
      if (this.queue.length>=3 || this.queue.some(c=>localIdentity(c.alias)===key)) return 'Esperá un turno para leer otro mensaje.'
      this.queue.push({alias:input.alias,text:input.text,received:this.clock()})
      this.advance()
      return 'Comentario aprobado para el locutor.'
    }
    if (input.action==='clear') this.queue=[]
    if (input.action==='mute' || input.action==='unmute') {
      this.muted=input.action==='mute'
      if (this.comment && this.muted) this.comment.voice=false
    } else {
      this.comment=null
      this.advance()
    }
    return 'Locutor actualizado.'
  }
  gifts() { return [...this.totals.values()].reverse() }
  snapshot():StudioState {
    this.advance()
    return {flare:this.flare && this.clock()<this.flare.until?this.flare:undefined,musicEnabled:this.musicEnabled,hitsEnabled:this.hitsEnabled,aliasesHidden:this.aliasesHidden,effectsEnabled:this.effectsEnabled,session:this.session,comment:this.comment,muted:this.muted,queued:this.queue.length,
      gifts:this.gifts().slice(0,3),storm:this.giftIds.size,stormAt:this.stormAt}
  }
}
