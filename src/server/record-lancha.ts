import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import lockfile from 'proper-lockfile'
import { z } from 'zod'
import type { RaceRecord } from '../contracts/programa'

const course=z.object({course:z.literal(1),team:z.enum(['capi','ganso']),community:z.string().max(24),
  seconds:z.number().positive().max(30),trace:z.array(z.number().min(0).max(100)).min(1).max(140)})
export function raceStore(dir:string){
  mkdirSync(dir,{recursive:true})
  const file=join(dir,'lancha-v1.json')
  function read(){
    for(const path of [file,file+'.bak']){
      if(!existsSync(path))continue
      const text=readFileSync(path,'utf8')
      try{
        const saved=course.safeParse(JSON.parse(text))
        if(saved.success)return saved.data
      }catch(error){if(!(error instanceof SyntaxError))throw error}
    }
    return null
  }
  return {read,save:(value:RaceRecord)=>{
    const release=lockfile.lockSync(file,{realpath:false})
    try{
      const prior=read()
      if(prior&&prior.seconds<=value.seconds)return prior
      writeFileSync(file+'.bak.tmp',JSON.stringify(prior??value),{flush:true})
      renameSync(file+'.bak.tmp',file+'.bak')
      writeFileSync(file+'.tmp',JSON.stringify(value),{flush:true})
      renameSync(file+'.tmp',file)
      return value
    }finally{release()}
  }}
}
