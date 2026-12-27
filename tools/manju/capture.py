"""Private visual acceptance, using only real WebGL. Run after node tools/manju/build.mjs."""
from pathlib import Path
import argparse,base64,os
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('out',type=Path);p.add_argument('--orbit',action='store_true');a=p.parse_args()
out=a.out.resolve();out.mkdir(exist_ok=True,parents=True);root=Path(__file__).resolve().parents[2]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':600,'height':660});page.goto((root/'dist/manju/index.html').as_uri());page.wait_for_function('!!window.manjuStudy',timeout=90000)
 key=[0,40,70,75,90,130,180,240,270,280,320]
 def grab(name,wig,yaws):
  for yaw in yaws:
   b=page.evaluate('([a,h])=>manjuStudy.capture(a,h,560)',[yaw,wig]);(out/f'{name}-{yaw:03}.png').write_bytes(base64.b64decode(b.split(',')[1]))
 for name,wig in [('bare',False),('hair',True)]: grab(name,wig,key)
 for yaw in [0,40,90,180]:
  b=page.evaluate('(a)=>manjuStudy.capture(a,true,760,2.51,-.005)',yaw);(out/f'bust-{yaw:03}.png').write_bytes(base64.b64decode(b.split(',')[1]))
 if a.orbit:
  for name,wig in [('bare',False),('hair',True)]: grab(name,wig,[d for d in range(0,360,5) if d not in key])
 print(page.evaluate('({meshChildren:manjuStudy.meshCount,render:manjuStudy.stats()})'));browser.close()
