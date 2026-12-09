import {expect,it} from 'vitest'
import {placeUnitLabel} from '../src/overlay/unit-labels'

it('separa etiquetas de unidades apiladas y omite las que no caben',()=>{
  const placed:NonNullable<ReturnType<typeof placeUnitLabel>>[]=[]
  for(let i=0;i<50;i++){
    const label=placeUnitLabel({x:20,y:100,width:48,height:12},placed,10,200)
    if(label)placed.push(label)
  }
  expect(placed).toHaveLength(6)
  expect(placed.every(label=>label.x-label.width/2>=10)).toBe(true)
  const rows=placed.map(label=>label.y).sort((a,b)=>a-b)
  expect(rows.slice(1).every((y,i)=>y-rows[i]>=15)).toBe(true)
})

it('desplaza el nombre si coincide con un aviso',()=>{
  const notice={x:100,y:105,width:96,height:15}
  const caption=placeUnitLabel({x:100,y:100,width:40,height:11},[notice],10,200)
  expect(caption?.y).toBeLessThanOrEqual(88)
})
