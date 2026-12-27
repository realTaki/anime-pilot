"""Private hair/bust inspection: wider framing than the facial landmark sheet.
Requires compare.py's two local silent source clips and capture.py's bust views.
Never crops or deforms an individual lock to fake an angle match.
"""
import argparse,io,subprocess
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
p=argparse.ArgumentParser();p.add_argument('refs',type=Path);p.add_argument('renders',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
W,H=255,315
font=lambda s:ImageFont.truetype('DejaVuSans.ttf',s)
def crop(im,cx,top,chin):
 scale=(chin-top)/130
 return im.transform((W,H),Image.Transform.AFFINE,(scale,0,cx-W*scale/2,0,scale,top-26*scale),Image.Resampling.BICUBIC,fillcolor='#ede8e2')
out=Image.new('RGB',(4*(W+6)+18,2*H+92),'#f6f2ef');d=ImageDraw.Draw(out)
d.text((10,6),'Hair and sailor bust  /  four comparable poses',font=font(20),fill='#29283d');d.text((10,32),'REFERENCE   /   generated turnaround',font=font(13),fill='#68667a')
for i,(sec,yaw,label) in enumerate([(0,0,'front'),(2.02,40,'three-quarter'),(3.15,90,'profile'),(5.75,180,'back')]):
 ref=Image.open(io.BytesIO(subprocess.check_output(['ffmpeg','-v','error','-ss',str(sec),'-i',str(a.refs/'hair.mp4'),'-frames:v','1','-threads','1','-f','image2pipe','-vcodec','png','-']))).convert('RGB')
 r=Image.open(a.renders/f'bust-{yaw:03}.png').convert('RGB');x=9+i*(W+6)
 out.paste(crop(ref,360,91,296),(x,52));out.paste(crop(r,380,56,378),(x,H+77));d.text((x+4,2*H+79),label,font=font(12),fill='#29283d')
d.text((10,H+55),'RENDER   /   fixed 3D hair clumps, ear and collar',font=font(13),fill='#68667a')
a.out.parent.mkdir(parents=True,exist_ok=True);out.save(a.out,quality=94)
