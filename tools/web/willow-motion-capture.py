"""Render actual browser motion with a fixed physical timestep, optionally
save side-by-side H.264 previews. No reference frames baked into the model."""
from pathlib import Path
import os,base64,subprocess
from PIL import Image,ImageDraw,ImageFont
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]; OUT=Path(os.getenv('CLOTH_OUT',str(ROOT/'dist/cloth-motion'))); OUT.mkdir(exist_ok=True)
fps=int(os.getenv('FPS','12'))
frames=int(os.getenv('FRAMES',str(5*fps+1)))
step=5/(frames-1)
views=[(0,0,'Front / still air'),(90,0,'Side / still air'),(135,3,'3/4 back / wind 3 m/s')]
def font(n,bold=False):
    path=Path('/usr/share/fonts/truetype/dejavu')/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')
    return ImageFont.truetype(str(path),n) if path.exists() else ImageFont.load_default()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--single-process'])
    page=b.new_page(viewport={'width':420,'height':480},device_scale_factor=1)
    err=[]; req=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
    page.on('request',lambda v:req.append(v.url) if v.url.startswith(('https:','http:')) else None)
    page.goto((ROOT/'dist/willow-wardrobe.html').as_uri(),timeout=120000);page.wait_for_function('!!window.willowStudy',timeout=120000)
    page.add_style_tag(content='main{display:block}aside{display:none}canvas{width:100vw;height:100vh}');page.evaluate("window.dispatchEvent(new Event('resize'))")
    for k,(a,w,name) in enumerate(views):
        page.evaluate('([a,w])=>willowStudy.startMotion(a,w)',[a,w])
        folder=OUT/str(k);folder.mkdir(exist_ok=True)
        for i in range(frames):
            url=page.evaluate('([t,w])=>willowStudy.captureMotion(t,w)',[i*step,w]);p=folder/f'{i:03d}.png'
            p.write_bytes(base64.b64decode(url.split(',')[1]));assert Image.open(p).convert('RGBA').getchannel('A').getbbox(),p
        print(name,frames,flush=True)
    b.close();assert not req and not err,(req,err)
def combine(i):
    sheet=Image.new('RGB',(1260,620),'#f8f2e8');d=ImageDraw.Draw(sheet)
    d.text((35,22),'WILLOW   /   SOFT CLOTH STUDY',font=font(27,True),fill='#4e453f')
    d.text((35,60),'Actual skinned model   •   same motion and cloth solver, viewed independently',font=font(19),fill='#766c61')
    for k,(_,_,label) in enumerate(views):
        im=Image.open(OUT/str(k)/f'{i:03d}.png').convert('RGBA');sheet.paste(im,(k*420,95),im)
        d.text((k*420+35,570),label,font=font(20),fill='#6a5a50')
    d.text((1080,27),f'{i*step:0.2f} s',font=font(23),fill='#6a5a50')
    return sheet
if frames==5*fps+1:
    folder=OUT/'combined';folder.mkdir(exist_ok=True)
    for i in range(frames):combine(i).save(folder/f'{i:03d}.jpg',quality=91)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate',str(fps),'-i',str(folder/'%03d.jpg'),'-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart','-an',str(OUT/'Willow-Cloth-Study.mp4')],check=True)
for t in [0,1.1,1.5,2.2,5]:
    i=min(frames-1,round(t/step));combine(i).save(OUT/f'Willow-Cloth-{i*step:.2f}s.jpg',quality=93)
