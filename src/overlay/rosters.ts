import {teams,type Snapshot,type Unit} from '../contracts/arena'

export function rosterBatch(members:readonly Unit[],time:number){
  const count=12
  if(!members.length)return []
  const start=Math.floor(time/4)*count%members.length
  return [...members.slice(start),...members.slice(0,start)].slice(0,count)
}

let previous=''
export function renderRosters(s?:Snapshot){
  const root=document.getElementById('arena-rosters')!
  root.hidden=!s||s.units.length<=16
  if(root.hidden||!s)return
  const groups=teams.map(team=>rosterBatch(s.units.filter(u=>!u.npc&&u.team===team),s.time))
  const key=JSON.stringify(groups.map(group=>group.map(u=>[u.id,u.alias])))
  if(key===previous)return
  previous=key
  for(const [index,team] of teams.entries()){
    const list=document.getElementById('names-'+team)!
    list.replaceChildren(...groups[index].map(unit=>{
      const row=document.createElement('li')
      row.textContent=unit.alias
      row.title=unit.alias
      return row
    }))
  }
}
