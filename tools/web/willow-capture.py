"""Render the actual standalone model, not a concept image. Output is gitignored."""
from pathlib import Path
import os, base64, json
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'dist/wardrobe-fit'
OUT.mkdir(exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--single-process'])
    page=b.new_page(viewport={'width':900,'height':900},device_scale_factor=1)
    err=[]; req=[]
    page.on('pageerror',lambda e:err.append(str(e)))
    page.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
    page.on('request',lambda v:req.append(v.url) if v.url.startswith(('https:','http:')) else None)
    page.goto((ROOT/'dist/willow-wardrobe.html').as_uri(),timeout=120000)
    page.wait_for_function('!!window.willowStudy',timeout=120000)
    page.add_style_tag(content='main{display:block}aside{display:none}canvas{width:100vw;height:100vh}')
    page.evaluate("window.dispatchEvent(new Event('resize'))")
    for pose in ('standing','stride','greet','offer'):
        for a in (0,45,90,135,180,-45):
            url=page.evaluate('([a,p])=>willowStudy.capture(a,p)',[a,pose])
            p=OUT/f'{pose}-{a}.png';p.write_bytes(base64.b64decode(url.split(',')[1]))
            im=Image.open(p).convert('RGBA')
            assert im.getchannel('A').getbbox(),p
    b.close()
    assert not req and not err,(req,err)
print('24 real WebGL views, no external requests or browser errors')
def font(n,bold=False):
    cand=Path('/usr/share/fonts/truetype/dejavu')/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')
    return ImageFont.truetype(str(cand),n) if cand.exists() else ImageFont.load_default()
def compose(name,figures):
    sheet=Image.new('RGB',(1450,840),'#f9f4eb');d=ImageDraw.Draw(sheet)
    d.text((60,35),'WILLOW   /   TRAVELLING WARDROBE',font=font(30,True),fill='#453d38')
    d.text((61,82),'Study 01     •     procedural 3D fitting     /     head & hair separate',font=font(18),fill='#756c63')
    for i,(pose,a,label) in enumerate(figures):
        im=Image.open(OUT/f'{pose}-{a}.png').convert('RGBA')
        box=im.getchannel('A').getbbox();im=im.crop(box);im.thumbnail((320,606))
        x=60+340*i+(310-im.width)//2; y=730-im.height
        sheet.paste(im,(x,y),im);d.text((60+i*340,765),label,font=font(19),fill='#5c5148')
    sheet.save(OUT/name,quality=93)
compose('Willow-Wardrobe-Turnaround.jpg',[('standing',0,'01  /  Front'),('standing',45,'02  /  Three-quarter'),('standing',90,'03  /  Profile'),('standing',180,'04  /  Back')])
compose('Willow-Wardrobe-Motion.jpg',[('standing',-45,'01  /  Standing'),('stride',45,'02  /  Stride'),('greet',45,'03  /  Raised arm'),('greet',135,'04  /  Back three-quarter')])
