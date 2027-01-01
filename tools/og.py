# Share pictures for the case pages: the top of each page, at 1200x630. Needs the site on 127.0.0.1:PORT.
import sys,glob,os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True);g=b.new_page(viewport={'width':1200,'height':630})
    for f in glob.glob('work/*.html'):
        n=os.path.basename(f)[:-5];g.goto(f'http://127.0.0.1:{sys.argv[1]}/work/{n}');g.wait_for_timeout(300)
        g.add_style_tag(content='header nav,main,footer{display:none!important}header{padding:30px 60px 0;font-size:28px}.head{height:540px;padding:0 60px;max-width:none}h1{font-size:132px}.line{font-size:46px}.kind{font-size:26px}.head img{width:420px}.hero{height:630px}')
        g.screenshot(path=f'public/work/{n}.jpg',type='jpeg',quality=84)
    b.close()
