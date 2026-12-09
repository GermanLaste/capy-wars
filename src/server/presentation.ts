import { createHmac } from 'node:crypto'
import type { Snapshot } from '../contracts/arena'

// Operate on a detached snapshot. Private operator exports retain their synthetic aliases.
export function publicSnapshot(s:Snapshot,secret:string):Snapshot{
  if(!s.studio?.aliasesHidden)return s
  const mask=(id:string)=>'anon:'+createHmac('sha256',secret).update(id).digest('hex').slice(0,12)
  const keys=new Map<string,string>()
  for(const u of s.units){
    if(u.npc)continue
    const key=mask(u.id)
    keys.set(u.id,key)
    u.id=key
    u.alias='Hincha'
  }
  for(const effect of Object.values(s.tactics.effects)){
    if(effect)effect.ids=effect.ids.map(id=>keys.get(id)??id)
  }
  if(s.croc.splash)s.croc.splash.alias='Hincha'
  s.evolutions=s.evolutions.map(item=>({...item,alias:'Hincha'}))
  // Log messages can contain the names of participants from a previous round.
  s.log=[]
  if(s.support)s.support={...s.support,donors:s.support.donors.map(r=>({...r,alias:'Hincha'})),
    thanks:s.support.thanks ? {...s.support.thanks,alias:'Hincha'} : undefined}
  s.studio={...s.studio,gifts:[],comment:null,
    flare:s.studio.flare ? {...s.studio.flare,alias:'Hincha'}:undefined}
  return s
}
