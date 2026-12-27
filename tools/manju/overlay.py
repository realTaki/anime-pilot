"""Private boundary check over reference frames. Input is compare.py output.
Lines come from observed rendered pixels, not known camera poses or an optimized warp.
"""
import argparse
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageEnhance
import numpy as np
from scipy.ndimage import median_filter
p=argparse.ArgumentParser();p.add_argument('qa',type=Path);a=p.parse_args()
font=lambda n:ImageFont.truetype('DejaVuSans.ttf',n)
S=245;out=Image.new('RGB',(1036,588),'#f6f2ef');d=ImageDraw.Draw(out)
d.text((12,7),'Silhouette overlay  /  unwarped, same-scale crops',fill='#29283d',font=font(18))
d.text((12,31),'Magenta: generated reference   |   cyan: fixed 3D render   |   outer envelope, not a facial identity score',fill='#676577',font=font(13))
def bounds(tile,y):
 ar=np.asarray(tile).astype(float);arr=ar[max(0,y-1):y+2];bg=np.median(np.vstack((arr[:,:10].reshape(-1,3),arr[:,-10:].reshape(-1,3))),axis=0)
 fg=(np.linalg.norm(arr-bg,axis=2)>22)|(arr.max(axis=2)<138);col=np.flatnonzero(fg.mean(axis=0)>.54)
 return (int(col[0]),int(col[-1])) if len(col)>3 else None
for row,name in enumerate(['bare','hair']):
 img=Image.open(a.qa/(name+'-comparison.jpg')).convert('RGB')
 for i,pose in enumerate(['front','oblique','near-profile','back']):
  x=12+253*i;y=53+row*265
  ref=img.crop((x,54,x+S,54+S));ren=img.crop((x,S+80,x+S,2*S+80))
  faint=Image.blend(ImageEnhance.Color(ref).enhance(.25),Image.new('RGB',ref.size,'white'),.43);dd=ImageDraw.Draw(faint)
  top,H=(11,174) if name=='bare' else (37,132)
  for tile,col in ((ref,'#c93b80'),(ren,'#008b9b')):
   last=None;ys=list(range(top+4,min(S-1,top+H-4)));bb=[bounds(tile,yy) for yy in ys]
   for ii,yy in enumerate(ys):
    neigh=[v for v in bb[max(0,ii-2):ii+3] if v is not None]
    if not neigh: last=None;continue
    b=np.median(np.asarray(neigh),axis=0).astype(int)
    if last is not None and all(abs(last[j]-b[j])<18 for j in [0,1]):
     for j in [0,1]:dd.line((last[j],yy-1,b[j],yy),fill=col,width=2)
    last=b
  out.paste(faint,(x,y));d.text((x+2,y+S+2),name+' / '+pose,fill='#39394c',font=font(12))
ar=np.asarray(out).astype(int);R,G,B=ar.transpose(2,0,1)
assert ((G-R>50)&(B-R>45)).sum()>800, 'No fixed model trace is visible'
assert ((R-G>55)&(B-G>12)).sum()>600, 'No reference trace is visible'
out.save(a.qa/'contour-overlay.jpg',quality=95)
