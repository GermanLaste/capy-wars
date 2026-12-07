import {describe,it,expect} from 'vitest'
import {Studio} from '../src/server/studio'
import {studioAction} from '../src/contracts/studio'

describe('Cabina del simulador',()=>{
  it('liquida una sola vez la racha y suma por identidad',()=>{
    const studio=new Studio()
    const gift={action:'gift' as const,alias:'Río',count:3,eventId:crypto.randomUUID()}
    studio.act(gift); studio.act(gift)
    studio.act({...gift,alias:'Sol',count:1,eventId:crypto.randomUUID()})
    studio.act({...gift,alias:'RÍO',count:2,eventId:crypto.randomUUID()})
    expect(studio.snapshot().gifts).toEqual([{alias:'RÍO',count:5},{alias:'Sol',count:1}])
    expect(studio.snapshot().storm).toBe(3)
    expect(studioAction.safeParse({...gift,count:-1}).success).toBe(false)
  })
  it('filtra antes del subtítulo y controla la cola de lectura',()=>{
    let now=100
    const studio=new Studio(()=>now)
    const read=(alias:string,text:string)=>studio.act({action:'read',alias,text})
    read('Sol','https://ejemplo.com')
    expect(studio.snapshot().comment).toBeNull()
    read('Sol','¡Vamos!');read('Sol','¡Vamos!');read('Río','¡Sí!')
    expect(studio.snapshot().queued).toBe(1)
    studio.act({action:'skip'})
    expect(studio.snapshot().comment?.alias).toBe('Río')
    studio.act({action:'mute'})
    expect(studio.snapshot().comment?.voice).toBe(false)
    read('Otro','Hola');studio.act({action:'clear'})
    expect(studio.snapshot().comment).toBeNull()
    studio.act({action:'unmute'});read('Sol','Buen juego');read('Otro','Hola')
    now+=20000
    expect(studio.snapshot().comment).toBeNull()
  })
})
