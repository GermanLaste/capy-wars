type Label = {x:number,y:number,width:number,height:number}

export function placeUnitLabel(anchor:Label, placed:readonly Label[], left:number, right:number):Label|undefined {
  const half=anchor.width/2
  if(left+half>right-half)return
  const x=Math.max(left+half,Math.min(right-half,anchor.x))
  for(const [row,shift] of [[0,0],[-1,0],[-2,0],[1,0],[-3,0],[2,0],[0,-28],[0,28],[-1,-28],[-1,28]]){
    const y=anchor.y+row*(anchor.height+3)
    const center=Math.max(left+half,Math.min(right-half,x+shift))
    const overlaps=placed.some(label=>Math.abs(center-label.x)<(anchor.width+label.width)/2+2
      && y>label.y-label.height-2 && y-anchor.height<label.y+2)
    if(!overlaps)return {...anchor,x:center,y}
  }
}
