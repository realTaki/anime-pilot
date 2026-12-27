"""Make a private comparison from locally provided silent source clips and our WebGL PNGs.
Does not fetch or distribute source pixels. The montage uses translation and uniform scale only.
"""
import argparse,io,subprocess as sp,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import ndimage
p=argparse.ArgumentParser();p.add_argument('refs',type=Path);p.add_argument('renders',type=Path);p.add_argument('out',type=Path);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
# These are hand-identified poses; timestamps are NOT uniform yaw calibration.
sets={'bare':[(0,0,'front'),(1.75,320,'three-quarter'),(3.25,75,'near-profile'),(5.75,180,'back')],
 'hair':[(0,0,'front'),(2.02,40,'three-quarter'),(3.15,90,'profile'),(5.75,180,'back')]}
def at(n,t):
 raw=sp.check_output(['ffmpeg','-v','error','-ss',str(t),'-i',str(a.refs/(n+'.mp4')),'-map','0:v:0','-vframes','1','-threads','1','-f','image2pipe','-vcodec','png','-'])
 return Image.open(io.BytesIO(raw)).convert('RGB')
def cut(im,cx,top,height,pw,ph,margin):
 # height = crown-to-chin (bare), or hair mass top-to-chin (hair). Uniform size.
 scale=height/(ph*margin);cy=top+height*.64
 return im.transform((pw,ph),Image.Transform.AFFINE,(scale,0,cx-scale*pw/2,0,scale,cy-scale*ph/2),Image.Resampling.BICUBIC,fillcolor=(237,232,226))
def txt(d,xy,text,size,color='#29283d'):
 try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',size)
 except OSError:f=ImageFont.load_default()
 d.text(xy,text,font=f,fill=color)
def iris(im,roi):
 ar=np.array(im).astype(int);r,g,b=ar.transpose(2,0,1)
 mask=(r-g>36)&(b-g>9)&(b-g<82)&(r-b>15);yy,xx=np.indices(mask.shape)
 x0,y0,x1,y1=roi;mask&=(xx>=x0)&(xx<x1)&(yy>y0)&(yy<y1)
 cc,num=ndimage.label(mask);objs=ndimage.find_objects(cc)
 return sorted([{'x':sl[1].start,'y':sl[0].start,'w':sl[1].stop-sl[1].start,'h':sl[0].stop-sl[0].start} for i,sl in enumerate(objs,1) if sl and (cc[sl]==i).sum()>10],key=lambda z:-z['w']*z['h'])[:2]
S=245
for n,angles in sets.items():
 sheet=Image.new('RGB',(4*(S+8)+24,2*S+110),'#f6f2ef'); D=ImageDraw.Draw(sheet);txt(D,(14,8),f'{n.upper()}  /  fixed-geometry study',18)
 txt(D,(14,35),'REFERENCE   /   independently selected poses',12,'#6c6876')
 metrics=[]
 for i,(t,yaw,caption) in enumerate(angles):
  ref=at(n,t);rend=Image.open(a.renders/f'{n}-{yaw:03}.png').convert('RGB')
  if n=='bare':cx=360;r0=cut(ref,cx,125,528,S,S,.71);r1=cut(rend,280,48,406,S,S,.71)
  else:r0=cut(ref,360,91,205,S,S,.54);r1=cut(rend,280,42,271,S,S,.54)
  x=12+i*(S+8);sheet.paste(r0,(x,54));sheet.paste(r1,(x,S+80));txt(D,(x+4,2*S+82),caption,14)
  metrics.append({'pose':caption,'ref_second':t,'render_yaw':yaw,'ref_irises_pixel':iris(r0,(15,65,S-15,165)),'render_irises_pixel':iris(r1,(15,65,S-15,165))})
 txt(D,(14,S+58),'RENDER   /   same static mesh; only the camera turns',12,'#6c6876')
 sheet.save(a.out/f'{n}-comparison.jpg',quality=93)
 (a.out/f'{n}-iris-raw.json').write_text(json.dumps(metrics,indent=2))
