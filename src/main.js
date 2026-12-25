import * as T from 'three'
import GL from './glyphs.json'
import {makeDuck,babyGeo} from './duck.js'
import * as X from './things.js'

const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],root=document.documentElement
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,seg=(x,a,b)=>clamp((x-a)/(b-a)),ease=t=>t*t*(3-2*t),out=t=>1-(1-t)**3,rad=Math.PI/180
const bounce=t=>{const n=7.5625,d=2.75;return t<1/d?n*t*t:t<2/d?n*(t-=1.5/d)*t+.75:t<2.5/d?n*(t-=2.25/d)*t+.9375:n*(t-=2.625/d)*t+.984375}
const still=matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]still/.test(location.search)
const secs=$$('main section'),WORLD=secs.map(e=>{const c=e.style;return{bg:new T.Color(c.getPropertyValue('--bg')),ink:c.getPropertyValue('--ink'),big:c.getPropertyValue('--big')}})
let gl;if(!still)try{gl=new T.WebGLRenderer({canvas:$('#gl'),antialias:true,powerPreference:'high-performance'})}catch(e){}
if(gl){root.classList.add('live');Promise.race([Promise.all([document.fonts.load('40px Bagel'),document.fonts.load('700 17px Gabarito')]),new Promise(r=>setTimeout(r,1500))]).then(start)}
else [0,2,3,4,5,6,7,8,9,11].forEach(i=>{const m=new Image();m.src=`still/${i}.webp`;m.alt='';m.loading='lazy';m.className='pic';m.onerror=()=>m.remove();secs[i].append(m)})

function start(){
const coarse=matchMedia('(pointer: coarse)').matches,TF=.84,LAST=secs.length-1
let dpr=coarse?1.5:1.75
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.toneMapping=T.NeutralToneMapping
const scene=new T.Scene(),FOV=24,DIST=5/Math.tan(FOV/2*rad),cam=new T.PerspectiveCamera(FOV,1,4,90),AIM=new T.Vector3(0,3.3,0)
let W=16,tall=false,w=1,h=1

{const s=new T.Scene(),q=(c,i,x,y,z,a,b)=>{const m=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
 s.background=new T.Color('#9a938d');q('#fff',10,-5,8,6,4.5,4.5);q('#fff',4,8,3,2,1.2,8);q('#fff',2,0,10,0,10,8);q('#ffe9d0',1.6,0,-8,2,14,14);q('#fff',2.6,-9,1,-5,2,9)
 const pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(s,.02).texture;scene.environmentIntensity=.6;pm.dispose()}
const sun=new T.DirectionalLight('#fff4e4',2.7);sun.position.set(-8,15,11);sun.castShadow=true;sun.shadow.mapSize.setScalar(coarse?1024:2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.035;sun.shadow.radius=3;scene.add(sun)

/* bathwater: each world floods the one before it */
const U={lv:{value:-1},t:{value:0},asp:{value:1.6},px:{value:1},ph:{value:1},a:{value:new T.Color()},b:{value:new T.Color()},c:{value:new T.Color()}}
const WAVE=`uniform float lv,t,asp,ph;float surf(float x){return lv+.022*sin(x*5.2+t*2.1)+.014*sin(x*11.+1.7-t*3.1)+.05*sin(x*1.9+t*.9)*(1.-abs(lv-.5));}
vec2 scr(){return vec2(gl_FragCoord.x/ph,gl_FragCoord.y/ph);}`
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'void main(){gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:WAVE+`uniform vec3 a,b,c;void main(){vec2 p=scr();float s=surf(p.x),s2=surf(p.x*1.13+.7)+.03;float e=1.5/ph;vec3 k=mix(a,c,smoothstep(e,-e,p.y-s2));k=mix(k,b,smoothstep(e,-e,p.y-s));gl_FragColor=linearToOutputTexel(vec4(k,1.));}`}))
bg.frustumCulled=false;bg.renderOrder=-10;scene.add(bg)
const water=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshBasicMaterial({colorWrite:false}));water.rotation.x=-Math.PI/2;water.renderOrder=-9;scene.add(water)
const floor=new T.Mesh(new T.PlaneGeometry(120,120),new T.ShadowMaterial({color:'#1a0508',opacity:.34}));floor.rotation.x=-Math.PI/2;floor.position.y=.004;floor.receiveShadow=true;floor.renderOrder=3;scene.add(floor)
/* rings round whatever floats */
const ringG=new T.PlaneGeometry(1,1),rings=[...Array(7)].map((_,i)=>{const m=new T.Mesh(ringG,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.t,o:{value:i*1.7},k:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 u;uniform float t,o,k;void main(){float r=length(u)+.02*sin(atan(u.y,u.x)*5.+t+o),v=fract(r*2.6-t*.32+o),e=fwidth(r)*3.;float a=smoothstep(.0,e,v)*smoothstep(.2+e,.2,v)*step(.34,r)*smoothstep(1.,.75,r);gl_FragColor=vec4(1.,1.,1.,a*.8*k);}'}));m.rotation.x=-Math.PI/2;m.position.y=.02;m.renderOrder=2;scene.add(m);return m})

/* foam bath letters */
const gg={}
function glyph(c){return gg[c]??=(()=>{const sp=new T.ShapePath();GL[c].d.forEach(([o,...n])=>o==='M'?sp.moveTo(...n):o==='L'?sp.lineTo(...n):o==='Q'?sp.quadraticCurveTo(...n):sp.bezierCurveTo(...n))
  sp.subPaths.forEach(p=>p.autoClose=true)
  const ar=p=>T.ShapeUtils.area(p.getPoints(6)),big=Math.sign(sp.subPaths.map(ar).sort((a,b)=>Math.abs(b)-Math.abs(a))[0]),S=[],H=[]
  sp.subPaths.forEach(p=>{if(Math.sign(ar(p))===big){const s=new T.Shape();s.curves=p.curves;S.push(s)}else H.push(p)})
  H.forEach(p=>{const q=p.getPoints(4)[0];(S.find(s=>{const P=s.getPoints(8);let n=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i].y>q.y)!==(P[j].y>q.y)&&q.x<(P[j].x-P[i].x)*(q.y-P[i].y)/(P[j].y-P[i].y)+P[i].x)n=!n;return n})||S[0]).holes.push(p)})
  const g=new T.ExtrudeGeometry(S,{depth:.16,bevelSize:.012,bevelThickness:.03,bevelSegments:3,curveSegments:7});g.translate(-GL[c].w/2,0,-.16);return g})()}
const words=[]
function word(sec,lines,o){ // o: a,b = when it arrives / leaves inside the section; place(tall,W) => [[x,y,z,width,height,align]...]
  const m=new T.MeshStandardMaterial({color:WORLD[sec].big,roughness:.62}),side={value:0}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{lv:U.lv,t:U.t,asp:U.asp,ph:U.ph,side});s.fragmentShader=WAVE+'uniform float side;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{vec2 q=scr();float f=q.y-surf(q.x);if(side*f<0.)discard;}')}
  const g=new T.Group();g.visible=false;scene.add(g);const L=[];lines.forEach((t,li)=>[...t].forEach((c,i)=>{if(c===' ')return;const k=new T.Mesh(glyph(c),m);k.castShadow=k.receiveShadow=true;g.add(k);L.push({k,li,i,c,y:0,v:0,ph:L.length*1.3})}))
  words.push({sec,lines,g,L,side,...o})}
const lay=()=>words.forEach(q=>{const P=q.place(tall,W);q.lines.forEach((t,li)=>{const [x,y,z,wd,hh,al=0]=P[li]||P[0],tw=[...t].reduce((a,c)=>a+(c===' '?.32:GL[c].w),0),sx=Math.min(wd/tw,hh*(tall?1.05:1.18)),full=sx*tw;let cx=al<0?x:al>0?x-full:x-full/2
  ;[...t].forEach((c,i)=>{const gw=(c===' '?.32:GL[c].w)*sx,l=q.L.find(l=>l.li===li&&l.i===i);if(l){l.hx=cx+gw/2;l.hy=y;l.hz=z;l.sx=sx;l.sy=hh}cx+=gw})})})
const wide=(y,hh,z=-2.4)=>(t,W)=>[[0,y,z,W*1.0,hh]]
word(0,['LAKSHAY','JAIN'],{place:(t,W)=>{const k=1.1,l=-W*k/2+.35;return t?[[0,6.05,-2.4,W*1.02,2.6],[0,3.2,-2.4,W*1.02,2.6]]:[[l,3.25,-2.4,W*k-.7,3.1,-1],[l,.0,-2.4,W*.55,3.1,-1]]},stand:1})
word(1,['TELL','THE DUCK'],{b:.4,place:(t,W)=>t?[[0,6.4,-2.6,W*.98,2.1],[0,4.1,-2.6,W*.98,2.1]]:[[-W*.5+.1,4.9,-2.6,W*.5,3,-1],[-W*.5+.1,1.75,-2.6,W*.9,3,-1]]})
word(1,['THEN I','BUILD IT'],{a:.47,place:(t,W)=>t?[[0,6.4,-2.6,W*.98,2.1],[0,4.1,-2.6,W*.98,2.1]]:[[W*.5-.1,5.05,-2.6,W*.7,2.9,1],[W*.5-.1,2.0,-2.6,W*.75,2.9,1]]})
;[[2,'CAPTAIN'],[3,'NIGHT SHIFT'],[4,'SITE VISIT'],[5,'ON CALL'],[6,'MAGICIAN'],[7,'EXTRA EXTRA']].forEach(([s,t])=>word(s,[t],{place:(t,W)=>t?[[0,6.35,-2.6,W*1.02,1.9]]:[[0,5.0,-2.6,W*1.06,3.1]]}))
word(8,['YES','FULL STACK'],{b:.24,place:(t,W)=>t?[[0,6.4,-2.6,W*.9,2],[0,4.3,-2.6,W*1.02,2]]:[[-W*.5,5.1,-2.6,W*.4,2.9,-1],[-W*.5,1.95,-2.6,W*1.04,2.9,-1]]})
word(9,['BATH TOYS'],{place:(t,W)=>t?[[0,6.6,-6,W*1.2,1.9]]:[[0,4.7,-7,W*1.12,3.3]]})
word(10,['YOUR','TURN'],{place:(t,W)=>t?[[0,6.3,-3,W*1.08,2.3],[0,3.8,-3,W*1.08,2.3]]:[[-W*.53,.0,-4,W*.4,4.6,-1],[W*.57,.0,-4,W*.4,4.6,1]],stand:1})
word(11,['YOUR HAT','HERE'],{place:(t,W)=>t?[[0,6.5,-2.6,W*1.02,1.8],[0,4.5,-2.6,W*.98,1.8]]:[[-W*.53,5.2,-2.6,W*.72,2.9,-1],[-W*.53,2.1,-2.6,W*.7,2.9,-1]]})

/* actor and company */
const D=makeDuck(!coarse),act=new T.Group();act.add(D.g);scene.add(act)
const HM=[X.captain,X.nightcap,X.hardhat,X.headset,X.tophat,X.paperhat],hats=HM.map(f=>{const o=new T.Group(),q=f();o.add(q);o.q=q;o.at=-1;scene.add(o);return o})
const P={2:X.wheel(),3:X.books(),4:X.meter(),5:X.phone(),6:X.chain(),7:X.boats()};Object.values(P).forEach(o=>{o.visible=false;scene.add(o)})
const plan=X.plan();plan.visible=false;scene.add(plan)
const toys=[X.heart(),X.rook(),X.patches(),X.cards(),X.cans()].map(o=>{const g=new T.Group();g.add(o);g.visible=false;g.o=o;scene.add(g);g.kick=0;return g})
/* the empty hat, dashed like a cut-out coupon */
const ghost=new T.Group();{const pts=[[-1.7,0],[1.7,0],[1.75,.28],[1.02,.34],[1.12,2],[-1.12,2],[-1.02,.34],[-1.75,.28],[-1.7,0]].map(p=>new T.Vector3(...p,0)),m=new T.MeshStandardMaterial({color:'#e5172f',roughness:.5});let L=0;const acc=[0];for(let i=1;i<pts.length;i++)acc.push(L+=pts[i].distanceTo(pts[i-1]))
 const at=d=>{let i=1;while(i<acc.length-1&&d>acc[i])i++;return pts[i-1].clone().lerp(pts[i],(d-acc[i-1])/(acc[i]-acc[i-1]))},n=26;for(let i=0;i<n;i++){const a=at((i+.12)/n*L),b=at((i+.68)/n*L),c=new T.Mesh(new T.CapsuleGeometry(.065,a.distanceTo(b),4,8),m);c.position.copy(a).add(b).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());c.castShadow=true;ghost.add(c)}}
ghost.visible=false;scene.add(ghost)
/* more ducks */
const MAX=coarse?24:44,BR=.62;let kids=null;const bs=[]

/* poses: scroll, x as a share of half the width, y, z, yaw, pitch, roll, scale, camera pitch */
let KF=[]
const poses=()=>tall?[
 [0,.05,0,.6,-24,0,0,.78,9],[.8,.05,0,.6,-10,0,0,.78,9],
 [1.0,0,.0,0,18,0,0,.62,9],[1.2,0,-.9,5,8,8,0,.92,9],[1.4,0,-.9,5,-8,8,0,.92,9],[1.52,.0,.4,0,-24,0,0,.78,9],[1.84,.0,.4,0,-14,0,0,.78,9],
 [2.0,.12,1.5,0,-20,0,0,.62,10],[2.84,.12,1.5,0,16,0,0,.62,10],[3.0,0,2.3,0,28,0,0,.52,10],[3.84,0,2.3,0,-8,0,0,.52,10],[4.0,-.3,1.5,0,22,0,0,.6,16],[4.84,-.3,1.5,0,50,0,0,.6,16],
 [5.0,-.28,1.5,0,30,0,0,.6,10],[5.84,-.28,1.5,0,8,0,0,.6,10],[6.0,.0,1.7,0,-30,0,0,.6,10],[6.84,.0,1.7,0,24,0,0,.6,10],[7.0,.05,1.6,0,28,0,0,.62,10],[7.84,.05,1.6,0,-24,0,0,.62,10],
 [8.0,.0,.3,0,-34,0,0,.82,8],[8.2,.0,.3,0,-34,0,0,.82,8],[8.34,-.42,3.2,0,-34,14,0,.52,8],[8.84,-.42,3.2,0,24,14,0,.52,8],[9.0,.1,-.3,-2.5,-40,0,0,.5,26],[9.84,-.1,-.3,-2,40,0,0,.5,26],
 [10,0,.3,0,-20,0,0,.72,8],[10.84,0,.3,0,-20,0,0,.72,8],[11,.0,1.0,0,-20,-6,0,.6,8],[12,.0,1.0,0,-20,-6,0,.6,8]
]:[
 [0,.53,0,.7,-30,0,0,1.18,9],[.8,.5,0,.7,-12,0,0,1.18,9],
 [1.0,.45,.0,.5,-24,0,0,1.02,9],[1.2,.36,-3.0,7,-16,9,3,1.35,9],[1.4,.36,-3.0,7,-26,9,-3,1.35,9],[1.52,-.52,0,.5,32,0,0,1.12,9],[1.84,-.5,0,.5,22,0,0,1.12,9],
 [2.0,.3,0,.6,-34,0,0,1.04,10],[2.84,.3,0,.6,6,0,0,1.04,10],[3.0,.42,1.62,.4,-44,0,0,.86,11],[3.84,.42,1.62,.4,-12,0,0,.86,11],[4.0,.27,0,.8,-30,0,0,.98,17],[4.84,.27,0,.8,34,0,0,.98,17],
 [5.0,.26,0,.6,-36,0,0,1.02,10],[5.84,.26,0,.6,8,0,0,1.02,10],[6.0,.48,0,.4,-40,0,0,1.0,10],[6.84,.48,0,.4,14,0,0,1.0,10],[7.0,.4,0,.6,-42,0,0,1.06,10],[7.84,.4,0,.6,0,0,0,1.06,10],
 [8.0,.5,0,.5,-38,0,0,1.15,9],[8.2,.5,0,.5,-38,0,0,1.15,9],[8.34,0,1.35,0,-34,15,0,.8,9],[8.84,0,1.35,0,28,15,0,.8,9],[9.0,-.5,-.55,-3.6,60,0,0,.78,17],[9.84,.55,-.55,-3.6,60,0,0,.78,17],
 [10,0,0,0,-22,0,0,1.12,9],[10.84,0,0,0,-22,0,0,1.12,9],[11,.54,0,.6,-28,-7,0,1.0,9],[12,.54,0,.6,-28,-7,0,1.0,9]]
const pose=new Array(8);function poseAt(v){let i=0;while(i<KF.length-2&&v>=KF[i+1][0])i++;const a=KF[i],b=KF[i+1],r=seg(v,a[0],b[0]),t=ease(r);for(let j=0;j<8;j++)pose[j]=lerp(a[j+1],b[j+1],t);const far=Math.abs(a[1]-b[1])*W/2+Math.abs(a[3]-b[3])*.35;pose.hop=far>.9&&b[0]-a[0]<.4?Math.sin(r*Math.PI)*Math.min(2.2,far*.35):0;pose.hopR=r}

/* size + scroll */
let tops=[],lens=[]
secs.forEach((e,i)=>{e.style.height=`calc(${e.dataset.h} * 100lvh + 100lvh)`;if(i<LAST)e.style.marginBottom='-100lvh'})
function size(){w=innerWidth;h=$('#gl').clientHeight||innerHeight;gl.setPixelRatio(Math.min(devicePixelRatio||1,dpr));gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();W=10*w/h;tall=w/h<.85
  U.ph.value=gl.domElement.height;U.asp.value=w/h;const c=sun.shadow.camera,sx=Math.max(6,W/2+3.5);Object.assign(c,{left:-sx,right:sx,top:11,bottom:-9,near:1,far:50});c.updateProjectionMatrix();KF=poses();lay();measure()}
function measure(){tops=secs.map(e=>e.getBoundingClientRect().top+scrollY);lens=secs.map((e,i)=>i<LAST?tops[i+1]-tops[i]:e.offsetHeight-innerHeight)}
const sAt=y=>{let i=0;while(i<LAST&&y>=tops[i+1]-.5)i++;return i+clamp((y-tops[i])/lens[i])}
const goto=(i,t=.12)=>scrollTo({top:tops[i]+lens[i]*t})
addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();const i=secs.findIndex(q=>'#'+q.id===a.getAttribute('href'));goto(i,i?.2:0);s=sAt(tops[i]+lens[i]*(i?.2:0));history.replaceState(null,'',a.getAttribute('href'))})
let s=0

/* sound: a squeak is a pitch that changes its mind */
let AC=null,loud=false
$('#snd').onclick=()=>{loud=!loud;AC??=new (window.AudioContext||webkitAudioContext)();AC.resume();$('#snd').textContent='Sound: '+(loud?'on':'off');$('#snd').setAttribute('aria-pressed',loud);loud&&squeak(1)}
function squeak(k=1,p=1){if(!loud)return;const t=AC.currentTime,o=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();o.type='sawtooth';o2.type='square';f.type='bandpass';f.Q.value=5
  ;[[o,1],[o2,1.51]].forEach(([q,m])=>{q.frequency.setValueAtTime(520*m*p,t);q.frequency.exponentialRampToValueAtTime(1250*m*p,t+.06);q.frequency.exponentialRampToValueAtTime(760*m*p,t+.17);q.frequency.exponentialRampToValueAtTime(1050*m*p,t+.27);q.connect(f);q.start(t);q.stop(t+.34)})
  f.frequency.setValueAtTime(1300*p,t);f.frequency.linearRampToValueAtTime(2700*p,t+.1);f.frequency.linearRampToValueAtTime(1500*p,t+.3);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16*k,t+.015);g.gain.setValueAtTime(.13*k,t+.18);g.gain.exponentialRampToValueAtTime(.001,t+.32);f.connect(g).connect(AC.destination)}
const sq=document.createElement('div');sq.id='squeak';sq.textContent='squeak!';sq.setAttribute('aria-hidden','true');document.body.append(sq)
const say=(x,y)=>{if(loud)return;sq.style.left=clamp(x,70,w-70)+'px';sq.style.top=clamp(y,90,h)+'px';sq.classList.remove('go');void sq.offsetWidth;sq.classList.add('go')}

/* duck physics: a spring for squash, a ball for throwing, a weeble for standing up again */
const B={sq:1,sv:0,x:0,y:0,vx:0,vy:0,r:0,vr:0,spin:0,vs:0,held:null},LK={y:0,p:0,vy:0,vp:0}
const ptr={x:0,y:0,seen:-9},ray=new T.Raycaster(),v2=new T.Vector2(),v3=new T.Vector3(),pl=new T.Plane(new T.Vector3(0,0,1),0)
const boop=(k=1)=>{B.sv-=9*k;words.forEach(q=>q.g.visible&&q.L.forEach(l=>{const d=Math.hypot(l.hx-act.position.x,l.hy+1-act.position.y-1.5);l.v+=k*9*Math.exp(-d*.22)}))}
const onDuck=(cx,cy)=>{v2.set(cx/w*2-1,1-cy/h*2);ray.setFromCamera(v2,cam);const t=ray.intersectObjects([D.body,...hats.filter(o=>o.visible&&o.at>=0)],true);return t[0]}
const plane=(cx,cy)=>{v2.set(cx/w*2-1,1-cy/h*2);ray.setFromCamera(v2,cam);pl.constant=-act.position.z;return ray.ray.intersectPlane(pl,new T.Vector3())}
addEventListener('pointermove',e=>{ptr.x=e.clientX;ptr.y=e.clientY;ptr.seen=now;if(B.held){const q=plane(e.clientX,e.clientY);if(q){B.held.tx=q.x;B.held.ty=q.y;if(Math.hypot(e.clientX-B.held.cx,e.clientY-B.held.cy)>8)B.held.moved=true}}},{passive:true})
const inToy=()=>s>=9.95&&s<10+TF
addEventListener('pointerdown',e=>{if(e.target.closest?.('a,button,input'))return;ptr.x=e.clientX;ptr.y=e.clientY;ptr.seen=now
  if(inToy()){v2.set(e.clientX/w*2-1,1-e.clientY/h*2);ray.setFromCamera(v2,cam);const k=hats.findIndex(o=>o.visible&&o.at<0&&ray.intersectObject(o,true).length);if(k>=0){wear(k);return}}
  if(s>=9&&s<9+TF){const k=toys.findIndex(o=>{v2.set(e.clientX/w*2-1,1-e.clientY/h*2);ray.setFromCamera(v2,cam);return ray.intersectObject(o,true).length});if(k>=0){toys[k].kick=1;toys[k].v=5;squeak(.5,.6+k*.15);return}}
  if(!onDuck(e.clientX,e.clientY))return
  boop();squeak();say(e.clientX,e.clientY);blinkT=now
  if(e.pointerType==='mouse'||inToy()){const q=plane(e.clientX,e.clientY);if(q){e.preventDefault();B.held={cx:e.clientX,cy:e.clientY,tx:q.x,ty:q.y,ox:act.position.x-q.x,oy:act.position.y-q.y};document.body.style.userSelect='none'}}})
const drop=()=>{if(B.held){B.held=null;document.body.style.userSelect='';B.vr+=-B.vx*.25}}
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);addEventListener('blur',drop)
addEventListener('touchmove',e=>{if(B.held)e.preventDefault()},{passive:false})

/* which hat, and how far it has fallen */
let worn=5,wornAt=-9,blinkT=-9,now=0
function wear(k){worn=worn===k&&k<6?-1:k;wornAt=now;squeak(.6,1.2);$$('.hats button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.hat===worn))}
$$('.hats button').forEach(b=>b.onclick=()=>wear(+b.dataset.hat))
$('#more').onclick=()=>{if(!kids){kids=new T.InstancedMesh(babyGeo(),new T.MeshStandardMaterial({vertexColors:true,roughness:.3}),MAX);kids.castShadow=kids.receiveShadow=true;kids.frustumCulled=false;scene.add(kids)}
  for(let i=0;i<8;i++){if(bs.length>=MAX)bs.shift();bs.push({p:new T.Vector3((Math.random()-.5)*W*.6,10+i*.9,(Math.random()-.2)*2.6),v:new T.Vector3((Math.random()-.5)*4,0,0),q:new T.Quaternion().random(),w:new T.Vector3().randomDirection().multiplyScalar(4)})}squeak(.6,1.7)}
$('#save').onclick=()=>{frame(now,true);const c=document.createElement('canvas'),W2=1200,H2=1500;c.width=W2;c.height=H2;const x=c.getContext('2d'),src=gl.domElement,a=W2/(H2-150);v3.copy(act.position).project(cam);const ch=src.height,cw=Math.min(src.width,ch*a),hh=cw/a,cx=clamp((v3.x+1)/2*src.width-cw/2,0,src.width-cw)
  x.fillStyle='#c8b2ff';x.fillRect(0,0,W2,H2);x.drawImage(src,cx,(ch-hh)/2,cw,hh,0,0,W2,H2-150);x.fillStyle='#5b2bd6';x.fillRect(0,H2-150,W2,150);x.fillStyle='#fff';x.font='64px Bagel';x.textBaseline='middle';x.fillText('I dressed Lakshay’s duck',50,H2-72)
  c.toBlob(b=>{const l=document.createElement('a');l.href=URL.createObjectURL(b);l.download='duck.png';l.click();setTimeout(()=>URL.revokeObjectURL(l.href),4000)});squeak(.5,1.4)}

const qa=new T.Quaternion(),eu=new T.Euler(),mt=new T.Matrix4(),sc=new T.Vector3()
const layers=$$('.layers div'),items=$$('.toys li'),says=$$('.say');let hatSeen=[],ink=''
function putHat(o,on,off=0,tw=0,stack=0,size=1){ // on the head: follow the skull
  D.hatSpot.updateWorldMatrix(true,false);D.hatSpot.matrixWorld.decompose(o.position,o.quaternion,sc);v3.set(0,(off+stack)/1,0).applyQuaternion(o.quaternion);if(off>0)v3.lerp(new T.Vector3(0,off+stack,0),clamp(off));o.position.addScaledVector(v3,sc.x);o.scale.copy(sc).multiplyScalar(size);o.quaternion.multiply(qa.setFromEuler(eu.set(tw*.5,tw,tw*.35)));o.visible=true;o.at=on}
let last=0,slow=0,fast=0
function step(dt){
  // squash
  B.sv+=(-(B.sq-1)*210-B.sv*9)*dt;B.sq=clamp(B.sq+B.sv*dt,.45,1.5)
  const toy=inToy(),lim=W/2-1.4
  if(B.held){const H=B.held,bx=pose[0]*W/2,tx=H.tx+H.ox-bx,ty=Math.max(-.2,H.ty+H.oy-pose[1]);if(H.moved){B.vx+=((tx-B.x)*170-B.vx*17)*dt;B.vy+=((ty-B.y)*170-B.vy*17)*dt}B.vr+=(-B.vx*2.2-B.r*50-B.vr*6)*dt}
  else{B.vy-=26*dt;if(!toy)B.vx+=(-B.x*26-B.vx*4)*dt
    if(toy){const X0=pose[0]*W/2+B.x;if(Math.abs(X0)>lim&&X0*B.vx>0){B.vx*=-.72;B.sv-=Math.min(6,Math.abs(B.vx)*.4);squeak(.5,1.1)}}
    B.vr+=(-B.r*(B.y>.05?3:46)-B.vr*(B.y>.05?.4:3.2))*dt}
  B.x+=B.vx*dt;B.y+=B.vy*dt;B.r+=B.vr*dt
  if(B.y<0&&!B.held){B.y=0;if(B.vy<-3){B.sv-=Math.min(9,-B.vy*.55);if(B.vy<-7)squeak(.7,.9);B.vy*=-.46;B.vr+=(Math.random()-.5)*3}else B.vy=0;if(toy)B.vx*=.86}
  if(toy&&!B.held&&B.y===0)B.vx*=Math.exp(-3*dt)
  words.forEach(q=>q.g.visible&&q.L.forEach(l=>{l.v+=(-l.y*130-l.v*7)*dt;l.y+=l.v*dt}))
  if(bs.length){const cx=act.position.x,cy=act.position.y+1.9*pose[6],R=1.75*pose[6]+BR
    bs.forEach((b,i)=>{b.v.y-=22*dt;b.p.addScaledVector(b.v,dt);const n=b.w.length();if(n>.01)b.q.premultiply(qa.setFromAxisAngle(v3.copy(b.w).divideScalar(n),n*dt))
      if(toy){if(b.p.y<BR){b.p.y=BR;b.v.y*=b.v.y<-2?-.5:0;b.v.x*=.96;b.v.z*=.96;b.w.set(b.v.z/BR,0,-b.v.x/BR)}
        if(Math.abs(b.p.x)>W/2-BR){b.p.x=Math.sign(b.p.x)*(W/2-BR);b.v.x*=-.6}if(b.p.z>3.2){b.p.z=3.2;b.v.z*=-.5}if(b.p.z<-2.6){b.p.z=-2.6;b.v.z*=-.5}
        let dx=b.p.x-cx,dy=b.p.y-cy,dz=b.p.z,d=Math.hypot(dx,dy,dz);if(d<R&&d>.01){const k=(R-d)/d;b.p.x+=dx*k;b.p.y+=dy*k;b.p.z+=dz*k;const vn=((b.v.x-B.vx)*dx+(b.v.y-B.vy)*dy+b.v.z*dz)/d;if(vn<0){b.v.x-=1.5*vn*dx/d;b.v.y-=1.5*vn*dy/d;b.v.z-=1.5*vn*dz/d}}
        for(let j=i+1;j<bs.length;j++){const o=bs[j];dx=o.p.x-b.p.x;dy=o.p.y-b.p.y;dz=o.p.z-b.p.z;d=dx*dx+dy*dy+dz*dz;if(d<4*BR*BR&&d>1e-4){d=Math.sqrt(d);const k=(2*BR-d)/d/2;b.p.x-=dx*k;b.p.y-=dy*k;b.p.z-=dz*k;o.p.x+=dx*k;o.p.y+=dy*k;o.p.z+=dz*k;const vn=((o.v.x-b.v.x)*dx+(o.v.y-b.v.y)*dy+(o.v.z-b.v.z)*dz)/d;if(vn<0){const m=vn*.7/d;b.v.x+=dx*m;b.v.y+=dy*m;b.v.z+=dz*m;o.v.x-=dx*m;o.v.y-=dy*m;o.v.z-=dz*m}}}}})
    if(!toy&&bs.every(b=>b.p.y<-30||s<9||s>11.2))bs.length=0}
}
function frame(t,shot){
  now=t;const i=Math.min(LAST,Math.floor(s)),f=s-i,sec=t/1000,fl=i<LAST?seg(f,TF,1):0
  U.t.value=sec;U.lv.value=i<LAST&&f>TF?lerp(-.16,1.2,fl):-1;U.a.value.copy(WORLD[i].bg);U.b.value.copy(WORLD[Math.min(LAST,i+1)].bg);U.c.value.set(WORLD[Math.min(LAST,i+1)].big)
  const cur=f>TF+.1?Math.min(LAST,i+1):i,lk=f>TF+.145?Math.min(LAST,i+1):i;if(ink!==WORLD[lk].ink){ink=WORLD[lk].ink;root.style.setProperty('--hd',ink)}
  secs.forEach((e,k)=>{const on=k===i?(i===LAST||f<TF+.02)&&(i===0||f>.0):false;if(e.on!==on){e.on=on;e.classList.toggle('on',on)}})
  sq.style.color=WORLD[i].ink
  poseAt(s)
  // camera
  const pt=pose[7]*rad;cam.position.set(0,AIM.y+Math.sin(pt)*DIST,Math.cos(pt)*DIST);cam.lookAt(AIM);cam.updateMatrixWorld()
  // duck
  const bath=s>8.9&&s<9.93,surge=Math.sin(fl*Math.PI),bob=bath?Math.sin(sec*1.7)*.09:0
  act.position.set(pose[0]*W/2+B.x,pose[1]+pose.hop+surge*1.1+B.y+bob,pose[2]);act.rotation.set(pose[4]*rad,(pose[3]+B.spin)*rad,pose[5]*rad+B.r+surge*.14*Math.sin(sec*3)+(bath?Math.sin(sec*1.3)*.05:0),'YXZ')
  const breathe=1+Math.sin(sec*2.3)*.008,land=pose.hop?1+Math.sin(pose.hopR*Math.PI)*.07:1,q=B.sq*breathe*land;act.scale.set(pose[6]/Math.sqrt(q),pose[6]*q,pose[6]/Math.sqrt(q));act.updateMatrixWorld()
  // eyes on the pointer, or on something worth looking at
  let ly=0,lp=0;const ex=i===8&&f>.18&&f<TF
  if(now-ptr.seen<3500&&!ex){v3.copy(D.head.position).applyMatrix4(act.matrixWorld).project(cam);const dx=ptr.x/w*2-1-v3.x,dy=1-ptr.y/h*2-v3.y;ly=clamp(dx*1.5*Math.min(1,W/9)-pose[3]*rad*.8,-.95,.95);lp=clamp(-dy*.75,-.42,.45)}
  else if(!ex){ly=Math.sin(sec*.7)*.18-(pose[3]*rad)*.35;lp=Math.sin(sec*.53)*.06;if(i===LAST){lp=-.34}if(i===1&&f<.45){ly=-pose[3]*rad*.7;lp=.02}}
  LK.y+=(ly-LK.y)*.12;LK.p+=(lp-LK.p)*.12;const tilt=i===1&&f>.1&&f<.45?.24*ease(seg(f,.1,.2))*(1-seg(f,.4,.45)):0;D.look(LK.y,LK.p,tilt-B.vx*.012)
  const bl=(sec%4.1);D.blink(now-blinkT<260?1:bl<.13?Math.sin(bl/.13*Math.PI):0)
  act.updateMatrixWorld(true)
  // gobstopper
  const e8=i===8?ease(seg(f,.24,.4))*(1-ease(seg(f,.74,.83))):0
  if(i===8||i===7)D.slice();D.slices.visible=e8>0;D.body.visible=D.sq.visible=!(e8>0)
  if(e8>0){D.look(0,0,0);D.slice().forEach((r,k)=>{const gap=tall?1.18:1.16;r.position.y=r.mid+(k-2)*gap*e8+(k===4?-.25*e8:0);r.rotation.y=e8*Math.sin(sec*.5+k*1.3)*.22+(1-e8)*0;r.rotation.x=e8*.1*Math.sin(sec*.8+k);r.position.x=0})
    const tp=D.slice()[4];D.head.position.y=2.15+tp.position.y-tp.mid;D.head.rotation.set(tp.rotation.x,tp.rotation.y,0)}else D.head.position.y=2.15
  if(i===8)layers.forEach((el,k)=>{const r=D.slices.visible&&D.slices.children[4-k],on=e8>.55;if(el.on!==on){el.on=on;el.classList.toggle('now',on)}if(!r||!on)return
    const right=tall||k%2===0;v3.set(0,0,0).applyMatrix4(r.matrixWorld);const wx=v3.x+(right?1:-1)*(tall?1.05:(k===0?1.45:2.15))*pose[6]/.8*1.05;v3.x=wx;v3.project(cam);const X0=(v3.x+1)/2*w,Y0=(1-v3.y)/2*h
    el.style.transform=`translate(${right?X0:X0-el.offsetWidth}px,${Y0-el.offsetHeight/2}px)`;el.style.textAlign=right?'left':'right';if(tall)el.style.width=w-X0-14+'px'})
  if(i===1)says.forEach((el,k)=>el.classList.toggle('now',k?f>.5:f>.03&&f<.4))
  // letters
  words.forEach(o=>{const inc=o.sec===i+1&&f>TF,vis=(o.sec===i||inc)&&!(inc&&o.a);o.g.visible=vis;if(!vis)return
    o.side.value=inc?-1:(i<LAST&&f>TF?1:0);const n=o.L.length,A=o.a?seg(f,o.a,o.a+.13):1,Z=o.b?seg(f,o.b,o.b+.13):0
    if((o.a&&A<=0)||Z>=1){o.g.visible=false;return}
    o.L.forEach((l,k)=>{const d=k/n*.5,a=clamp((A-d)/.5),z=clamp((Z-d)/.5),fall=(1-bounce(a))*11-z*z*14,fr=o.stand?0:1
      l.k.position.set(l.hx,l.hy+fall+l.y*.35+fr*Math.sin(sec*1.5+l.ph)*.07,l.hz+z*2);l.k.rotation.set(z*1.6+l.y*.12,(1-a)*1.5,fr*Math.sin(sec*1.1+l.ph)*.025+l.y*.05*(k%2?1:-1)+z*(k%2?.7:-.7));l.k.scale.set(l.sx*(1-l.y*.05),l.sy*(1+l.y*.12),Math.max(1.6,l.sy*.9))})})
  // hats
  hats.forEach(o=>{o.visible=false;o.at=-1})
  const n0=i-2
  if(i>=2&&i<=7||(i===1&&f>TF)){
    if(n0>=0&&n0<6){const off=f>TF?fl*fl*9:0;putHat(hats[n0],1,off+(1-bounce(seg(f,0,.16)))*7*(f<.16?1:0),f>TF?fl*4:(1-seg(f,0,.1))*1.2)}
    const k=n0;const landed=f>.06&&f<TF;if(landed&&!hatSeen[k]&&k>=0){hatSeen[k]=1;B.sv-=7;squeak(.5,1+k*.07)}if(!landed)hatSeen[k]=0}
  if(i===10||(i===9&&f>TF)){const inT=i===10;hats.forEach((o,k)=>{
      const drp=inT?1-bounce(clamp((now-wornAt)/650)):0
      if(inT&&(worn===k||worn===6)){let st=0;if(worn===6){const hgt=[0,1.0,2.3,3.3,3.55,5.1];st=[0,.92,3.25,2.1,4.2,5.4][k];const order=[0,1,5,2,3,4];st=[0,.95,1.55,2.1,2.9,4.55][order.indexOf(k)];if(k===1)o.q.children[0].rotation.y=.4}
        putHat(o,1,drp*6*(1-(f>TF?0:0))+(f>TF?fl*fl*9:0),(worn===6?Math.sin(sec*1.4+k)*.05:0)+(f>TF?fl*3:0),worn===6?st*.8:0,worn===6?.8:1)}
      else{const u=tall?(k%3-1)*.62:[-.92,-.6,-.31,.31,.6,.92][k],show=inT?1:1,z=tall?(k<3?3.2:-1.6):(Math.abs(u)<.5?2.7:2.2);o.position.set(u*W/2,(tall?.12:.18)+(tall&&k>=3?2.1:0)+Math.abs(Math.sin(sec*2+k))*.05+(f>TF?0:0)-(k===3?-.3:.1),z);o.rotation.set(.12,Math.sin(sec*.6+k)*.3,0);o.scale.setScalar((tall?.36:.62)*show);o.visible=inT||U.lv.value>.45;o.at=-1}})}
  if(hats[1].visible)hats[1].q.pom.position.x=1.82+Math.sin(sec*2.2)*.06-B.vr*.02
  hats[4].q.crown.scale.y=i===6?lerp(1,.16,ease(seg(f,.34,.44))-ease(seg(f,.62,.7)))+Math.max(0,B.sq-1)*.6:1
  // props
  for(const k in P){const on=+k===i||(+k===i+1&&f>TF+.02);P[k].visible=on;if(!on)continue;const o=P[k],inc=+k===i+1,l=inc?-seg(f,TF+.02,1)*0:f,d=inc?1:0,ab=(inc?(1-out(seg(f,.88,1)))*8:0)-(!inc&&f>TF?fl*fl*0:0),up=!inc&&f>TF?fl*fl*10:0,k2=tall?.6:1;let x,y=0,z=-.6
    if(k==2){x=tall?-.3:.74;y=tall?1.5:0;o.rotation.y=-.3;o.spin.rotation.z=-l*5-sec*.12;z=-1.4;o.scale.setScalar(tall?.62:1.02)}
    if(k==3){x=pose[0];y=tall?1.18:0;z=pose[2];o.scale.setScalar(tall?.6:.87);o.rotation.y=.12}
    if(k==4){x=tall?.5:.79;y=tall?1.5:0;z=-.2;o.rotation.y=-.35;o.needle.rotation.z=-sec*.9-l*9;o.scale.setScalar(tall?.52:1)}
    if(k==5){x=tall?.5:.77;y=tall?1.5:0;z=-.3;o.rotation.y=-.35;o.scale.setScalar(tall?.56:1.05);const r=Math.sin(sec*.9)>0?1:0;o.hand.rotation.z=r*Math.sin(sec*42)*.05;o.hand.position.y=2+r*Math.abs(Math.sin(sec*21))*.12}
    if(k==6){x=0;const c=ease(seg(l,.34,.46));o.scale.setScalar(tall?.62:.95);o.links.forEach((q,j)=>{const sp=1.12*(1-c);q.position.set((tall?(j-3)*sp*.82:(-j)*sp)*1,(tall?1.6:.62)+Math.sin(sec*1.3+j*.8)*.1*(1-c)+(tall?0:0),0);q.scale.setScalar(j===3||(!tall&&j===0)?1+c*.5:c>.93?.0001:1);if(!tall&&j===3&&c>.93)q.scale.setScalar(.0001)});x=tall?0:.87;y=tall?.05:0;z=tall?2.2:2.4;o.rotation.z=0}
    if(k==7){x=0;o.a.position.set((tall?.62:.84)*W/2,(tall?1.6:.1)+Math.abs(Math.sin(sec*1.6))*.12,-.4);o.b.position.set((tall?-.66:.06)*W/2,(tall?1.8:.1)+Math.abs(Math.sin(sec*1.9))*.1,tall?.4:1.6);o.a.rotation.set(0,-.5,Math.sin(sec*1.6)*.1);o.b.rotation.set(0,.6,Math.sin(sec*1.9)*.1);o.a.scale.setScalar(tall?.42:.85);o.b.scale.setScalar(tall?.3:.5)}
    o.position.set(x*W/2,y+ab+up,z)}
  plan.visible=(i===4&&f<=TF+.1)||(i===3&&U.lv.value>.35);if(plan.visible){const z=tall?6.5:15;plan.scale.set(z*(tall?1:1.15),z,1);plan.position.set((tall?0:.3)*W/2,tall?1.42:.01,tall?0:-.4);plan.material.opacity=(i===4?1-seg(f,TF,.9):seg(U.lv.value,.35,.6))*.9}
  floor.position.y=lerp(floor.position.y,tall?[0,0,1.5,1.2,1.42,1.5,1.5,1.5,.0,0,.3,1][cur]*1:.004,.25)+.0005
  // bath
  const tb=i===9||(i===8&&f>TF);water.visible=bath&&!tall||bath;toys.forEach((o,k)=>{o.visible=tb&&(i===9||U.lv.value>.4);rings[k].visible=o.visible;if(!o.visible)return
    o.v=(o.v||0)+(-(o.ky||0)*40-(o.v||0)*3)*.016;o.ky=(o.ky||0)+o.v*.016
    const x=(tall?[-.62,0,.62,-.36,.4][k]:[-.8,-.42,-.0,.42,.82][k])*W/2*(tall?1:1.0),z=tall?[1,-1.6,1,4.2,4.2][k]:[1.2,.4,1.2,.4,1.2][k],y=[.95,-.35,.95,.75,.45][k];const r=tall?.56:1.12
    o.scale.setScalar(r);o.position.set(x,(tall?1.6:0)+y*r+Math.sin(sec*1.5+k*2)*.1*r+o.ky,z);o.rotation.set(Math.sin(sec*1.1+k)*.08,Math.sin(sec*.5+k*1.4)*.4,Math.sin(sec*1.3+k)*.1+o.ky*.3)
    if(k===2)o.o.t.forEach((q,j)=>{const g=1+.22*(.5+.5*Math.sin(sec*1.2));q.position.copy(q.home).multiplyScalar(g);q.rotation.z=.12*Math.sin(sec+j)*(g-1)*4})
    rings[k].position.set(x,(tall?1.6:0)+.02,z);rings[k].scale.setScalar(4.3*r)
    if(!tall&&i===9){v3.set(x,0,z+1.1);v3.project(cam);items[k].style.transform=`translate(${(v3.x+1)/2*w-items[k].offsetWidth/2}px,${(1-v3.y)/2*h+6}px)`}else if(tall&&items[k].style.transform)items[k].style.transform=''})
  water.position.y=tall?1.6:0;if(bath&&tall)act.position.y+=1.6
  rings[5].visible=bath&&tb;if(rings[5].visible){rings[5].position.set(act.position.x,water.position.y+.02,act.position.z);rings[5].scale.setScalar(5.6*pose[6])}rings[6].visible=false
  // the empty hat
  ghost.visible=i===LAST||(i===LAST-1&&U.lv.value>.55);if(ghost.visible){D.hatSpot.updateWorldMatrix(true,false);D.hatSpot.getWorldPosition(ghost.position);ghost.position.y+=(1.5+Math.sin(sec*1.8)*.13)*pose[6];ghost.scale.setScalar(pose[6]);ghost.rotation.set(0,-.25+Math.sin(sec*.9)*.2,Math.sin(sec*1.3)*.06)}
  if(kids){kids.count=bs.length;bs.forEach((b,k)=>kids.setMatrixAt(k,mt.compose(b.p,b.q,sc.setScalar(.34))));kids.instanceMatrix.needsUpdate=true}
  gl.render(scene,cam)
}
let run=true
function loop(t){if(!run)return;requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||.016);
  if(t-last<200&&last){if(t-last>24){if(++slow>70&&dpr>1){dpr=Math.max(1,dpr-.25);slow=0;gl.setPixelRatio(Math.min(devicePixelRatio||1,dpr));gl.setSize(w,h,false);U.ph.value=gl.domElement.height}}else slow=Math.max(0,slow-1)}last=t
  const y=sAt(scrollY);s=Math.abs(y-s)>1.6?y:s+(y-s)*(1-Math.exp(-dt*11));if(Math.abs(y-s)<.0004)s=y
  const n=dt>.02?Math.ceil(dt/.0084):2;for(let k=0;k<n;k++)step(dt/n)
  frame(t)}
document.addEventListener('visibilitychange',()=>{run=!document.hidden;if(run){last=0;requestAnimationFrame(loop)}})
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(size,60)});addEventListener('load',measure)
$('#gl').addEventListener('webglcontextlost',e=>{e.preventDefault();run=false;let again=false;try{again=!sessionStorage.gl;sessionStorage.gl=1}catch(e){}again?location.reload():location.search='?still'})
size();poseAt(0);wear(4);wornAt=-9e3
if(location.hash){const i=secs.findIndex(q=>'#'+q.id===location.hash);if(i>0){goto(i,.2);s=sAt(scrollY)}}else s=sAt(scrollY)
frame(performance.now());requestAnimationFrame(loop)
// anything first shown mid-scroll is compiled while the visitor is still reading the hero
const warm=()=>{D.slice();const v=[];scene.traverse(o=>{if(!o.visible){v.push(o);o.visible=true}});gl.compile(scene,cam);scene.traverse(o=>{const m=o.material?.map;m&&gl.initTexture(m)});v.forEach(o=>o.visible=false)};(window.requestIdleCallback||setTimeout)(warm,{timeout:1500})
if(/[?&]dev/.test(location.search))window.__d={goto,set:v=>{const i=Math.min(LAST,Math.floor(v));goto(i,v-i);s=v},cap(v){s=v;frame(performance.now());return gl.domElement.toDataURL()},gl,wear,scene,sz:()=>[tops,lens]}
}
