import { createCanvas, Path2D } from '@napi-rs/canvas'
import { writeFile } from 'node:fs/promises'

export async function drawPortraits(directory) {
  for (const subject of ['capi', 'ganso', 'orange', 'locutor', 'locutor-habla']) {
    const canvas = createCanvas(192,192)
    const g = canvas.getContext('2d')
    g.scale(1.5,1.5)
    g.lineJoin = 'round'
    g.lineCap = 'round'
    const ink = '#28312d'
    function shape(path, fill, outline = ink, width = 3.2) {
      const p = new Path2D(path)
      if (fill) { g.fillStyle = fill; g.fill(p) }
      if (outline) { g.strokeStyle = outline; g.lineWidth = width; g.stroke(p) }
    }
    function oval(x,y,rx,ry,color) {
      g.fillStyle=color
      g.beginPath(); g.ellipse(x,y,rx,ry,0,0,Math.PI*2); g.fill()
    }
    function orange(x,y,size) {
      g.save(); g.translate(x,y); g.scale(size,size)
      shape('M-15 -5 C-13 -19 8 -21 16 -11 C27 3 17 19 2 20 C-12 22 -23 6 -15 -5Z','#fa802f')
      shape('M1 -14 Q0 -25 12 -26 Q14 -17 1 -14Z','#75bd5e')
      shape('M-12 -2 Q-11 -8 -6 -9',null,'#ffe880',3)
      oval(9,10,1,1,'#cb5929'); oval(12,7,1,1,'#cb5929')
      g.restore()
    }
    if (subject === 'capi' || subject.startsWith('locutor')) {
      shape('M8 122 Q5 97 24 79 Q21 60 31 43 Q25 23 36 22 Q46 21 50 36 Q61 31 73 35 Q74 22 84 24 Q95 27 89 42 Q100 48 105 62 Q122 66 123 79 Q124 96 103 101 Q98 112 91 122Z','#bd7947')
      shape('M20 110 Q34 91 49 89 Q61 83 72 74 Q74 63 89 62 Q99 61 105 66 Q121 69 120 82 Q118 94 102 97 Q92 110 83 115 Q54 122 31 118Z','#e6ac70',null)
      shape('M32 41 Q29 29 36 28 Q41 27 44 37Z','#dc9571',null)
      oval(83,32,3,4,'#dc9571')
      shape('M51 55 Q59 49 66 52',null,'#6c4432',2.6)
      shape('M53 62 Q60 67 68 60',null,ink,3.8)
      shape('M94 71 Q100 66 108 68 Q114 71 106 76 Q98 80 94 71Z','#573d31')
      shape('M107 78 Q106 86 97 86 Q92 86 91 83',null,'#6c4833',2.3)
      oval(59,72,6,3,'#e9916d')
      shape('M17 95 Q39 107 69 101 L59 116 Q34 119 14 108Z','#238e78')
      shape('M47 113 L54 122 L73 120 L63 108Z','#70cf9c')
      shape('M17 96 Q34 107 53 105',null,'#8ce4a5',2)
      if (subject.startsWith('locutor')) {
        shape('M31 61 C14 27 40 10 63 15 Q85 17 90 41',null,ink,8)
        shape('M31 61 C16 28 40 13 63 17 Q83 20 88 39',null,'#65cebf',4)
        shape('M24 49 Q30 43 38 48 L42 66 Q40 73 31 73 Q25 72 23 66Z','#26465a')
        shape('M31 69 Q42 87 69 87',null,ink,3)
        oval(72,86,7,4,'#244752')
        if(subject==='locutor-habla') oval(103,84,6,3.8,'#704333')
      } else orange(63,27,.78)
    } else if (subject === 'ganso') {
      shape('M23 123 Q27 101 43 89 Q49 79 42 66 Q33 51 40 37 Q50 18 76 20 Q100 21 106 40 Q112 52 102 66 Q91 75 87 81 Q87 94 103 103 L117 120 Q75 129 23 123Z','#fff2cc')
      shape('M43 65 Q52 72 69 73 Q81 73 89 70 Q76 82 81 92 Q83 100 94 106 Q74 108 61 98 Q52 90 52 79Z','#c3d6c5',null)
      shape('M37 42 Q34 21 50 12 Q69 1 86 12 Q102 21 103 39 L90 43 L86 52 L76 48 Q58 43 37 50Z','#549fae')
      shape('M42 33 Q43 16 60 13 L53 31Z','#94d6d2',null)
      shape('M35 43 Q65 33 103 38 L107 43 Q75 41 37 51Z','#315568')
      shape('M49 12 Q46 5 48 2 Q63 2 69 10Z','#f0a14b')
      shape('M76 49 L92 52',null,ink,3.5)
      oval(86,56,3,4,ink); oval(87,55,1,1,'#fff')
      shape('M97 58 Q106 54 114 58 L126 65 Q122 71 112 71 Q103 73 94 67Z','#ff9e3b')
      shape('M97 66 Q109 69 121 66',null,'#9c542e',2)
      oval(105,60,1.7,1.2,'#a65e36')
      shape('M42 88 Q58 100 84 91 L93 102 Q69 114 36 101Z','#4caaba')
      shape('M52 105 L45 121 L61 115 L70 106Z','#91d5d8')
    } else orange(64,67,2.48)
    await writeFile(new URL(subject+'-portrait.png',directory),canvas.toBuffer('image/png'))
  }
}
