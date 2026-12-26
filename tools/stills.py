# Renders the pictures used by the plain (no WebGL / reduced motion) version.
import io,sys,os
from playwright.sync_api import sync_playwright
from PIL import Image
os.makedirs('public/still',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=os.environ.get('GPU_ARGS','--use-angle=vulkan --enable-features=Vulkan --ignore-gpu-blocklist').split())
    q=b.new_page();q.goto('https://lakshay-bleh.github.io/hindustanpencils-concept/');q.wait_for_timeout(2500);q.close()
    g=b.new_page(viewport={'width':1440,'height':900});g.goto(f'http://127.0.0.1:{sys.argv[1]}/?dev');g.wait_for_timeout(2500)
    g.add_style_tag(content='header,main,main *,#jump,#squeak{visibility:hidden!important}');g.evaluate('window.__bare=1');B=g.evaluate('__d.beats()')
    for n,k in {0:0,2:3,3:4,4:5,5:6,6:7,7:8,8:9,9:10,10:15,12:17}.items():
        v=B[k]-(.12 if n==6 else 0);g.evaluate(f'__d.set({v})');g.wait_for_timeout(1500);d=g.evaluate('__d.bounds()');R=[d['duck']]+[t[1:] for t in d['things']]
        x0,y0,x1,y1=[max(0,min(r[0] for r in R)-24),max(0,min(r[1] for r in R)-14),min(1440,max(r[2] for r in R)+60),min(900,max(r[3] for r in R)+24)]
        i=Image.open(io.BytesIO(g.screenshot())).convert('RGB').crop((x0,y0,x1,y1));i.thumbnail((760,620));i.save(f'public/still/{n}.webp',quality=84);print(n,i.size)
    b.close()
