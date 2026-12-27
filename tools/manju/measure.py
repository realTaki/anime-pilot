"""Objectively reproduce gross spacings from local references and real WebGL images.
Requires the same reference files as compare.py. A colour contrast envelope is
NOT identical to a manually traced outline at every row; review contact sheets.
"""
import argparse,io,json,subprocess as sp
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import median_filter
p=argparse.ArgumentParser();p.add_argument('refs',type=Path);p.add_argument('renders',type=Path);a=p.parse_args()
sets={'bare':[(0,0,'front'),(1.75,320,'oblique'),(3.25,75,'near_profile'),(5.75,180,'back')],
'hair':[(0,0,'front'),(2.02,40,'oblique'),(3.15,90,'near_profile'),(5.75,180,'back')]}
def rowwidths(ar,top,H,qs):
 # Restrict to horizontal rows above chin. Median over three adjacent rows.
 a=np.asarray(ar.convert('RGB')).astype(float);rows=[]
 for q in qs:
  vals=[]
  for y in [round(top+H*q)-1,round(top+H*q),round(top+H*q)+1]:
   line=a[y]; bg=np.median(np.vstack([line[:16],line[-16:]]),axis=0); mask=(np.linalg.norm(line-bg,axis=1)>23)|(line.max(axis=1)<135); xs=np.flatnonzero(median_filter(mask.astype('uint8'),size=3))
   if len(xs)>1:vals.append((xs[-1]-xs[0])/H)
  rows.append(round(float(np.median(vals)),3) if vals else None)
 return rows
for name,views in sets.items():
 qs=[.10,.22,.35,.50,.65,.80,.90] if name=='bare' else [.10,.28,.48,.68,.83]
 for sec,yaw,pose in views:
  im=Image.open(io.BytesIO(sp.check_output(['ffmpeg','-v','error','-ss',str(sec),'-i',str(a.refs/(name+'.mp4')),'-frames:v','1','-threads','1','-f','image2pipe','-vcodec','png','-'])))
  r=Image.open(a.renders/f'{name}-{yaw:03}.png')
  rr=rowwidths(im,125 if name=='bare' else 91,528 if name=='bare' else 205,qs)
  mm=rowwidths(r,48 if name=='bare' else 42,406 if name=='bare' else 271,qs)
  errs=[abs(x-y) for x,y in zip(rr,mm) if x is not None and y is not None]
  print(json.dumps(dict(part=name,pose=pose,rows=qs,ref_width_H=rr,render_width_H=mm,mean_abs_width_H=round(float(np.mean(errs)),3),max_abs_width_H=round(max(errs),3))))
