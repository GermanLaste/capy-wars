"""Render original CAPY WARS music and KO cue (Python 3 and FFmpeg)."""
import math
import random
import subprocess
import sys
import wave
from array import array
from pathlib import Path
from tempfile import TemporaryDirectory

RATE = 24000
BEAT = 60 / 140
ROOT = Path(__file__).resolve().parents[1] / 'assets' / 'arcade'
ROOT.mkdir(exist_ok=True)
noise = random.Random(583)

def tone(track, start, length, midi, amplitude, decay, bend=0):
    freq = 440 * 2 ** ((midi-69)/12)
    for i in range(round(length*RATE)):
        t = i/RATE
        phase = 2*math.pi*freq*(t + bend*.035*(1-math.exp(-t/.035)))
        envelope = min(1,t/.007,(length-t)/.025)*math.exp(-decay*t)
        track[(round(start*RATE)+i)%len(track)] += amplitude*envelope*(math.sin(phase)+.22*math.sin(2*phase))

def render(name, track):
    pcm = array('h',(round(32767*max(-.99,min(.99,x))) for x in track))
    with TemporaryDirectory() as tmp:
        src=Path(tmp)/'mix.wav'
        with wave.open(str(src),'wb') as f:
            f.setparams((1,2,RATE,0,'NONE',''));f.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(src),'-c:a','libvorbis','-q:a','5',str(ROOT/(name+'.ogg'))],check=True)

drums = random.Random(140)
music = array('f',[0]) * round(64*BEAT*RATE)
roots = [45,41,48,43]
hook = [(0,76),(.75,79),(1.5,81),(2.5,76),(3.25,74)]
reply = [(.25,72),(1,76),(1.75,74),(2.5,72),(3.5,69)]
def percussion(start, length, level, decay):
    pos = round(start*RATE)
    prev = 0
    for i in range(round(length*RATE)):
        n=drums.uniform(-1,1)
        music[(pos+i)%len(music)] += level*(n-prev)*.5*math.exp(-i/(RATE*decay))
        prev=n
for bar in range(16):
    root=roots[bar%4]
    base=bar*4*BEAT
    for beat in range(4):
        if bar%8==7 and beat==3: continue
        when=base+beat*BEAT
        tone(music,when,.18,36,.32,18,3.8)
        if beat%2:
            percussion(when,.115,.14,.027)
            tone(music,when,.075,53,.085,27,1)
        percussion(when+.5*BEAT,.052,.075,.012)
        if bar%4==3:
            percussion(when+.76*BEAT,.029,.046,.009)
    for off,interval in [(.5,0),(1.25,0),(1.75,12),(2.5,0),(3.25,7)]:
        tone(music,base+off*BEAT,.17,root+interval,.19,10,.03)
    for off in [.75,2.75]:
        for interval in [12,19,24]:
            tone(music,base+off*BEAT,.14,root+interval,.047,14)
    for off,note in (hook if bar%2==0 else reply):
        if bar%8==7 and off>2: continue
        pitch=note+(12 if bar in (10,14) and off>=2.5 else 0)
        tone(music,base+off*BEAT,.24,pitch,.15,11,.022)
        tone(music,base+(off+.375)*BEAT,.16,pitch,.033,14)
    if bar%8==7:
        for i,note in enumerate([72,74,76,79]):
            tone(music,base+(3+i*.25)*BEAT,.095,note,.115,18)
for i in range(len(music)):
    music[i] *= .60
render('muelle',music)

# Adaptive invasion loop: original breakbeat, low toms and short synth stabs.
beat = 60 / 156
music = array('f',[0]) * round(48*beat*RATE)
for bar in range(12):
    base = bar*4*beat
    root = [38,38,41,36][bar%4]
    for off in [0,1.5,2.75]:
        tone(music,base+off*beat,.19,33,.27,16,3.4)
    for off in [1,3]:
        percussion(base+off*beat,.14,.18,.04)
        tone(music,base+off*beat,.09,48,.13,22,1.2)
    for step in range(8):
        percussion(base+step*.5*beat,.048,.075 if step%2 else .043,.015)
    for off, interval in [(0,0),(.75,0),(1.5,12),(2.25,7),(3.25,0)]:
        tone(music,base+off*beat,.21,root+interval,.17,9)
    phrase = [(0,62),(.75,65),(1.5,69),(2.5,67)] if bar%2==0 else [(.25,60),(1,64),(2,65),(3.25,62)]
    for off,note in phrase:
        tone(music,base+off*beat,.18,note,.12,13)
        tone(music,base+(off+.375)*beat,.14,note+12,.022,17)
    if bar%4==3:
        for off,note in [(2.75,46),(3.25,43),(3.5,41),(3.75,38)]:
            tone(music,base+off*beat,.13,note,.18,19,1.6)
for i in range(len(music)):
    music[i] *= .60
render('marea',music)

if '--music-only' in sys.argv:
    sys.exit(0)
# Keep the impact's original noise sequence independent of the score.
for _ in range(8*8*520):
    noise.random()
impact=array('f',[0])*round(.24*RATE)
tone(impact,0,.14,42,.42,23,3)
tone(impact,.038,.14,82,.22,22,.4)
for i in range(700):
    impact[i] += .17*noise.uniform(-1,1)*math.exp(-i/185)
render('impacto',impact)
