# Cut-off check: at every settled beat, titles, page text, duck and props must sit inside the safe area,
# text must not collide with a title, a prop or the duck, and body text must be big enough to read.
import sys,json,os
from playwright.sync_api import sync_playwright
PORT=sys.argv[1];SH=sys.argv[2] if len(sys.argv)>2 else None
SIZES=[(1513,784),(1366,650),(1440,900),(1920,1080),(390,844),(844,390)]
if os.environ.get('SIZES'):SIZES=[tuple(map(int,z.split('x'))) for z in os.environ['SIZES'].split(',')]
ARGS=os.environ.get('GPU_ARGS','--use-angle=vulkan --enable-features=Vulkan --ignore-gpu-blocklist').split() # no GPU: --use-angle=swiftshader --enable-unsafe-swiftshader
TXT='''()=>{const o=[];const vis=e=>{for(let q=e;q&&q!==document.body;q=q.parentElement){const c=getComputedStyle(q);if(c.visibility=='hidden'||c.display=='none'||+c.opacity<.5)return false}return true};
const w=document.createTreeWalker(document.body,4);while(w.nextNode()){const n=w.currentNode;if(!n.data.trim())continue;const e=n.parentElement;if(e.closest('.big,#squeak,script,#jump')||!vis(e))continue;const r=document.createRange();r.selectNodeContents(n);for(const b of r.getClientRects())o.push([n.data.trim().slice(0,28),b.left,b.top,b.right,b.bottom,parseFloat(getComputedStyle(e).fontSize),!!e.closest('header')])}return o}'''
def hit(a,b,p=0):return a[0]<b[2]-p and b[0]<a[2]-p and a[1]<b[3]-p and b[1]<a[3]-p
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=ARGS)
    q=b.new_page();q.goto('https://lakshay-bleh.github.io/hindustanpencils-concept/');q.wait_for_timeout(2500);q.close()
    for W,H in SIZES:
        c=b.new_context(viewport={'width':W,'height':H},has_touch=min(W,H)<500,is_mobile=min(W,H)<500);g=c.new_page();er=[]
        g.on('console',lambda m:er.append(m.text[:300]) if m.type in('error','warning') and 'ReadPixels' not in m.text else None);g.on('pageerror',lambda e:er.append(str(e)[:300]))
        g.goto(f'http://127.0.0.1:{PORT}/?dev');g.wait_for_timeout(2500);out=[]
        for v in g.evaluate('__d.beats()'):
            g.evaluate(f'__d.set({v})');g.wait_for_timeout(1300);B=g.evaluate('__d.bounds()');X=g.evaluate(TXT);n=B['nav'];f=[]
            for t in B['title']:
                if t[1]<6 or t[3]>W-6 or t[2]<n-2 or t[4]>H:f.append(('title',t))
            for t in X:
                r=t[1:5]
                if r[0]<8 or r[2]>W-8 or r[1]<0 or r[3]>H-4:f.append(('text off',t))
                if not t[6]:
                    if t[5]<(18 if min(W,H)>500 else 16)-.1:f.append(('small',t))
                    for u in B['title']:
                        if hit(r,u[1:],4):f.append(('text/title',t[0],u))
                    for u in B['things']+[['duck']+B['duck']]:
                        if u[0]!='ghost' and hit(r,u[1:],14):f.append(('text/'+u[0],t[0],[round(z) for z in r],u))
            for u in B['things']+[['duck']+B['duck']]:
                if u[1]<-6 or u[3]>W+6 or u[2]<0 or u[4]>H+6:f.append(('object cut',u))
            if f:out.append((round(v,2),len(f),f[:3]))
            if SH:g.screenshot(path=f'{SH}/{W}_{v:.2f}.png')
        bad+=len(out)+len(er);print(f'{W}x{H}',g.evaluate('document.documentElement.scrollHeight'),'px','PASS' if not out else '',er[:2]);[print('  ',json.dumps(o)[:420]) for o in out];c.close()
    b.close()
print('ALL PASS' if not bad else f'{bad} problems');sys.exit(bool(bad))
