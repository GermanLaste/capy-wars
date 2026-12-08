import { createCanvas, Path2D } from '@napi-rs/canvas'
import { mkdir, writeFile } from 'node:fs/promises'
import { drawPortraits } from './portraits.mjs'

const out = new URL('../assets/generated/', import.meta.url)
await mkdir(out, { recursive: true })
const canvas = createCanvas(360, 640)
let ctx = canvas.getContext('2d')
let seed = 9727
function rand(max) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return Math.floor((seed / 4294967296) * max)
}
function rect(x, y, w, h, color) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), w, h)
}
function poly(points, color) {
  const ys = points.map(p => p[1])
  for (let y = Math.ceil(Math.min(...ys)); y < Math.max(...ys); y++) {
    const cross = []
    for (let i = 0; i < points.length; i++) {
      const [x1,y1] = points[i], [x2,y2] = points[(i+1)%points.length]
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) cross.push(x1 + (y-y1)*(x2-x1)/(y2-y1))
    }
    cross.sort((a,b) => a-b)
    for (let i = 0; i+1 < cross.length; i+=2)
      rect(Math.ceil(cross[i]),y,Math.ceil(cross[i+1])-Math.ceil(cross[i]),1,color)
  }
}
function oval(x,y,rx,ry,color) {
  for(let dy=-ry;dy<=ry;dy++) {
    const dx=Math.round(rx*Math.sqrt(Math.max(0,1-dy*dy/(ry*ry))))
    rect(x-dx,y+dy,2*dx+1,1,color)
  }
}
function group(x,y,fn) { ctx.save(); ctx.translate(x,y); fn(); ctx.restore() }
function island(x,y,rx,ry) {
  const ring=Array.from({length:36},(_,i)=>{
    const a=i*2*Math.PI/36, v=0.94+rand(11)/100
    return [Math.cos(a)*rx*v,Math.sin(a)*ry*v]
  })
  const draw=(dy,scale,color)=>poly(ring.map(([u,v])=>[Math.round((x+u*scale)/2)*2,Math.round((y+dy+v*scale)/2)*2]),color)
  draw(9,1.12,'#71c7a2'); draw(6,1.06,'#b5e1b6'); draw(8,1,'#388e7a')
  draw(4,1,'#bf985f'); draw(0,1,'#f1cd88'); draw(-3,.96,'#ffe5a3')
  draw(-5,.89,'#97b657'); draw(-7,.86,'#bdd56e')
  for(let i=0;i<rx*1.5;i++){
    const u=rand(rx*2)-rx, v=rand(ry*2)-ry
    if(u*u/(rx*rx)+v*v/(ry*ry)>.62)continue
    rect(x+u,y+v-7,1+rand(4),1,rand(3)?'#a6c663':'#e3e38a')
  }
}
function rock(x,y) {
  group(x,y,()=>{poly([[-7,0],[-4,-5],[2,-6],[7,-2],[8,2],[3,4],[-5,3]],'#57867b')
    poly([[-6,0],[-3,-4],[2,-5],[5,-2],[2,0]],'#a5b4a0')
    rect(-3,-3,4,1,'#cee0b8')})
}
function palm(x,y,scale=1) {
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
  oval(4,0,12,3,'#85a760')
  poly([[-3,1],[3,1],[4,-11],[10,-25],[6,-28],[0,-17]],'#816848')
  poly([[-2,-1],[0,-1],[3,-13],[7,-24],[5,-24],[-1,-14]],'#c59b62')
  for(const [dx,dy,side] of [[-24,-4,-1],[-16,-12,-1],[-22,8,-1],[16,-12,1],[23,0,1],[16,11,1]]){
    const bx=7,by=-26, peak=by-9+dy*.3
    poly([[bx,by],[bx+dx*.45,peak],[bx+dx*.8,peak+3],[bx+dx,by+dy+4],[bx+dx*.55,by+dy*.25],[bx+dx*.4,by+3],[bx,by+1]],side<0?'#35775d':'#428b60')
    poly([[bx,by-1],[bx+dx*.42,peak-2],[bx+dx*.75,peak],[bx+dx,by+dy+1],[bx+dx*.66,peak+3]],side<0?'#73aa5d':'#8abd66')
  }
  rect(3,-26,4,4,'#c78a42');rect(8,-24,3,3,'#e6ad52')
  ctx.restore()
}
function reeds(x,y) {
  for(let i=0;i<7;i++){
    const dx=rand(13)-6, h=4+rand(10)
    poly([[x+dx,y],[x+dx-2,y-h],[x+dx+2,y-2]],i%2?'#478660':'#6ba352')
  }
}
function orange(x,y) {
  oval(x,y,3,3,'#c97935');rect(x-2,y-2,4,3,'#ffb354');rect(x,y-4,3,1,'#56824d')
}
function dock(y1,y2) {
  rect(163,y1+3,38,y2-y1,'#418e83')
  rect(168,y1,4,y2-y1,'#795e4c');rect(192,y1,4,y2-y1,'#795e4c')
  for(let y=y1;y<y2;y+=6) {
    const x=164+rand(3)
    rect(x,y,34,5,'#9e714c');rect(x,y,34,3,'#d8a969');rect(x+2,y,29,1,'#ebca83');rect(x+8+rand(12),y+2,5,1,'#b58858')
  }
  for(let y=y1+3;y<y2;y+=25)for(const x of [163,198]){
    rect(x,y-4,3,10,'#765e47');rect(x-1,y-5,5,3,'#e1b67c')
  }
}
function hut(x,y,team) {
  group(x,y,()=>{
    oval(2,2,25,6,'#83a45c');rect(-16,-17,32,18,'#ba915f');rect(-14,-17,28,17,'#f3ce8b')
    rect(-5,-11,9,12,'#705843');rect(7,-13,6,5,'#7a987d')
    const roof=team==='ganso'?'#5a8f99':'#c56f4d'
    poly([[-22,-15],[-18,-23],[-9,-32],[10,-32],[22,-17],[20,-14]],'#795f4c')
    poly([[-21,-18],[-10,-32],[9,-32],[21,-18]],roof)
    for(let i=-13;i<=12;i+=6)rect(i,-23+(i%3),5,1,'#e1b379')
    rect(-18,-18,37,2,'#f4d395');rect(15,-41,2,20,'#725c48')
    poly([[17,-41],[29,-40],[24,-36],[17,-36]],team==='ganso'?'#89ced8':'#ec864c')
  })
}

rect(0,0,360,640,'#39aaa8')
for(let y=0;y<640;y+=3) for(let x=0;x<360;x+=5){
  const v=Math.sin(x*.025+y*.027+1.6*Math.sin(y*.031))+Math.sin(y*.049-x*.012)
  if(v>.8)rect(x,y,5,3,v>1.45?'#64c5b5':'#4fbcb0')
  else if(v<-.8)rect(x,y,5,3,v<-1.45?'#339aa0':'#3da3a4')
}
for(let i=0;i<1800;i++){
  const x=rand(360),y=rand(640),w=2+rand(11)
  rect(x,y,w,1,rand(4)?'#70c8bd':'#9bd6c4')
}
island(-28,45,103,52);island(342,75,80,35);island(-14,300,58,37)
island(378,391,65,45);island(18,599,90,52);island(331,564,56,33)
island(178,169,129,53);island(182,328,99,43);island(176,482,130,56)
dock(202,299);dock(353,447)
for(const [x,y,s] of [[17,43,1.3],[60,63,.85],[302,80,1.15],[336,75,1.4],[81,154,.86],[104,145,1.05],[258,163,.8],[273,179,.63],[7,301,1.05],[231,312,.66],[102,471,.92],[83,489,1.1],[250,464,1.05],[350,386,1.2],[323,561,.9],[35,591,1.2],[8,595,1.4]])palm(x,y,s)
hut(134,164,'ganso');hut(211,491,'capi')
function pennants(x,y,colors) {
  rect(x,y,2,17,'#856545');rect(x+30,y,2,17,'#856545')
  for(let i=0;i<=30;i++)rect(x+i,y+2+Math.round(3*Math.sin(i*Math.PI/30)),1,1,'#5c5941')
  for(let i=0;i<4;i++){
    const px=x+3+i*7, py=y+3+Math.round(3*Math.sin((px-x)*Math.PI/30))
    poly([[px,py],[px+6,py],[px+3,py+6]],colors[i%2])
  }
}
pennants(205,153,['#479aaf','#fff4b9'])
pennants(125,474,['#ee8858','#ffe3a5'])
for(const [x,y] of [[92,161],[104,174],[237,178],[117,478],[233,488],[261,478],[120,324],[244,337]]){
  for(let i=0;i<4;i++){
    const xx=x+i*2, yy=y+((i*5)%4)
    rect(xx,yy,1,3,'#5d9255');rect(xx-1,yy-1,3,2,i%2?'#ffb65e':'#fff1a9')
  }
}
for (const [x,y] of [[144,191],[231,180],[267,470],[125,505],[114,332],[257,332],[45,298],[338,403]])rock(x,y)
for (const [x,y] of [[222,191],[99,180],[112,469],[245,499],[135,315],[240,344],[338,421],[21,310],[37,601]])reeds(x,y)
for (const [x,y] of [[120,487],[128,489],[216,343],[209,339],[143,326],[273,487]])orange(x,y)
for (const [x,y] of [[56,253],[303,271],[41,405],[275,410],[24,550],[304,204],[55,352],[290,524],[30,166]]){
  for(let i=0;i<4;i++){const dx=rand(19),dy=rand(8);oval(x+dx,y+dy,4,2,'#458e79');rect(x+dx-2,y+dy-1,5,1,'#91bb7a')}
}
// A cut orange forms the stone terraces around the fighting pool.
group(182,326,()=>{
  oval(0,8,80,34,'#826851')
  oval(0,5,80,34,'#bd7554')
  oval(0,1,80,34,'#ffad52')
  oval(0,0,76,31,'#ffe6a3')
  for(let i=0;i<12;i++){
    const start=i*Math.PI/6+.025, end=(i+1)*Math.PI/6-.025
    const arc=[]
    for(let k=0;k<=5;k++){
      const a=start+(end-start)*k/5
      arc.push([73*Math.cos(a),29*Math.sin(a)])
    }
    poly([[0,0],...arc],i%2?'#f5ae5f':'#f7be72')
  }
  oval(0,0,50,20,'#da8653')
  oval(0,-1,48,18,'#6aa89b')
  oval(0,0,46,16,'#94c3a9')
  for(let i=0;i<20;i++) {
    const a=i*Math.PI/10
    rect(77*Math.cos(a),4+31*Math.sin(a),2,1,'#df8c48')
  }
  // Citrus blossom set into the floor of the thermal pool.
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    poly([[0,-1],[10*Math.cos(a-.42),4*Math.sin(a-.42)-1],
      [14*Math.cos(a),6*Math.sin(a)-1],[10*Math.cos(a+.42),4*Math.sin(a+.42)-1]],'#b6d5af')
  }
  for(const [x,y] of [[-31,-2],[15,-7],[8,8]])rect(x,y,9,1,'#c7dcc0')
  poly([[-67,-13],[-81,-22],[-75,-24],[-58,-17]],'#4d9475')
  poly([[-65,-14],[-72,-26],[-66,-24],[-60,-17]],'#70a374')
  rect(51,-21,3,15,'#715c49')
  rect(65,-24,3,15,'#715c49')
  poly([[45,-22],[71,-29],[78,-27],[50,-19]],'#345964')
  poly([[44,-24],[70,-31],[78,-29],[49,-21]],'#91d1cf')
})
// The ring marks the scored territory and stays behind every unit.
ctx.strokeStyle='#f6e6a5';ctx.lineWidth=1.4;ctx.setLineDash([4,4])
ctx.beginPath();ctx.ellipse(182,326,56,27,0,0,2*Math.PI);ctx.stroke();ctx.setLineDash([])
poly([[180,324],[182,321],[185,324],[182,327]],'#fff1b9')
async function png(source,name,w,h) {
  const dest=createCanvas(w,h), draw=dest.getContext('2d')
  draw.imageSmoothingEnabled=false;draw.drawImage(source,0,0,w,h)
  await writeFile(new URL(name,out),dest.toBuffer('image/png'))
}
await png(canvas,'pond.png',1080,1920)

function shape(path, fill, outline, width=1.5) {
  const curve=new Path2D(path)
  if(fill){ctx.fillStyle=fill;ctx.fill(curve)}
  if(outline){ctx.lineWidth=width;ctx.strokeStyle=outline;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke(curve)}
}
function capy() {
  const ink='#503c36'
  oval(30,48,18,3,'#00000033')
  shape('M10 34 Q8 21 22 20 Q28 19 32 23 Q38 31 37 41 L34 48 Q31 51 28 47 L27 43 L20 43 Q19 51 14 49 L13 45 Q9 41 10 34Z','#b87847',ink)
  shape('M11 30 Q13 23 22 23 Q28 23 31 27 Q18 25 12 33Z','#ebaf70')
  shape('M25 22 Q23 11 33 10 Q36 9 39 13 Q46 11 50 18 Q53 21 57 23 Q61 28 57 34 Q54 38 46 37 Q40 41 32 37 Q26 34 25 28Z','#d79a60',ink)
  shape('M28 20 Q23 12 28 8 Q31 5 34 10 L34 14Z','#af7049',ink)
  shape('M46 26 Q51 20 57 24 Q62 28 57 33 Q53 37 46 35 Q41 33 42 30Z','#f0bc81')
  shape('M39 20 Q42 18 46 20',null,ink,1.4)
  oval(43,23,2,2,ink);rect(43,22,1,1,'#fff9df')
  shape('M54 25 Q57 22 59 26 Q58 29 55 28Z',ink)
  shape('M54 32 Q51 34 49 32',null,ink,1)
  shape('M25 31 Q29 37 38 37 L34 41 Q27 40 23 35Z','#ff8d41',ink,1)
  oval(36,38,2,2,'#ffd477')
}
function goose() {
  const ink='#39545a'
  oval(29,49,18,3,'#00000030')
  shape('M21 40 L21 47 L16 49 L24 50 L26 42 M34 40 L34 47 L29 49 L37 49 L39 41','#f4a24a','#985e38',1.2)
  shape('M6 29 Q10 32 15 32 Q21 25 31 29 Q34 27 32 22 Q28 11 36 9 Q46 6 50 15 Q52 20 46 24 L43 26 Q47 37 38 43 Q28 49 17 43 Q9 40 6 29Z','#fff2cc',ink)
  shape('M9 33 Q18 39 23 33 Q30 29 35 34 Q33 40 25 41 Q16 42 9 33Z','#cedac9',ink,1)
  shape('M33 26 Q39 28 45 23 L46 27 Q41 32 34 30Z','#46aaa9',ink,.8)
  shape('M46 18 Q53 16 59 20 Q58 24 48 24 L45 22Z','#ffac43','#94562f',1.3)
  shape('M47 21 Q53 22 58 20',null,'#c57b37',.8)
  oval(43,17,2,2,ink);rect(43,16,1,1,'#fff')
  shape('M39 13 Q43 14 45 13',null,ink,1.2)
}
function crocodile() {
  const sprite=createCanvas(64,64)
  ctx=sprite.getContext('2d')
  oval(31,56,24,4,'#00000038')
  poly([[7,34],[2,28],[10,29],[17,25],[27,25],[34,29],[34,38],[27,43],[16,41]],'#274f42')
  poly([[7,32],[4,29],[12,30],[18,27],[27,27],[32,30],[32,37],[26,40],[17,39]],'#5b9b58')
  poly([[15,31],[20,24],[31,20],[43,20],[51,25],[53,34],[47,42],[34,45],[22,41]],'#294d3f')
  poly([[17,31],[22,26],[32,22],[43,22],[49,27],[51,34],[45,39],[34,42],[23,39]],'#71a95c')
  poly([[22,36],[31,34],[42,35],[49,32],[55,33],[58,37],[53,40],[43,41],[34,40],[25,40]],'#315344')
  poly([[24,36],[33,35],[44,36],[52,34],[56,36],[52,38],[43,39],[34,38],[26,39]],'#bb8552')
  for(const x of [25,31,38,45,51]) poly([[x,35],[x+2,35],[x+1,38]],'#fff0c1')
  for(const x of [21,40]) {
    poly([[x,37],[x+6,38],[x+8,45],[x+3,49],[x-3,46]],'#315344')
    poly([[x,39],[x+4,40],[x+5,45],[x+2,46],[x-1,44]],'#71a95c')
    for(let i=0;i<3;i++)rect(x-2+i*3,46,2,2,'#e6d58f')
  }
  for(const x of [25,31,37,43]) poly([[x,23],[x+3,17],[x+6,24]],'#315344')
  oval(39,26,4,4,'#f3d16f');oval(40,26,1,2,'#263d35')
  rect(47,29,2,1,'#e4f0bf')
  return sprite
}
await png(crocodile(),'croc.png',512,512)
for(const team of ['capi','ganso'])for(const role of ['guardian','runner','skirmisher']){
  const sprite=createCanvas(256,256);ctx=sprite.getContext('2d')
  ctx.scale(4,4)
  if(team==='capi')capy();else goose()
  if(role==='guardian'){
    if(team==='capi'){oval(35,8,5,5,'#e88a39');rect(32,5,4,2,'#ffd27a');rect(35,2,4,2,'#5c8e53')}
    else {rect(32,10,15,3,'#718e9e');rect(35,7,9,4,'#93afba');rect(37,7,4,1,'#dce7d8')}
  } else if(role==='runner') {
    rect(13,27,13,8,'#94704b');rect(14,27,11,2,'#e3b875');orange(19,25)
  } else {
    poly([[32,26],[42,25],[41,29],[35,30],[30,34],[31,30]],team==='capi'?'#c45339':'#46849c')
  }
  await png(sprite,team+'-'+role+'.png',256,256)
}
// The transparent layer preserves the role-specific art and uses the same anchor.
for (const team of ['capi','ganso']) {
  for (const tier of ['warrior','legendary']) {
    const sprite = createCanvas(64,64)
    ctx = sprite.getContext('2d')
    const gooseShape = team === 'ganso'
    const x = gooseShape ? 39 : 35, y = gooseShape ? 9 : 10
    const shoulder = gooseShape ? 31 : 26, back = gooseShape ? 32 : 24
    if (tier === 'warrior') {
      poly([[shoulder,back-4],[shoulder+7,back],[shoulder+5,back+10],[shoulder,back+14],[shoulder-8,back+8],[shoulder-8,back]],'#194a57')
      poly([[shoulder,back-2],[shoulder+5,back+1],[shoulder+3,back+8],[shoulder,back+11],[shoulder-5,back+7],[shoulder-5,back+1]],'#56cdca')
      rect(shoulder-4,back+1,7,2,'#cffff0')
      poly([[x-9,y+5],[x-7,y-2],[x-2,y-5],[x+4,y-5],[x+9,y+2],[x+10,y+6],[x-7,y+7]],'#225464')
      rect(x-6,y+2,15,3,'#7de4dc'); rect(x-3,y-3,6,3,'#b8f7de')
    } else {
      poly([[shoulder+4,back-3],[shoulder+4,back+4],[shoulder-4,back+16],[shoulder-8,back+12],[shoulder-17,back+15],[shoulder-12,back+1]],'#672d65')
      poly([[shoulder+2,back-1],[shoulder-7,back+11],[shoulder-14,back+12],[shoulder-10,back+3]],'#bd69ad')
      rect(shoulder-5,back,9,3,'#ffc953')
      poly([[x-11,y-6],[x-5,y-2],[x,y-10],[x+4,y-2],[x+10,y-7],[x+8,y+6],[x-9,y+6]],'#8b4b29')
      poly([[x-9,y-4],[x-5,y],[x,y-7],[x+4,y],[x+8,y-4],[x+6,y+3],[x-7,y+3]],'#ffe273')
      rect(x-8,y+3,16,2,'#fff0a1'); rect(x-1,y,3,3,'#e57392')
    }
    await png(sprite,team+'-'+tier+'.png',256,256)
  }
}
// The three orders share the orange rind, track and water palette of the arena.
for (const order of ['guardia','atajo','impulso']) {
  const badge=createCanvas(24,24)
  ctx=badge.getContext('2d')
  if (order==='guardia') {
    poly([[2,5],[12,2],[22,5],[21,13],[18,18],[12,23],[6,18],[3,13]],'#29473c')
    poly([[5,7],[12,5],[19,7],[18,13],[12,19],[6,13]],'#ffb14f')
    poly([[7,8],[11,8],[11,16]],'#fff0af')
    poly([[13,8],[17,8],[13,16]],'#f27d36')
  } else if (order==='atajo') {
    for (const [x,y] of [[7,16],[16,8]]) {
      oval(x,y,5,4,'#553e31'); oval(x,y-1,4,2,'#f3bd70')
      for(const offset of [-3,0,3]) oval(x+offset,y-5,1,2,'#553e31')
    }
  } else {
    poly([[2,18],[7,14],[4,8],[11,12],[16,4],[16,11],[23,7],[20,16],[12,20]],'#285d63')
    poly([[5,17],[11,15],[14,9],[14,15],[20,11],[17,16],[11,18]],'#83e1dd')
    rect(18,3,2,3,'#5cbdc8')
  }
  await png(badge,'orden-'+order+'.png',96,96)
}
// Three silhouettes for the rotating island encounter, rendered on the same pixel grid as the troops.
for(const kind of ['shark','jelly','whale']){
  const sprite=createCanvas(72,56)
  ctx=sprite.getContext('2d')
  if(kind==='jelly'){
    for(const [x,length] of [[17,14],[24,20],[32,15],[40,21],[48,16],[55,12]]){
      for(let j=0;j<length;j++){
        const u=x+Math.round(Math.sin(j*.31+x)*3)
        rect(u,28+j,4,2,'#653579');rect(u+1,28+j,1,1,'#f1a5df')
      }
    }
    oval(36,25,24,17,'#693982');oval(36,24,22,15,'#b06ccd')
    oval(36,22,17,11,'#dd9dea');oval(30,17,5,3,'#ffdbf8')
    for(let n=0;n<5;n++)oval(16+n*10,30,5,4,'#ecb3ee')
    rect(40,23,3,3,'#442951');rect(49,22,3,3,'#442951')
  }else if(kind==='shark'){
    poly([[18,29],[3,15],[6,28],[2,38],[21,34]],'#355775')
    poly([[28,24],[35,7],[41,23]],'#385b73')
    poly([[12,28],[27,20],[48,20],[68,27],[60,35],[44,38],[27,36],[15,32]],'#426e86')
    poly([[18,28],[31,22],[49,22],[67,27],[52,30],[41,35],[24,33]],'#77a9b6')
    poly([[28,31],[48,29],[65,28],[57,34],[42,37]],'#d4e2d7')
    poly([[33,31],[47,31],[36,43]],'#446981')
    poly([[49,30],[64,28],[57,33]],'#522d41')
    for(let k=0;k<4;k++)rect(52+k*2,30-(k>>1),1,2,'#fff3d2')
    rect(53,24,4,3,'#223746');rect(54,24,1,1,'#fff1bc')
  }else{
    poly([[18,32],[2,19],[3,29],[11,35],[2,39],[14,39],[23,34]],'#335a77')
    oval(40,32,25,13,'#355976');oval(41,30,24,12,'#618cb1')
    oval(49,34,14,7,'#afcdd2');rect(46,38,13,1,'#77989e')
    poly([[30,34],[41,36],[30,45],[25,44]],'#3f6987')
    rect(54,26,3,3,'#283748');rect(54,26,1,1,'#fff0bb')
    for(const [x,y,width] of [[38,13,3],[36,10,3],[33,8,4],[30,9,2],[41,9,3],[44,6,4],[49,8,2]])rect(x,y,width,4,'#94e6ea')
  }
  await png(sprite,kind+'.png',144,112)
}
await drawPortraits(out)
console.log('Arena, personajes, evoluciones y retratos generados.')
