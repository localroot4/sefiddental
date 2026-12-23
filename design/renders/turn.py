# the hero tooth, 48 views of one full turn, framed on the niche opening
import os,sys
from niche import *
px,spp,a,b=map(int,sys.argv[1:5]); os.makedirs(R+'turn',exist_ok=True)
for i in range(a,b):
    f=f'turn/{i:03d}.png'
    if os.path.exists(R+f): continue
    niche(px=px,spp=spp,sill=.42); frame(0,0,px); tooth(rot=24+i*7.5); render(f)
