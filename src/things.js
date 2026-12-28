// Hats and props. Everything is built from primitives here; no models, no stock.
import * as T from 'three'
const V=(x,y,z=0)=>new T.Vector3(x,y,z),V2=(x,y)=>new T.Vector2(x,y)
const mat=(color,r=.55,o={})=>new T.MeshStandardMaterial({color,roughness:r,...o})
const m=(g,mt,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,mt);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;return o}
const G=(...a)=>{const g=new T.Group();a.forEach(o=>g.add(o));return g}
const lathe=(pts,n=48,a=0,l=Math.PI*2)=>new T.LatheGeometry(pts.map(p=>V2(...p)),n,a,l)
const soft=(pts,k=6)=>new T.SplineCurve(pts.map(p=>V2(...p))).getPoints(pts.length*k).map(p=>[Math.max(0,p.x),p.y])
const cyl=(a,b,h,n=28)=>new T.CylinderGeometry(a,b,h,n),ball=(r,n=24)=>new T.SphereGeometry(r,n,Math.ceil(n*.7)),ring=(r,t,n=48,arc=Math.PI*2)=>new T.TorusGeometry(r,t,14,n,arc)
const tube=(pts,r,n=60,closed=false)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed),n,r,12,closed)
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const slab=(s,d,b=.05)=>{const g=new T.ExtrudeGeometry(s,{depth:d,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:18});g.translate(0,0,-d/2);return g}
const rr=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
const gold=()=>mat('#f3b72c',.25,{metalness:.75})

/* ---------- hats: origin at the centre of the skull (radius about 1.1) ---------- */
export function captain(){
  const navy=mat('#14204a',.6),g=new T.Group()
  g.add(m(lathe([[1.0,.0],[1.04,.02],[1.05,.36],[1.0,.38]]),navy))
  const top=m(lathe(soft([[1.0,.32],[1.2,.45],[1.52,.72],[1.5,.86],[1.1,.95],[.5,.98],[0,.98]])),mat('#fbf8ef',.7));top.rotation.x=.1;g.add(top)
  g.add(m(ring(1.055,.045),gold(),0,.06,0,Math.PI/2))
  const n=26,pos=[],idx=[];for(let i=0;i<=n;i++){const a=(i/n-.5)*2.5,k=Math.cos(a/2.5*Math.PI);for(let j=0;j<=6;j++){const t=j/6,r=1.03+t*.72*Math.sqrt(k+.001);pos.push(Math.sin(a)*r,.05-t*t*.26*k-t*.06,Math.cos(a)*r)}}
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){const a=i*7+j;idx.push(a,a+7,a+1,a+1,a+7,a+8)}
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(pos,3));pg.setIndex(idx);pg.computeVertexNormals();g.add(m(pg,mat('#0c0d14',.12,{side:T.DoubleSide})))
  const b=G(m(ring(.085,.03,20),gold(),0,.24),m(cyl(.03,.03,.4,10),gold(),0,.0),m(cyl(.026,.026,.26,10),gold(),0,.1,0,0,0,Math.PI/2),m(ring(.19,.034,24,Math.PI),gold(),0,.0,0,0,0,Math.PI));b.position.set(0,.6,1.22);b.rotation.x=.32;b.scale.setScalar(1.15);g.add(b)
  const w=G(g);g.position.set(0,.66,-.05);g.rotation.x=-.13;return w
}
export function nightcap(){
  const tx=canvas(16,256,(c,w,h)=>{for(let i=0;i<8;i++){c.fillStyle=i%2?'#fff6e4':'#ff4f6d';c.fillRect(0,i*h/8,w,h/8+1)}})
  const curve=new T.CatmullRomCurve3([V(0,0),V(0,.7,-.02),V(.25,1.35,-.08),V(.95,1.62,-.05),V(1.62,1.1,.1),V(1.8,.35,.2)]),n=60,R=28,pos=[],uv=[],idx=[],fr=curve.computeFrenetFrames(n)
  for(let i=0;i<=n;i++){const t=i/n,p=curve.getPointAt(t),r=1.1*(1-t)**.72+.08;for(let j=0;j<=R;j++){const a=j/R*Math.PI*2,N=fr.normals[i],B=fr.binormals[i],c=Math.cos(a)*r,s=Math.sin(a)*r;pos.push(p.x+N.x*c+B.x*s,p.y+N.y*c+B.y*s,p.z+N.z*c+B.z*s);uv.push(j/R,t)}}
  for(let i=0;i<n;i++)for(let j=0;j<R;j++){const a=i*(R+1)+j;idx.push(a,a+R+1,a+1,a+1,a+R+1,a+R+2)}
  const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(pos,3));cg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));cg.setIndex(idx);cg.computeVertexNormals()
  const g=new T.Group();g.add(m(cg,mat('#fff',.85,{map:tx,side:T.DoubleSide})))
  const wool=mat('#fff6e4',1);for(let i=0;i<22;i++){const a=i/22*Math.PI*2;g.add(m(ball(.2+.03*Math.sin(i*7),12),wool,Math.cos(a)*1.07,.03+.03*Math.sin(i*5),Math.sin(a)*1.07))}
  const pom=new T.Group();for(let i=0;i<14;i++){const a=i*2.4,y=1-2*(i+.5)/14,r=Math.sqrt(1-y*y);pom.add(m(ball(.17,10),wool,Math.cos(a)*r*.2,y*.2,Math.sin(a)*r*.2))}pom.add(m(ball(.27,12),wool));pom.position.set(1.82,.2,.21);g.add(pom)
  const w=G(g);g.position.set(0,.5,-.05);g.rotation.set(-.12,0,.05);w.pom=pom;return w
}
export function hardhat(){
  const o=mat('#fff',.28),g=new T.Group()
  g.add(m(lathe(soft([[1.18,0],[1.17,.3],[1.02,.72],[.7,1.03],[.3,1.17],[0,1.2]])),o))
  const br=m(lathe([[1.1,.05],[1.42,.0],[1.45,-.035],[1.42,-.07],[1.1,-.03]]),o);br.scale.z=1.16;br.position.z=.1;g.add(br)
  ;[-.32,0,.32].forEach((x,i)=>{const k=i===1?1.24:1.17,p=[];for(let j=0;j<=20;j++){const a=.25+j/20*(Math.PI-.5);p.push(V(x,Math.sin(a)*k*(1-Math.abs(x)*.12),Math.cos(a)*k*.97))}g.add(m(tube(p,i===1?.1:.075,40),o))})
  g.add(m(lathe([[1.185,.06],[1.2,.09],[1.19,.2],[1.17,.22]]),mat('#ff6a13',.4)))
  const w=G(g);g.position.set(0,.58,-.06);g.rotation.x=-.16;return w
}
export function headset(){
  const k=mat('#1b1c20',.35),r=mat('#ff3d2e',.35),g=new T.Group()
  g.add(m(ring(1.27,.1,60,Math.PI),k,0,.12));g.add(m(ring(1.2,.075,40,Math.PI*.6),r,0,.13,0,0,0,Math.PI*.2))
  ;[-1,1].forEach(s=>{g.add(m(lathe(soft([[0,-.16],[.36,-.16],[.46,0],[.36,.16],[0,.17]])),k,s*1.17,.02,0,0,0,Math.PI/2),m(cyl(.27,.3,.1),r,s*1.35,.02,0,0,0,Math.PI/2))})
  g.add(m(tube([V(-1.32,-.1,.1),V(-1.36,-.45,.55),V(-1.02,-.72,1.15),V(-.62,-.74,1.52)],.045),k));const mic=m(ball(.16,18),mat('#1b1c20',.95),-.54,-.73,1.57);mic.scale.set(1.35,1,1);g.add(mic)
  const w=G(g);w.top=.55;return w
}
export function tophat(){
  const k=mat('#17151d',.42),g=new T.Group(),br=m(lathe(soft([[.9,.0],[1.3,-.02],[1.62,.1],[1.66,.16],[1.6,.17],[1.3,.06],[.92,.06]])),k);g.add(br)
  const c=new T.Group();c.add(m(lathe([[.93,0],[.9,.5],[.96,1.3],[1.05,1.72],[1.02,1.78],[.96,1.79],[0,1.76]]),k));c.add(m(lathe([[.94,.03],[.95,.05],[.925,.4],[.9,.42]]),mat('#ff2f7d',.5)));g.add(c)
  const w=G(g);g.position.set(0,.62,-.05);g.rotation.set(-.12,0,-.1);w.crown=c;return w
}
const news=()=>canvas(512,512,(c,w,h)=>{c.fillStyle='#fbf7ec';c.fillRect(0,0,w,h);c.fillStyle='#2a2522';c.font='900 74px Bagel,sans-serif';c.textAlign='center';c.fillText('THE DAILY QUACK',w/2,86,w-30);c.fillRect(16,108,w-32,5);c.font='700 30px Gabarito,sans-serif';c.fillText('BLOG SHIPPED: DUCK NOT SURPRISED',w/2,146,w-40)
  c.globalAlpha=.55;for(let k=0;k<3;k++)for(let i=0;i<11;i++){if(k===1&&i<6)continue;c.fillRect(22+k*160,176+i*30,(i%5===4?90:146),8)}c.globalAlpha=1;c.fillStyle='#ffc60a';c.fillRect(182,172,146,170);c.fillStyle='#ff5a0f';c.fillRect(232,250,46,22)})
let NT
export function paperhat(boat){
  NT??=news()
  const mt=mat('#fff',.9,{map:NT,side:T.DoubleSide,flatShading:true}),pos=[],uv=[]
  const B=.62,t=(...p)=>p.forEach(q=>{pos.push(...q);uv.push(q[0]/4.7+.5,q[1]<=B+.01&&q[2]*q[2]>.0001&&p[0][1]<0?q[1]/1.6+.78:q[1]/2.4+.1)})
  const A=1.75,h=1.75,z=.98,N=10,at=(k,y,g)=>{const u=k/N*2-1;return[u*(A+g),y,(z+g)*Math.sqrt(Math.max(0,1-u*u))]}
  ;[1,-1].forEach(s=>{const f=(a,b,c)=>t(...[a,b,c].map(p=>[p[0],p[1],p[2]*s]));for(let k=0;k<N;k++){const a=at(k,0,0),b=at(k+1,0,0);f(a,b,[0,h,0]);const c=at(k,-.06,.05),d=at(k+1,-.06,.05),e=at(k,B,.02),g=at(k+1,B,.02);f(c,d,e);f(d,g,e)}})
  const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(pos,3));bg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));bg.computeVertexNormals()
  const o=m(bg,mt),w=G(o);if(!boat){o.position.set(0,.52,0);o.rotation.set(-.12,0,.09);o.scale.set(1,1,1.12)}return w
}
/* ---------- props, one per job ---------- */
export function wheel(){
  const w=mat('#a4501f',.45),g=new T.Group();g.add(m(ring(1.35,.15,64),w),m(ring(1.35,.05,64),gold(),0,0,.14),m(cyl(.36,.36,.36),w,0,0,0,Math.PI/2),m(cyl(.18,.18,.42),gold(),0,0,0,Math.PI/2))
  for(let i=0;i<8;i++){const s=m(lathe([[0,.3],[.09,.3],[.06,.5],[.11,.85],[.07,1.2],[.09,1.5],[.13,1.7],[.1,1.98],[0,2.02]],14),w);s.rotation.z=i*Math.PI/4;g.add(s)}
  const post=m(lathe([[.75,0],[.8,.1],[.4,.3],[.26,.7],[.3,2.0],[.2,2.3],[0,2.3]],30),w,0,0,-.32);const o=G(g,post);g.position.y=2.35;o.spin=g;return o
}
export function books(){
  const g=new T.Group(),cols=['#ff4f6d','#ffb000','#19b48a'],T_=['ERP DOCS A–H','ERP DOCS I–Q','ERP DOCS R–Z']
  cols.forEach((c,i)=>{const b=new T.Group(),W=4.3-i*.25,D=3.6-i*.2,H=.62,cv=mat(c,.5),pg=mat('#fff4dd',.95)
    const tx=canvas(512,72,(x,w,h)=>{x.fillStyle=c;x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='700 46px Gabarito';x.textAlign='center';x.textBaseline='middle';x.fillText(T_[i],w/2,h/2+3)})
    b.add(m(new T.BoxGeometry(W,.09,D),cv,0,.045),m(new T.BoxGeometry(W,.09,D),cv,0,H-.045),m(new T.BoxGeometry(W-.2,H-.16,D-.2),pg,0,H/2,-.06),m(new T.BoxGeometry(W,H,.1),[cv,cv,cv,cv,mat('#fff',.5,{map:tx}),cv],0,H/2,D/2))
    b.position.y=i*H;b.rotation.y=[.1,-.16,.05][i];g.add(b)});g.h=1.86;return g
}
export function meter(){
  const g=new T.Group(),b=mat('#e8edf0',.4),p=mat('#ff6a13',.4),fx=canvas(256,256,(c,w)=>{c.fillStyle='#fffdf4';c.fillRect(0,0,w,w);c.translate(128,128);c.fillStyle='#171f38';for(let i=0;i<40;i++){c.save();c.rotate(i/40*6.283);c.fillRect(-2,-112,i%5?3:7,i%5?12:22);c.restore()}c.fillStyle='#171f38';c.fillRect(-62,26,124,38);c.fillStyle='#fff';c.font='700 32px Gabarito';c.textAlign='center';c.fillText('0 4 2 7',0,57)})
  g.add(m(cyl(.24,.24,5.4),p,0,.5,0,0,0,Math.PI/2),m(cyl(.36,.36,.3),b,-1.5,.5,0,0,0,Math.PI/2),m(cyl(.36,.36,.3),b,1.5,.5,0,0,0,Math.PI/2),m(cyl(.4,.55,.8),b,0,.8))
  g.add(m(lathe(soft([[0,-.45],[1.1,-.45],[1.28,-.3],[1.28,.3],[1.2,.42],[1.08,.42]])),b,0,2,0,Math.PI/2),m(new T.CircleGeometry(1.1,48),mat('#fff',.5,{map:fx}),0,2,.36))
  const n=G(m(new T.BoxGeometry(.07,.95,.05),mat('#e5172f',.4),0,.3),m(cyl(.1,.1,.1),mat('#171f38',.4),0,0,0,Math.PI/2));n.position.set(0,2,.42);g.add(n);g.needle=n;return g
}
export function plan(){
  const tx=canvas(1024,1024,(c)=>{c.strokeStyle='#0b2a5e';c.fillStyle='#0b2a5e';c.lineWidth=13;c.lineJoin='miter';c.strokeRect(120,120,784,784);c.beginPath();c.moveTo(120,520);c.lineTo(470,520);c.moveTo(600,520);c.lineTo(904,520);c.moveTo(600,520);c.lineTo(600,300);c.moveTo(600,190);c.lineTo(600,120);c.stroke()
    c.lineWidth=4;c.beginPath();c.arc(470,520,130,0,Math.PI/2);c.moveTo(470,520);c.lineTo(470,650);c.moveTo(600,300);c.arc(600,300,110,-Math.PI/2,-Math.PI,true);c.stroke()
    c.beginPath();[[120,60,904,60],[60,120,60,520],[60,520,60,904],[964,120,964,904]].forEach(([a,b,d,e])=>{c.moveTo(a,b);c.lineTo(d,e);const v=a===d;[[a,b],[d,e]].forEach(([x,y])=>{c.moveTo(x-12,y-12);c.lineTo(x+12,y+12)})});c.stroke()})
  const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));o.rotation.x=-Math.PI/2;o.renderOrder=2;return o
}
export function phone(){
  const r=mat('#ff3d2e',.25),k=mat('#1b1c20',.4),g=new T.Group(),hs=new T.Group()
  hs.add(m(tube([V(-1.25,-.2),V(-1.05,.28),V(-.5,.5),V(.5,.5),V(1.05,.28),V(1.25,-.2)],.24),r))
  ;[-1,1].forEach(s=>{hs.add(m(lathe(soft([[0,.2],[.32,.2],[.52,-.1],[.55,-.32],[.46,-.38]])),r,s*1.24,-.2),m(cyl(.45,.45,.04),k,s*1.24,-.57))})
  g.add(m(lathe(soft([[1.5,0],[1.5,.25],[1.2,.8],[.85,1.5],[.7,1.62],[0,1.62]]),4,Math.PI/4),r)).children[0].scale.z=.8
  const d=G(m(cyl(.66,.7,.12,40),mat('#fff6e4',.5)));for(let i=0;i<10;i++){const a=i/10*5.2+.4;d.add(m(cyl(.095,.095,.14,14),k,Math.cos(a)*.47,0,Math.sin(a)*.47))}d.position.set(0,.82,.92);d.rotation.x=1.04;g.add(d)
  const c=[];for(let i=0;i<=150;i++){const t=i/150,a=t*Math.PI*30;c.push(V(-1.25-1.1*Math.sin(t*3.14)+Math.cos(a)*.13,1.6*(1-t)+.12,.1+t*.5+Math.sin(a)*.13))}g.add(m(new T.TubeGeometry(new T.CatmullRomCurve3(c),420,.035,6),k))
  hs.position.y=2.0;g.add(hs);g.hand=hs;return g
}
export function chain(){
  const g=new T.Group();g.links=[]
  const pts=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2;pts.push(V(Math.cos(a)*.42+Math.sign(Math.cos(a))*.26,Math.sin(a)*.42))}
  const geo=tube(pts,.14,80,true),ms=[mat('#ffd9ea',.25),mat('#ffb000',.25)]
  for(let i=0;i<7;i++){const o=m(geo,ms[i%2]);o.rotation.x=i%2?1.35:-.2;g.add(o);g.links.push(o)}return g
}
export function boats(){const a=paperhat(1),b=paperhat(1);a.scale.setScalar(.75);b.scale.setScalar(.5);const g=G(a,b);g.a=a;g.b=b;return g}
/* ---------- bath toys, one per project ---------- */
export function heart(){const s=new T.Shape();s.moveTo(0,-1);s.bezierCurveTo(-.35,-.6,-1.25,-.1,-1.2,.55);s.bezierCurveTo(-1.15,1.2,-.35,1.25,0,.65);s.bezierCurveTo(.35,1.25,1.15,1.2,1.2,.55);s.bezierCurveTo(1.25,-.1,.35,-.6,0,-1)
  const r=mat('#ff4f8b',.25),k=mat('#fff',.5),g=G(m(slab(s,.5,.16),r));[-.42,0,.42].forEach(x=>g.add(m(ball(.13,14),k,x,.35,.42)));g.children[0].position.y=0;return g}
export function rook(){const k=mat('#23202b',.25),g=G(m(lathe([[0,0],[.95,0],[1,.12],[.95,.28],[.72,.42],[.55,.7],[.47,1.5],[.52,1.75],[.8,1.9],[.8,2.05],[.62,2.05],[.6,1.95],[0,1.95]]),k));for(let i=0;i<5;i++){const a=i/5*Math.PI*2,b=m(new T.BoxGeometry(.42,.34,.24),k,Math.sin(a)*.68,2.15,Math.cos(a)*.68,0,a);g.add(b)}return g}
export function patches(){
  const N=4,tx=canvas(512,512,(c,w)=>{c.fillStyle='#ffe9c9';c.fillRect(0,0,w,w);c.fillStyle='#ff6a13';for(let i=0;i<14;i++){c.save();c.translate(256,256);c.rotate(i/14*6.283);c.fillRect(-12,-256,24,70);c.restore()}c.fillStyle='#fff';c.beginPath();c.moveTo(30,256);c.quadraticCurveTo(256,40,482,256);c.quadraticCurveTo(256,472,30,256);c.fill();c.fillStyle='#0b7f5c';c.beginPath();c.arc(256,256,104,0,7);c.fill();c.fillStyle='#111';c.beginPath();c.arc(256,256,54,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(228,226,20,0,7);c.fill()})
  const f=mat('#fff',.4,{map:tx}),s=mat('#ff6a13',.4),g=new T.Group();g.t=[]
  for(let i=0;i<16;i++){const x=i%4,y=i>>2,b=new T.BoxGeometry(.5,.5,.3),u=b.attributes.uv;for(let q=16;q<20;q++)u.setXY(q,(x+u.getX(q))/N,(y+u.getY(q))/N);const o=m(b,[s,s,s,s,f,s]);o.home=V((x-1.5)*.56,(y-1.5)*.56,0);o.position.copy(o.home);g.add(o);g.t.push(o)}return g}
export function cards(){const g=new T.Group(),q=['WHAT?','WHY?','HOW?','OH!'],c=['#ffb000','#19b48a','#ff4f6d','#fff'];q.forEach((t,i)=>{const o=m(slab(rr(1.3,1.8,.16),.03,.02),mat(c[i],.5));const tx=canvas(256,340,(x,w,h)=>{x.fillStyle=i<3?'#fff':'#1c1430';x.font='900 78px Bagel';x.textAlign='center';x.fillText(t,w/2,h/2+24,w-24)});const l=new T.Mesh(new T.PlaneGeometry(1.25,1.7),new T.MeshStandardMaterial({map:tx,transparent:true,roughness:.5}));l.position.z=.04;const w=G(o,l);w.position.set((i-1.5)*.42,-.08*Math.abs(i-1.5),i*.08);w.rotation.z=-(i-1.5)*.2;g.add(w)});return g}
export function grab(){const c=mat('#ffe9c9',.45),d=mat('#2546e8',.4),w=G(m(slab(rr(2.1,1.5,.18),.12,.03),mat('#ff4a1f',.35)),m(slab(rr(1.8,.95,.1),.05,.02),mat('#fff',.5),0,-.14,.1));[['#fff',-.82],['#ffc91f',-.6],['#1a1614',-.38]].forEach(([k,x])=>w.add(m(ball(.075,14),mat(k,.4),x,.54,.12)));const p=new T.Shape();p.moveTo(-.2,-.26);p.lineTo(.3,0);p.lineTo(-.2,.26);w.add(m(slab(p,.05,.02),mat('#ff4a1f',.35),0,-.14,.16));w.position.set(-.1,.55,0);w.rotation.z=.12
  const h=G(m(slab(rr(1,.85,.3),.42,.1),c,0,0,.1));for(let i=0;i<4;i++)h.add(m(tube([V(-.38+i*.25,.3,.1),V(-.4+i*.26,.62,.3),V(-.38+i*.25,.45,.62),V(-.36+i*.24,.1,.6)],.135,24),c),m(ball(.135,14),c,-.36+i*.24,.1,.6));h.add(m(tube([V(-.45,-.15,.3),V(-.5,.02,.6),V(-.1,-.06,.78)],.14,20),c),m(ball(.14,14),c,-.1,-.06,.78),m(cyl(.36,.4,.7,30),d,0,-.72,.2));h.position.set(.35,-.35,.15);return G(w,h)}
