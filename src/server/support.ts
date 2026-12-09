import { createHash } from 'node:crypto'
import fs, { closeSync, copyFileSync, fsyncSync, mkdirSync, openSync, truncateSync, readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import lockfile from 'proper-lockfile'
import { catalog, designs, gifts, powerRules } from '../contracts/support'
import type { Design, GiftInput, Side, SupportCue, SupportView } from '../contracts/support'
import { localIdentity } from '../contracts/progress'

type Context={run:string,round:number,side:Side,paused:boolean,effects:boolean,afterPlay:boolean,closing:boolean,paired:boolean,powered?:boolean}
type Row={identity:string,alias:string,side:Side,run:string,round:number,design:Design,first:number,received:number,
  partial:number,count:number,closed:boolean,status:'partial'|'waiting'|'shown'|'grouped'|'expired'|'muted'|'neutral',shownAt?:number}
type Journal={version:1,source:'simulator',session:string,seed:number,events:Record<string,number>,streaks:Record<string,Row>,
  commandOffset?:number,duplicates:number,rejected:number,lastMain:number,history:object[],rounds:Record<string,object>}
type LedgerChange={
  event?: {type:'gift',eventId:string,receivedAt:number} & Record<string,unknown>,
  streaks?:Record<string,Row>, duplicate?:true, rejected?:true, lastMain?:number
}
const empty=(session:string,seed:number):Journal=>({version:1,source:'simulator',session,seed,events:{},streaks:{},duplicates:0,rejected:0,lastMain:0,history:[],rounds:{}})
export const identity=(alias:string,participant?:string)=>participant?'participant:'+participant:localIdentity(alias)
const digest=(id:string)=>createHash('sha256').update(id).digest('hex').slice(0,32)

export class Support {
  private data:Journal
  private file:string
  private log:string
  private commands:number
  private logBlocked=false
  private cue:SupportCue|null=null
  private cueRound=''
  private retryAt=0
  warning=''
  private release:()=>void
  private waiting=false
  private view:SupportView={totals:{capi:0,ganso:0,neutral:0},revision:0,donors:[],cue:null,partial:0}
  private thanks?:{alias:string,count:number,until:number}
  private partialUntil=0
  constructor(root:string,session:string,seed:number,private now=Date.now){
    mkdirSync(root,{recursive:true})
    this.file=join(root,digest(session)+'.json')
    this.log=this.file+'.commands.jsonl'
    this.release=lockfile.lockSync(this.file,{realpath:false})
    let fd:number|undefined
    try {
      this.data=this.restore(session,seed)
      this.recoverCommands(this.log)
      fd=openSync(this.log,'a')
      this.commands=fd
      if(!existsSync(this.file))this.checkpoint(this.data)
      this.refresh()
    } catch(error){if(fd!==undefined)closeSync(fd);this.release();throw error}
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
      if(!line)continue
      const entry=JSON.parse(line)
      if(entry.type==='support.change')this.apply(entry.change)
      else this.data.history.push(entry)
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
  private checkpoint(next:Journal){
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
  private apply(change:LedgerChange){
    if(change.event){
      this.data.events[change.event.eventId]=change.event.receivedAt
      this.data.history.push(change.event)
    }
    if(change.streaks)Object.assign(this.data.streaks,change.streaks)
    if(change.duplicate)this.data.duplicates++
    if(change.rejected)this.data.rejected++
    if(change.lastMain!==undefined)this.data.lastMain=change.lastMain
  }
  private append(entry:object,durable:boolean){
    if(this.logBlocked)throw Error(this.warning)
    const offset=this.data.commandOffset??0
    const line=JSON.stringify(entry)+'\n'
    try{
      fs.appendFileSync(this.commands,line)
      if(durable)fs.fsyncSync(this.commands)
    }catch(error){
      this.warning='No se pudo guardar el registro de la tribuna. Revisá el almacenamiento y reintentá.'
      // Windows append-only handles cannot truncate. Reopen the locked log by path.
      try{truncateSync(this.log,offset);fs.fsyncSync(this.commands)}
      catch{this.logBlocked=true;this.warning='Revisá el almacenamiento y reiniciá para recuperar el registro de la tribuna.'}
      throw error
    }
    this.data.commandOffset=offset+Buffer.byteLength(line)
  }
  private commit(change:LedgerChange){
    this.append({type:'support.change',change},true)
    this.apply(change)
    this.warning=''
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
    this.leaders=[...this.view.donors].sort((a,b)=>b.count-a.count).slice(0,3)
  }
  export(){
    const diagnostics={partial:0,waiting:0,shown:0,grouped:0,expired:0,muted:0,neutral:0}
    for(const r of Object.values(this.data.streaks))diagnostics[r.status]++
    return {...structuredClone(this.data),summary:{unit:'regalos sintéticos',units:{...this.view.totals},
      supporters:this.view.donors.length,rounds:Object.keys(this.data.rounds).length,
      diagnostics:{...diagnostics,duplicates:this.data.duplicates,rejected:this.data.rejected}}}
  }
  reject(){this.commit({rejected:true})}
  private leaders:SupportView['donors']=[]
  donors(){return this.view.donors}
  snapshot():SupportView{return {...this.view,available:designs,session:this.data.session,partial:this.now()<this.partialUntil?this.view.partial:0,
    donors:this.leaders,thanks:this.thanks && this.now()<this.thanks.until ?
      {alias:this.thanks.alias,count:this.thanks.count}:undefined,
    cue:this.cue && this.now()<this.cue.end?this.cue:null}}
  record(entry:object){
    this.append(entry,false)
    this.data.history.push(entry)
  }
  finish(key:string,result:object){
    if(this.logBlocked)throw Error(this.warning)
    if(!this.data.rounds[key])this.checkpoint({...this.data,rounds:{...this.data.rounds,[key]:result}})
  }
  gift(input:GiftInput,ctx:Context,applyPower?:(design:Design,team:Exclude<Side,'neutral'>,count:number)=>void){
    const t=this.now(), id=digest(identity(input.alias,input.participant)), key=id+'/'+(input.streak??input.eventId)
    const giftId=input.giftId??gifts[input.design??'storm'].id, known=Object.hasOwn(catalog,giftId)
    const design=known?catalog[giftId]:'storm'
    const side=known?ctx.side:'neutral'
    const seen=this.data.events[input.eventId]!==undefined
    const change:LedgerChange={}
    if(!seen)change.event={type:'gift',run:ctx.run,round:ctx.round,source:'simulator',eventId:input.eventId,
      participantKey:id,streakId:input.streak??input.eventId,giftId,design,count:input.count,
      stage:input.stage??'final',occurredAt:input.occurredAt??t,receivedAt:t,side}
    const existing=this.data.streaks[key]
    if(seen || existing?.closed){this.commit({...change,duplicate:true});return 'Evento repetido. Total conservado.'}
    const row:Row=existing?{...existing}:{identity:id,alias:input.alias,side,run:ctx.run,round:ctx.round,design,
      first:input.occurredAt??t,received:t,partial:0,count:0,closed:false,status:'partial'}
    row.received=t;row.partial=Math.max(row.partial,input.count)
    const current=row.run===ctx.run && row.round===ctx.round
    const age=t-(input.occurredAt??t)
    const fresh=current && age>=-1000 && age<8000 && row.first<=t+1000
    if(input.stage!=='partial'){
      row.closed=true;row.count=input.count
      row.status=ctx.paused||!ctx.effects?'muted':row.side==='neutral'?'neutral':'waiting'
      if(!fresh || (!ctx.powered && t-row.first>=8000))row.status='expired'
    }
    const team=row.side
    const grant=ctx.powered && applyPower && known && row.closed && team!=='neutral' && !ctx.paused && fresh
    if(grant && change.event)change.event.power={design:row.design,team,count:row.count,targetRound:ctx.round+(ctx.closing?1:0)}
    this.commit({...change,streaks:{[key]:row}})
    if(known && row.closed && row.count>=3 && fresh && !ctx.paused)
      this.thanks={alias:row.alias,count:row.count,until:t+5000}
    if(grant)applyPower(row.design,team,row.count)
    this.refresh();this.advance(ctx)
    if(ctx.powered && row.closed)return grant
      ? gifts[row.design].emoji+' ×'+row.count+' · '+team+(ctx.closing?' · reservado para la revancha':' · poder aplicado')+' · '+powerRules[row.design]+' por unidad'
      : 'Contabilizado sin poder · '+(ctx.paused?'partida en pausa':team==='neutral'?'sin equipo':'fuera de ventana')
    return row.closed?'Apoyo registrado · '+row.count+' · '+row.side:'Combo pendiente ×'+row.partial
  }
  advance(ctx:Context){
    const current=ctx.run+'/'+ctx.round
    if(ctx.paused || !ctx.effects || this.cueRound!==current)this.cue=null
    if(!this.waiting || this.now()<this.retryAt)return
    const t=this.now(), streaks:Record<string,Row>={}
    let lastMain=this.data.lastMain, cue=this.cue, stillWaiting=false
    for(const [key,row] of Object.entries(this.data.streaks)){
      if(row.status!=='waiting')continue
      const r={...row}
      if(t-(ctx.powered?r.received:r.first)>=8000 || r.round!==ctx.round || r.run!==ctx.run)r.status='expired'
      else if(ctx.paused || !ctx.effects)r.status='muted'
      else if(!ctx.powered && ((r.design==='flag' && !ctx.afterPlay) || (r.design==='parade' && !ctx.closing))){stillWaiting=true;continue}
      else if(lastMain && t-lastMain<6000)r.status='grouped'
      else {
        r.status='shown';r.shownAt=t;lastMain=t
        cue={side:r.side,design:r.design,start:t,end:t+(ctx.paired?2000:gifts[r.design].seconds*1000)}
      }
      streaks[key]=r
    }
    if(Object.keys(streaks).length){
      try{this.commit({streaks,lastMain})}catch{this.retryAt=t+1000;return}
      this.waiting=stillWaiting
      this.cue=cue
      this.cueRound=current
    }
  }
}
