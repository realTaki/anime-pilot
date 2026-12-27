"""Private large reference/render checks. Paired portrait tiles use one scale
within each set. Both rendered sides and obliques are included even where the
generated clip does not contain the opposite pose. Unavailable frames remain
marked unavailable, never filled with a mirrored reference.
"""
import argparse,io,subprocess
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
p=argparse.ArgumentParser();p.add_argument('refs',type=Path);p.add_argument('renders',type=Path);p.add_argument('out',type=Path);a=p.parse_args();a.out.mkdir(exist_ok=True,parents=True)
W,H=378,390
font=lambda n:ImageFont.truetype('DejaVuSans.ttf',n)
def frame(n,s):
 return Image.open(io.BytesIO(subprocess.check_output(['ffmpeg','-v','error','-ss',str(s),'-i',str(a.refs/(n+'.mp4')),'-frames:v','1','-threads','1','-f','image2pipe','-vcodec','png','-']))).convert('RGB')
def crop(im,cx,top,delta):
 s=delta/286
 return im.transform((W,H),Image.Transform.AFFINE,(s,0,cx-W*s/2,0,s,top-43*s),Image.Resampling.BICUBIC,fillcolor='#ede8e2')
for n in ['bare','hair']:
 poses=[('front',0,0),('left quarter',40,2.02 if n=='hair' else None),('left side',90,3.15 if n=='hair' else 3.25),
        ('right quarter',320,1.75 if n=='bare' else None),(('right side',280,2.625) if n=='bare' else ('right side',270,None)),('back',180,5.75)]
 out=Image.new('RGB',(2*W+28,len(poses)*(H+36)+44),'#f6f2ef');d=ImageDraw.Draw(out)
 d.text((12,8),f'{n.upper()} close checks: reference / same-scale fixed render',fill='#282839',font=font(19))
 for i,(label,yaw,ts) in enumerate(poses):
  y=44+i*(H+36);d.text((12,y),label+(' / near side' if n=='bare' and yaw in [90,280] else ''),font=font(16),fill='#343443')
  if ts is not None:
   ref=frame(n,ts);rr=crop(ref,360,125 if n=='bare' else 91,528 if n=='bare' else 205);out.paste(rr,(12,y+23))
  else:d.text((35,y+195),'Not a verified source pose',fill='#716b7b',font=font(15))
  refyaw=75 if n=='bare' and yaw==90 else yaw
  im=Image.open(a.renders/f'{n}-{refyaw:03}.png').convert('RGB');out.paste(crop(im,280,48 if n=='bare' else 42,406 if n=='bare' else 271),(W+17,y+23))
 out.save(a.out/(n+'-close-check.jpg'),quality=93)
