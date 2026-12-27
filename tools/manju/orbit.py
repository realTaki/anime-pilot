"""Assemble 72 real 5-degree WebGL render pairs into a silent 6-second check."""
import argparse,subprocess as sp
from pathlib import Path
from PIL import Image,ImageDraw
p=argparse.ArgumentParser();p.add_argument('renders',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
out=a.out; out.parent.mkdir(parents=True,exist_ok=True);size=384;h=size+32
proc=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{size*2}x{h}','-r','12','-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(out)],stdin=sp.PIPE)
for d in range(0,360,5):
 im=Image.new('RGB',(size*2,h),'#f3eee9')
 for j,k in enumerate(['bare','hair']):
  with Image.open(a.renders/f'{k}-{d:03}.png') as f:im.paste(f.convert('RGB').resize((size,size),Image.Resampling.LANCZOS),(size*j,32))
  ImageDraw.Draw(im).text((size*j+10,10),f'{k.upper()}  /  {d:03} deg',fill='#333041')
 proc.stdin.write(im.tobytes())
proc.stdin.close();assert proc.wait()==0
