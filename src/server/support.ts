import { createHash } from 'node:crypto'
import { appendFileSync, closeSync, copyFileSync, fsyncSync, mkdirSync, openSync, truncateSync, readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import lockfile from 'proper-lockfile'
import { catalog } from '../contracts/support'
import type { Design, GiftInput, Side, SupportCue, SupportView } from '../contracts/support'
import { localIdentity } from '../contracts/progress'

type Context={run:string,round:number,side:Side,paused:boolean,effects:boolean,afterPlay:boolean,closing:boolean,paired:boolean}
type Row={identity:string,alias:string,side:Side,run:string,round:number,design:Design,first:number,received:number,
  partial:number,count:number,closed:boolean,status:'partial'|'waiting'|'shown'|'grouped'|'expired'|'muted'|'neutral',shownAt?:number}
type Journal={version:1,source:'simulator',session:string,seed:number,events:Record<string,number>,streaks:Record<string,Row>,
  commandOffset?:number,duplicates:number,rejected:number,lastMain:number,history:object[],rounds:Record<string,object>}
const empty=(session:string,seed:number):Journal=>({version:1,source:'simulator',session,seed,events:{},streaks:{},duplicates:0,rejected:0,lastMain:0,history:[],rounds:{}})
export const identity=(alias:string,participant?:string)=>participant?'participant:'+participant:localIdentity(alias)
const digest=(id:string)=>createHash('sha256').update(id).digest('hex').slice(0,32)
const duration:Record<Design,number>={storm:2000,wave:3000,flag:4000,parade:5000}

export class Support {
  private data:Journal
  private file:string
  private commands:number
  private cue:SupportCue|null=null
  private cueRound=''
  private retryAt=0
  warning=''
  private release:()=>void
  private waiting=false
  private view:SupportView={totals:{capi:0,ganso:0,neutral:0},revision:0,donors:[],cue:null,partial:0}
  private partialUntil=0
  constructor(root:string,session:string,seed:number,private now=Date.now){
    mkdirSync(root,{recursive:true})
    this.file=join(root,digest(session)+'.json')
    this.release=lockfile.lockSync(this.file,{realpath:false})
    try {
      this.data=this.restore(session,seed)
      const log=this.file+'.commands.jsonl'
      this.recoverCommands(log)
      this.commands=openSync(log,'a')
      this.refresh()
    } catch(error){this.release();throw error}
  }
  close(){
    try{fsyncSync(this.commands)}finally{closeSync(this.commands);this.release()}
  }
  private recoverCommands(path:string){
    if(!existsSync(path)){this.data.commandOffset=0;return}
    const bytes=readFileSync(path), end=bytes.lastIndexOf(10)+1
    const saved=this.data.commandOffset??0
    if(saved>end)throw Error('El historial de comandos está incompleto.')
    for(const line of bytes.subarray(saved,end).toString('utf8').split('\n')){
      if(line)this.data.history.push(JSON.parse(line))
    }
    if(end<bytes.length)truncateSync(path,end)
    this.data.commandOffset=end
  }
  private restore(session:string,seed:number){
    for(const file of [this.file,this.file+'.bak']){
      if(!existsSync(file))continue
      try {
        const data:Journal=JSON.parse(readFileSync(file,'utf8'))
        if(data.version!==1 || data.session!==session || data.source!=='simulator' || !data.streaks || !data.events ||
          !Array.isArray(data.history) || !data.rounds || !Number.isFinite(data.lastMain))continue
        data.rejected??=0
        if(file!==this.file){copyFileSync(file,this.file+'.restore');renameSync(this.file+'.restore',this.file)}
        return data
      } catch(error){if(!(error instanceof SyntaxError))throw error}
    }
    if(existsSync(this.file)||existsSync(this.file+'.bak'))throw Error('No hay una copia válida de la sesión.')
    return empty(session,seed)
  }
  private commit(next:Journal){
    const tmp=this.file+'.tmp'
    try {
      fsyncSync(this.commands)
      writeFileSync(tmp,JSON.stringify(next),{flush:true})
      copyFileSync(tmp,this.file+'.bak.tmp')
      renameSync(this.file+'.bak.tmp',this.file+'.bak')
      renameSync(tmp,this.file)
      this.data=next
      this.warning=''
    } catch(error) {
      this.warning='No se pudo guardar el registro de la tribuna. Revisá el almacenamiento y reintentá.'
      throw error
    }
  }
  private refresh(){
    const rows=Object.values(this.data.streaks)
    const totals={capi:0,ganso:0,neutral:0}, donors=new Map<string,{alias:string,count:number}>()
    for(const r of rows.filter(r=>r.closed).sort((a,b)=>a.received-b.received)){
      totals[r.side]+=r.count
      const count=(donors.get(r.identity)?.count??0)+r.count
      donors.delete(r.identity);donors.set(r.identity,{alias:r.alias,count})
    }
    this.waiting=rows.some(r=>r.status==='waiting')
    const partial=rows.filter(r=>!r.closed && this.now()-r.received<8000).sort((a,b)=>b.received-a.received)[0]
    this.partialUntil=(partial?.received??0)+8000
    this.view={totals,donors:[...donors.values()].reverse(),revision:this.view.revision+1,cue:null,partial:partial?.partial??0}
  }
  export(){
    const diagnostics={partial:0,waiting:0,shown:0,grouped:0,expired:0,muted:0,neutral:0}
    for(const r of Object.values(this.data.streaks))diagnostics[r.status]++
    return {...structuredClone(this.data),summary:{unit:'regalos sintéticos',units:{...this.view.totals},
      supporters:this.view.donors.length,rounds:Object.keys(this.data.rounds).length,
      diagnostics:{...diagnostics,duplicates:this.data.duplicates,rejected:this.data.rejected}}}
  }
  reject(){this.commit({...this.data,rejected:this.data.rejected+1})}
  donors(){return this.view.donors}
  snapshot():SupportView{return {...this.view,session:this.data.session,partial:this.now()<this.partialUntil?this.view.partial:0,
    donors:this.view.donors.slice(0,3),cue:this.cue && this.now()<this.cue.end?this.cue:null}}
  record(entry:object){
    // One append per input. Checkpoint the offset together with gifts and results.
    const line=JSON.stringify(entry)+'\n'
    appendFileSync(this.commands,line)
    this.data.history.push(entry)
    this.data.commandOffset=(this.data.commandOffset??0)+Buffer.byteLength(line)
  }
  finish(key:string,result:object){if(this.data.rounds[key])return;const next=structuredClone(this.data);next.rounds[key]=result;this.commit(next)}
  gift(input:GiftInput,ctx:Context){
    const t=this.now(), id=digest(identity(input.alias,input.participant)), key=id+'/'+(input.streak??input.eventId)
    const giftId=input.giftId??'sim-rosa', known=Object.hasOwn(catalog,giftId)
    const design=input.design??(known?catalog[giftId]:'storm'),side=known?ctx.side:'neutral'
    const next=structuredClone(this.data)
    const seen=next.events[input.eventId]!==undefined
    if(!seen)next.history.push({type:'gift',run:ctx.run,round:ctx.round,source:'simulator',eventId:input.eventId,
      participantKey:id,streakId:input.streak??input.eventId,giftId,design,count:input.count,
      stage:input.stage??'final',occurredAt:input.occurredAt??t,receivedAt:t,side})
    if(!seen)next.events[input.eventId]=t
    let row=next.streaks[key]
    if(seen || row?.closed){next.duplicates++;this.commit(next);return 'Evento repetido. Total conservado.'}
    row??={identity:id,alias:input.alias,side,run:ctx.run,round:ctx.round,design,
      first:input.occurredAt??t,received:t,partial:0,count:0,closed:false,status:'partial'}
    next.streaks[key]=row
    row.received=t;row.partial=Math.max(row.partial,input.count)
    if(input.stage!=='partial'){
      row.closed=true;row.count=input.count
      row.status=ctx.paused||!ctx.effects?'muted':row.side==='neutral'?'neutral':'waiting'
      if(t-row.first>=8000 || row.first>t+1000 || t-(input.occurredAt??t)>=8000 || (input.occurredAt??t)>t+1000 || row.run!==ctx.run || row.round!==ctx.round)row.status='expired'
    }
    this.commit(next);this.refresh();this.advance(ctx)
    return row.closed?'Apoyo registrado · '+row.count+' · '+row.side:'Combo pendiente ×'+row.partial
  }
  advance(ctx:Context){
    const current=ctx.run+'/'+ctx.round
    if(ctx.paused || !ctx.effects || this.cueRound!==current)this.cue=null
    if(!this.waiting || this.now()<this.retryAt)return
    const t=this.now(), next=structuredClone(this.data)
    let changed=false, cue=this.cue
    for(const r of Object.values(next.streaks)){
      if(r.status!=='waiting')continue
      if(t-r.first>=8000 || r.round!==ctx.round || r.run!==ctx.run)r.status='expired'
      else if(ctx.paused || !ctx.effects)r.status='muted'
      else if((r.design==='flag' && !ctx.afterPlay) || (r.design==='parade' && !ctx.closing))continue
      else if(next.lastMain && t-next.lastMain<6000)r.status='grouped'
      else {
        r.status='shown';r.shownAt=t;next.lastMain=t
        cue={side:r.side,design:r.design,start:t,end:t+(ctx.paired?2000:duration[r.design])}
      }
      changed=true
    }
    if(changed){
      try{this.commit(next)}catch{this.retryAt=t+1000;return}
      this.waiting=Object.values(next.streaks).some(r=>r.status==='waiting')
      this.cue=cue
      this.cueRound=current
    }
  }
}
