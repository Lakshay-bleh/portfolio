import * as T from 'three'
import GL from './glyphs.json'
import {makeDuck,babyGeo} from './duck.js'
import * as X from './things.js'

const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],root=document.documentElement
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,seg=(x,a,b)=>clamp((x-a)/(b-a)),ease=t=>t*t*(3-2*t),out=t=>1-(1-t)**3,rad=Math.PI/180
const bounce=t=>{const n=7.5625,d=2.75;return t<1/d?n*t*t:t<2/d?n*(t-=1.5/d)*t+.75:t<2.5/d?n*(t-=2.25/d)*t+.9375:n*(t-=2.625/d)*t+.984375}
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches&&!/[?&]3d/.test(location.search),still=calm||/[?&]still/.test(location.search)
const secs=$$('main section'),WORLD=secs.map(e=>{const c=e.style;return{bg:new T.Color(c.getPropertyValue('--bg')),ink:c.getPropertyValue('--ink'),big:c.getPropertyValue('--big')}})
let gl;if(!still)try{gl=new T.WebGLRenderer({canvas:$('#gl'),antialias:true,powerPreference:'high-performance'})}catch(e){}
if(gl){root.classList.add('live');Promise.race([Promise.all([document.fonts.load('40px Bagel'),document.fonts.load('700 17px Gabarito')]),new Promise(r=>setTimeout(r,1500))]).then(start)}
else{if(still){$$('.fun').forEach(a=>a.hidden=false)}[0,2,3,4,5,6,7,8,9,10,12].forEach(i=>{const m=new Image();m.src=`still/${i}.webp`;m.alt='';m.className='pic';m.onerror=()=>m.remove();secs[i].append(m)})}

function start(){
const coarse=matchMedia('(pointer: coarse)').matches,LAST=secs.length-1
let dpr=coarse?1.5:1.75
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.toneMapping=T.NeutralToneMapping
const scene=new T.Scene(),FOV=24,DIST=5/Math.tan(FOV/2*rad),cam=new T.PerspectiveCamera(FOV,1,4,90),AIM=new T.Vector3(0,3.3,0)
const LEN=secs.map(e=>+e.dataset.h),TFs=LEN.map((l,i)=>i<LAST?1-.38/l:2) // the last .38 screens of every beat is the flood into the next
let W=16,tall=false,w=1,h=1,nav=60,mx=30

{const s=new T.Scene(),q=(c,i,x,y,z,a,b)=>{const m=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
 s.background=new T.Color('#9a938d');q('#fff',10,-5,8,6,4.5,4.5);q('#fff',4,8,3,2,1.2,8);q('#fff',2,0,10,0,10,8);q('#ffe9d0',1.6,0,-8,2,14,14);q('#fff',2.6,-9,1,-5,2,9)
 const pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(s,.02).texture;scene.environmentIntensity=.78;pm.dispose()}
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
  const m=new T.MeshStandardMaterial({color:WORLD[sec].big,roughness:.62,emissive:WORLD[sec].big,emissiveIntensity:.2}),side={value:0}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{lv:U.lv,t:U.t,asp:U.asp,ph:U.ph,side});s.fragmentShader=WAVE+'uniform float side;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{vec2 q=scr();float f=q.y-surf(q.x);if(side*f<0.)discard;}')}
  const g=new T.Group();g.visible=false;scene.add(g);const L=[];lines.forEach((t,li)=>[...t].forEach((c,i)=>{if(c===' ')return;const k=new T.Mesh(glyph(c),m);k.castShadow=!o.flat;k.receiveShadow=true;g.add(k);L.push({k,li,i,c,y:0,v:0,ph:L.length*1.3})}))
  words.push({sec,lines,g,L,side,...o})}
/* a title gets a box in pixels (below the nav, inside the margins); the letters are sized to it at whatever depth they stand */
const setCam=deg=>{const p=deg*rad;cam.position.set(0,AIM.y+Math.sin(p)*DIST,Math.cos(p)*DIST);cam.lookAt(AIM);cam.updateMatrixWorld()}
const hit=(px,py,z)=>{v2.set(px/w*2-1,1-py/h*2);ray.setFromCamera(v2,cam);const r=ray.ray;return r.origin.clone().addScaledVector(r.direction,(z-r.origin.z)/r.direction.z)}
const lay=()=>words.forEach(q=>{const o=q.box(tall),z=o.z??-2.6,H=innerHeight,top=nav+4,sh=H-top;setCam(o.cam??9)
  const a=hit(mx,top+o.y0*sh,z),b=hit(w-mx,top+o.y0*sh,z),c=hit(mx,top+o.y1*sh,z),L0=Math.max(a.x,c.x)+.12,R0=-L0,T0=a.y-.22,B0=q.stand?0:c.y,n=o.row?1:q.lines.length,gap=.07,hh=(T0-B0)/(n+gap*(n-1))
  q.lines.forEach((t,li)=>{const f=o.w?.[li]??1,al=o.al?.[li]??0,y=o.row?B0:T0-hh-li*hh*(1+gap),wd=(R0-L0)*f,tw=[...t].reduce((a,c)=>a+(c===' '?.32:GL[c].w),0),sx=Math.min(wd/tw,hh*(tall?1.1:1.42)),full=sx*tw;let cx=al<0?L0:al>0?R0-full:-full/2
  ;[...t].forEach((c,i)=>{const gw=(c===' '?.32:GL[c].w)*sx,l=q.L.find(l=>l.li===li&&l.i===i);if(l){l.hx=cx+gw/2;l.hy=y;l.hz=z;l.sx=sx;l.sy=hh}cx+=gw})})})
word(0,['LAKSHAY','JAIN'],{stand:1,box:t=>t?{y0:0,y1:.5,cam:9}:{y0:.01,y1:.8,w:[1,.56],al:[-1,-1]}})
word(1,['TELL','THE DUCK'],{b:.4,box:t=>t?{y0:0,y1:.29}:{y0:.0,y1:.56,w:[.5,.62],al:[-1,-1]}})
word(1,['THEN I','BUILD IT'],{a:.42,box:t=>t?{y0:0,y1:.29}:{y0:.0,y1:.56,w:[.6,.62],al:[1,1]}})
;[[2,'CAPTAIN',10],[3,'NIGHT SHIFT',11],[4,'SITE VISIT',17],[5,'ON CALL',10],[6,'MAGICIAN',10],[7,'EXTRA EXTRA',10]].forEach(([s,t,c])=>word(s,[t],{flat:1,box:t=>t?{y0:0,y1:.15,z:-4,cam:s===4?16:10}:{y0:0,y1:.29,z:-5,cam:c}}))
word(8,['FULL STACK'],{flat:1,box:t=>t?{y0:0,y1:.14,z:-5,cam:14}:{y0:0,y1:.29,z:-6,cam:18}})
word(9,['BATH TOYS'],{flat:1,box:t=>t?{y0:0,y1:.14,z:-8,cam:26}:{y0:0,y1:.27,z:-10,cam:17}})
word(10,['SHOW OFFS'],{flat:1,box:t=>t?{y0:0,y1:.13,z:-4,cam:9}:{y0:0,y1:.29,z:-5,cam:9}})
word(11,['YOUR','TURN'],{box:t=>t?{y0:0,y1:.26,z:-4,cam:8}:{y0:.16,y1:.74,z:-4,w:[.34,.34],al:[-1,1],row:1}})
word(12,['YOUR HAT','HERE'],{flat:1,box:t=>t?{y0:0,y1:.27,cam:8}:{y0:0,y1:innerHeight<480?.42:.52,w:[.64,.6],al:[-1,-1]}})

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
/* splash: drops thrown up as the water passes the duck, scrubbed with the scroll */
const DR=26,drops=new T.InstancedMesh(new T.SphereGeometry(1,12,9),new T.MeshStandardMaterial({roughness:.25}),DR),dv=[...Array(DR)].map((_,k)=>{const a=k*2.4;return[Math.cos(a)*(2+k%5),7+(k*7)%6,Math.sin(a)*2.2,.09+(k%4)*.05]});drops.castShadow=true;drops.frustumCulled=false;drops.visible=false;scene.add(drops)
/* more ducks */
const MAX=coarse?24:44,BR=.62;let kids=null;const bs=[]

/* poses: scroll, x as a share of half the width, y, z, yaw, pitch, roll, scale, camera pitch */
let KF=[]
const JOB=(x,y,z,a,b,sc,c)=>[[0,x,y,z,a,0,0,sc,c],[1,x,y,z,b,0,0,sc,c]]
const poses=()=>(tall?[
 [[0,.05,0,.6,-24,0,0,.78,9],[1,.05,0,.6,-10,0,0,.78,9]],
 [[0,0,.6,2,-16,8,0,.86,9],[.38,0,.6,2,14,8,0,.86,9],[.58,0,.9,0,-24,0,0,.86,9],[1,0,.9,0,-14,0,0,.86,9]],
 JOB(.12,1.9,0,-20,16,.62,10),JOB(0,2.6,0,28,-8,.5,10),JOB(-.32,1.9,0,22,50,.58,16),JOB(-.3,1.9,0,30,8,.6,10),JOB(0,2.1,0,-30,24,.6,10),JOB(.05,2.0,0,28,-24,.6,10),
 [[0,-.38,1.6,0,-34,4,0,.6,14],[.12,-.38,1.6,0,-34,4,0,.6,14],[1,-.38,1.6,0,24,4,0,.6,14]],
 JOB(-.42,1.95,-.4,50,30,.5,26),JOB(.5,-1.35,1,-30,10,.42,9),JOB(0,2.1,0,-20,-20,.6,8),[[0,.0,1.9,0,-20,-4,0,.52,8],[1,.0,1.9,0,-20,-4,0,.52,8]]
]:[
 [[0,.52,0,.7,-30,0,0,1.14,9],[1,.5,0,.7,-12,0,0,1.14,9]],
 [[0,.56,-.1,3.4,-30,4,3,1.2,9],[.38,.56,-.1,3.4,-16,4,-3,1.2,9],[.58,-.5,0,.5,32,0,0,1.22,9],[1,-.48,0,.5,22,0,0,1.22,9]],
 JOB(.24,0,.6,-34,6,.98,10),JOB(.46,1.55,.4,-44,-12,.8,11),JOB(.24,0,.6,-30,30,.9,17),JOB(.22,0,.6,-36,8,.96,10),JOB(.47,0,.2,-40,14,.9,10),JOB(.44,0,.4,-42,0,.98,10),
 [[0,0,.25,0,-34,4,0,.86,18],[.12,0,.25,0,-34,4,0,.86,18],[1,0,.25,0,28,4,0,.86,18]],
 JOB(.1,-.45,-.8,62,40,.95,17),JOB(.56,1.62,0,-34,-8,.74,9),JOB(0,innerHeight<480?1.5:0,0,-22,-22,innerHeight<480?.8:1.0,9),[[0,.5,0,.6,-28,-7,0,.94,9],[1,.5,0,.6,-28,-7,0,.94,9]]
]).flatMap((a,i)=>a.map(k=>[i+k[0]*Math.min(1,TFs[i]),...k.slice(1)]))
const pose=new Array(8);function poseAt(v){let i=0;while(i<KF.length-2&&v>=KF[i+1][0])i++;const a=KF[i],b=KF[i+1],r=seg(v,a[0],b[0]),t=ease(r);for(let j=0;j<8;j++)pose[j]=lerp(a[j+1],b[j+1],t);const far=Math.abs(a[1]-b[1])*W/2+Math.abs(a[3]-b[3])*.35;const turn=Math.floor(a[0])!==Math.floor(b[0])&&b[0]%1===0;pose.hop=!turn&&far>.9?Math.sin(r*Math.PI)*Math.min(2.2,far*.35):0;pose.hopR=r}

/* size + scroll */
let tops=[],lens=[]
secs.forEach((e,i)=>{e.style.height=`calc(${e.dataset.h} * 100lvh${i<LAST?'':' + 100lvh'})`})
function size(){w=innerWidth;h=$('#gl').clientHeight||innerHeight;gl.setPixelRatio(Math.min(devicePixelRatio||1,dpr));gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();W=10*w/h;tall=w/h<.85;nav=$('header').offsetHeight;mx=parseFloat(getComputedStyle($('header')).paddingLeft)
  U.ph.value=gl.domElement.height;U.asp.value=w/h;const c=sun.shadow.camera,sx=Math.max(6,W/2+3.5);Object.assign(c,{left:-sx,right:sx,top:11,bottom:-9,near:1,far:50});c.updateProjectionMatrix();KF=poses();lay();measure()}
function measure(){tops=secs.map(e=>e.getBoundingClientRect().top+scrollY);lens=secs.map((e,i)=>i<LAST?tops[i+1]-tops[i]:Math.max(1,root.scrollHeight-innerHeight-tops[i]))}
const sAt=y=>{let i=0;while(i<LAST&&y>=tops[i+1]-.5)i++;return i+clamp((y-tops[i])/lens[i])}
const HOLD=secs.map((_,i)=>i===0?0:i===1?.3:i===LAST?1:.5),yOf=v=>{const i=Math.min(LAST,Math.floor(v));return tops[i]+lens[i]*(v-i)},spot=(i,u=HOLD[i])=>i+u*Math.min(1,TFs[i])
/* settle: only if the visitor stops in the middle of a flood, finish it for them; any input cancels */
let glide=null,idleT=0,dir=1,ly0=0,touching=false
const stopGlide=()=>{glide=null;clearTimeout(idleT)}
const glideTo=(y,ms)=>{glide={a:scrollY,b:y,t:performance.now(),ms}}
const goto=i=>{const y=yOf(spot(i)),d=Math.abs(y-scrollY);glideTo(y,Math.min(1500,500+d*.16))}
const settle=()=>{if(touching||glide||B.held)return;const v=sAt(scrollY),i=Math.floor(v),f=v-i,T0=TFs[i];let to=null
  if(i<LAST&&f>T0+.01){const k=(f-T0)/(1-T0);to=(dir>0?k>.12:k>.88)?i+1+.1*Math.min(1,TFs[i+1]):i+T0*.94}
  else if(i===1){const u=f/T0;if(u>.37&&u<.62)to=1+(dir>0?.68:.32)*T0}
  if(to!==null)glideTo(yOf(to),700)}
addEventListener('scroll',()=>{const y=scrollY;if(y!==ly0)dir=y>ly0?1:-1;ly0=y;if(!glide){clearTimeout(idleT);idleT=setTimeout(settle,170)}},{passive:true})
;['wheel','keydown','pointerdown'].forEach(k=>addEventListener(k,stopGlide,{passive:true}))
addEventListener('touchstart',()=>{touching=true;stopGlide()},{passive:true});['touchend','touchcancel'].forEach(k=>addEventListener(k,e=>{touching=e.touches.length>0;idleT=setTimeout(settle,260)},{passive:true}))
addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();const i=secs.findIndex(q=>'#'+q.id===a.getAttribute('href'));goto(i);$('#jump').classList.remove('open');$('#menu').setAttribute('aria-expanded',false);history.replaceState(null,'',a.getAttribute('href'))})
let s=0

const jl=$$('#jump a');$('#menu').onclick=()=>{const o=$('#jump').classList.toggle('open');$('#menu').setAttribute('aria-expanded',o)}
addEventListener('keydown',e=>{if(e.key==='Escape')$('#jump').classList.remove('open')})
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
const inToy=()=>s>=10.97&&s<11+TFs[11]
addEventListener('pointerdown',e=>{if(e.target.closest?.('a,button,input'))return;ptr.x=e.clientX;ptr.y=e.clientY;ptr.seen=now
  if(inToy()){v2.set(e.clientX/w*2-1,1-e.clientY/h*2);ray.setFromCamera(v2,cam);const k=hats.findIndex(o=>o.visible&&o.at<0&&ray.intersectObject(o,true).length);if(k>=0){wear(k);return}}
  if(s>=9&&s<9+TFs[9]){const k=toys.findIndex(o=>{v2.set(e.clientX/w*2-1,1-e.clientY/h*2);ray.setFromCamera(v2,cam);return ray.intersectObject(o,true).length});if(k>=0){toys[k].kick=1;toys[k].v=5;squeak(.5,.6+k*.15);return}}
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
const pan=$$('main .p');let jcur=-1;const layers=$$('.layers div'),items=$$('.toys li'),says=$$('.say');let hatSeen=[],ink='',shown=-1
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
    if(!toy&&bs.every(b=>b.p.y<-30||s<10||s>12.2))bs.length=0}
}
function frame(t,shot){
  now=t;const i=Math.min(LAST,Math.floor(s)),f=s-i,TF=TFs[i],sec=t/1000,fl=i<LAST?seg(f,TF,1):0,N=Math.min(LAST,i+1),u=i<LAST?seg(f,0,TF):f
  const lv=fl>0?lerp(-.1,1.12,fl):-1;U.t.value=sec;U.lv.value=lv;U.a.value.copy(WORLD[i].bg);U.b.value.copy(WORLD[N].bg);U.c.value.set(WORLD[N].big)
  const cur=fl>.5?N:i,lk=lv>1-nav/h/2?N:i;if(ink!==WORLD[lk].ink){ink=WORLD[lk].ink;root.style.setProperty('--hd',ink)}
  if(jcur!==cur){jcur=cur;jl.forEach((a,k)=>k===cur?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}
  // the words on the page are washed away by the same water
  const rise=fl>0&&fl<1;let edge='';if(rise){for(let k=0;k<=16;k++){const x=k/16*w/h;edge+=`,${(k/16*w).toFixed(0)}px ${((1-(lv+.022*Math.sin(x*5.2+sec*2.1)+.014*Math.sin(x*11+1.7-sec*3.1)+.05*Math.sin(x*1.9+sec*.9)*(1-Math.abs(lv-.5))))*h).toFixed(1)}px`}}
  secs.forEach((e,k)=>{const on=k===i&&fl<1||(k===N&&rise);if(e.on!==on){e.on=on;e.classList.toggle('on',on)}
    const cp=!rise||!on?'':k===i?`polygon(0 -99px,${w}px -99px${edge.split(',').slice(1).reverse().map(p=>','+p).join('')})`:`polygon(${edge.slice(1)},${w}px ${h+99}px,0 ${h+99}px)`;if(e.cp!==cp){e.cp=cp;pan[k].style.clipPath=cp}})
  sq.style.color=WORLD[i].ink
  poseAt(s)
  // camera
  setCam(pose[7])
  // duck
  const bath=(i===8&&lv>.4)||(i===9&&lv<.6),surge=Math.sin(fl*Math.PI),bob=bath?Math.sin(sec*1.7)*.09:0
  const roll=i%2&&fl>0&&i<LAST?ease(fl)*(i%4===1?-1:1)*Math.PI*2:0,R=pose[5]*rad+B.r+surge*.16*Math.sin(sec*3)+(bath?Math.sin(sec*1.3)*.05:0),ch=1.9*pose[6]
  act.position.set(pose[0]*W/2+B.x+Math.sin(roll)*ch,pose[1]+pose.hop+surge*(roll?2:1.7)+B.y+bob+ch-Math.cos(roll)*ch,pose[2]);act.rotation.set(pose[4]*rad,(pose[3]+B.spin)*rad,R+roll,'YXZ')
  const breathe=1+Math.sin(sec*2.3)*.008,land=pose.hop?1+Math.sin(pose.hopR*Math.PI)*.07:1,q=B.sq*breathe*land;act.scale.set(pose[6]/Math.sqrt(q),pose[6]*q,pose[6]/Math.sqrt(q));act.updateMatrixWorld()
  // eyes on the pointer, or on something worth looking at
  let ly=0,lp=0;const ex=i===8&&u>.05
  if(now-ptr.seen<3500&&!ex){v3.copy(D.head.position).applyMatrix4(act.matrixWorld).project(cam);const dx=ptr.x/w*2-1-v3.x,dy=1-ptr.y/h*2-v3.y;ly=clamp(dx*1.5*Math.min(1,W/9)-pose[3]*rad*.8,-.95,.95);lp=clamp(-dy*.75,-.42,.45)}
  else if(!ex){ly=Math.sin(sec*.7)*.18-(pose[3]*rad)*.35;lp=Math.sin(sec*.53)*.06;if(i===LAST){lp=-.34}if(i===1&&u<.45){ly=-pose[3]*rad*.7;lp=.02}}
  LK.y+=(ly-LK.y)*.12;LK.p+=(lp-LK.p)*.12;const tilt=i===1?.24*ease(seg(u,.05,.18))*(1-seg(u,.38,.46)):0;D.look(LK.y,LK.p,tilt-B.vx*.012)
  const bl=(sec%4.1);D.blink(now-blinkT<260?1:bl<.13?Math.sin(bl/.13*Math.PI):0)
  act.updateMatrixWorld(true)
  // gobstopper
  const e8=i===8?ease(seg(u,.1,.3))*(1-ease(seg(f,TF*.9,TF+(1-TF)*.3))):0
  if(i===8||i===7)D.slice();D.slices.visible=e8>0;D.body.visible=D.sq.visible=!(e8>0)
  if(e8>0){D.look(0,0,0);D.slice().forEach((r,k)=>{const gap=tall?1.3:.98;r.position.y=r.mid+(k-2)*gap*e8+(k===4?-.25*e8:0);r.rotation.y=e8*Math.sin(sec*.5+k*1.3)*.22+(1-e8)*0;r.rotation.x=e8*.1*Math.sin(sec*.8+k);r.position.x=0})
    const tp=D.slice()[4];D.head.position.y=2.15+tp.position.y-tp.mid;D.head.rotation.set(tp.rotation.x,tp.rotation.y,0)}else D.head.position.y=2.15
  floor.material.opacity=.34*(1-e8);
  if(i===8)layers.forEach((el,k)=>{const r=D.slices.visible&&D.slices.children[4-k],on=e8>.6;if(el.on!==on){el.on=on;el.classList.toggle('now',on)}if(!r||!on)return
    const right=tall||k%2===0;v3.set(0,0,0).applyMatrix4(r.matrixWorld);const wx=v3.x+(right?1:-1)*(tall?1.75:(k===0?1.75:2.35))*pose[6];v3.x=wx;v3.project(cam);const X0=(v3.x+1)/2*w,Y0=(1-v3.y)/2*h
    el.style.transform=`translate(${right?X0:X0-el.offsetWidth}px,${Math.max(Y0-el.offsetHeight/2,k?0:tall?0:nav+4+(innerHeight-nav)*.29+6)}px)`;el.style.textAlign=right?'left':'right';if(tall)el.style.width=w-X0-mx+'px'})
  if(i===1)says.forEach((el,k)=>el.classList.toggle('now',k?u>.5:u<.42))
  // letters
  words.forEach(o=>{const inc=o.sec===i+1&&fl>0,vis=(o.sec===i||inc)&&!(inc&&o.a);o.g.visible=vis;if(!vis||window.__bare){o.g.visible=false;return}
    o.side.value=inc?-1:(fl>0?1:0);const n=o.L.length,A=o.a?seg(u,o.a,o.a+.16):1,Z=o.b?seg(u,o.b,o.b+.14):0
    if((o.a&&(A<=0||o.sec!==i))||Z>=1){o.g.visible=false;return}
    o.L.forEach((l,k)=>{const d=k/n*.5,a=clamp((A-d)/.5),z=clamp((Z-d)/.5),fall=(1-bounce(a))*11-z*z*14,fr=o.stand?0:1
      l.k.position.set(l.hx,l.hy+fall+l.y*.35+fr*Math.sin(sec*1.5+l.ph)*.07,l.hz+z*2);l.k.rotation.set(z*1.6+l.y*.12,(1-a)*1.5,fr*Math.sin(sec*1.1+l.ph)*.025+l.y*.05*(k%2?1:-1)+z*(k%2?.7:-.7));l.k.scale.set(l.sx*(1-l.y*.05),l.sy*(1+l.y*.12),Math.max(1.6,l.sy*.9))})})
  // hats
  hats.forEach(o=>{o.visible=false;o.at=-1})
  const n0=i-2
  const wear1=(k,off,tw)=>putHat(hats[k],1,off,tw)
  if(n0>=0&&n0<6){const land=seg(u,-.001,.16);wear1(n0,fl>0?fl*fl*11:(1-bounce(land))*6,fl>0?fl*5:(1-land)*1.2)
    const landed=u>.06&&fl===0;if(landed&&!hatSeen[n0]){hatSeen[n0]=1;B.sv-=8;squeak(.5,1+n0*.07)}if(!landed)hatSeen[n0]=0}
  if(i>=1&&i<=6&&fl>.55){putHat(hats[i-1],1,6+(1-seg(fl,.55,1))*5,1.2)}
  if(i===11||(i===10&&fl>0)){const inT=i===11;hats.forEach((o,k)=>{
      const drp=inT?1-bounce(clamp((now-wornAt)/650)):0
      if(inT&&(worn===k||worn===6)){const st=worn===6?[0,3.95,.85,-.1,2.45,1.6][k]:0
        putHat(o,1,drp*6+fl*fl*9,(worn===6?Math.sin(sec*1.4+k)*.05:0)+fl*3,worn===6?st*(k===3?1:.62):0,worn===6?(k===3?.96:.66):1)}
      else{const hx=tall?(k%3-1)*.64:[-.8,-.53,-.31,.31,.53,.8][k],show=inT?1:1,z=tall?(k<3?1.8:-1.6):1.3;o.position.set(hx*W/2,(tall?(k<3?2.0:2.15):.18)+(tall&&k>=3?.1:0)+Math.abs(Math.sin(sec*2+k))*.05-(k===3?-.3:.1)-fl*fl*9,z);o.rotation.set(.12,Math.sin(sec*.6+k)*.3,0);o.scale.setScalar((tall?.34:.52)*show);o.visible=(inT||lv>.45)&&h>480;o.at=-1}})}
  if(hats[1].visible)hats[1].q.pom.position.x=1.82+Math.sin(sec*2.2)*.06-B.vr*.02
  hats[4].q.crown.scale.y=i===6?lerp(1,.16,ease(seg(u,.4,.52))-ease(seg(u,.86,.96)))+Math.max(0,B.sq-1)*.6:1
  // props
  for(const k in P){const on=+k===i||(+k===i+1&&fl>.35);P[k].visible=on;if(!on)continue;const o=P[k],inc=+k===i+1,l=inc?0:u,ab=inc?(1-out(seg(fl,.35,1)))*9:0,up=inc?0:fl*fl*11;let x,y=0,z=-.6
    if(k==2){x=tall?-.34:.7;y=tall?1.9:0;o.rotation.y=-.3;o.spin.rotation.z=-l*5-sec*.12;z=-1.4;o.scale.setScalar(tall?.5:.95)}
    if(k==3){x=pose[0];y=tall?1.65:0;z=pose[2];o.scale.setScalar(tall?.52:.83);o.rotation.y=.12}
    if(k==4){x=tall?.5:.72;y=tall?1.9:0;z=-.2;o.rotation.y=-.35;o.needle.rotation.z=-sec*.9-l*9;o.scale.setScalar(tall?.4:.88)}
    if(k==5){x=tall?.5:.72;y=tall?1.9:0;z=-.3;o.rotation.y=-.35;o.scale.setScalar(tall?.45:.92);const r=Math.sin(sec*.9)>0?1:0;o.hand.rotation.z=r*Math.sin(sec*42)*.05;o.hand.position.y=2+r*Math.abs(Math.sin(sec*21))*.12}
    if(k==6){const c=ease(seg(l,.34,.45)),n=5,g=tall?.5:.86,wd=tall?W*.72:Math.min(6.4,W*.36),r=tall?wd/2:W/2-.9;x=0;y=tall?1.75:0;z=tall?1.9:2.2;o.scale.setScalar(1);o.links.forEach((q,j)=>{q.visible=j<n;const home=r-.5*g-j*(wd-g)/(n-1),mid=tall?r-wd/2:r-1;q.position.set(lerp(home,mid,c),.55*g+.1+Math.sin(sec*1.3+j*.8)*.09*(1-c),0);q.scale.setScalar(j===2?g*(1+c*.35):Math.max(.0001,g*(1-c)))})}
    if(k==7){x=0;o.a.position.set((tall?.6:.76)*W/2,(tall?2:.1)+Math.abs(Math.sin(sec*1.6))*.12,-.4);o.b.position.set((tall?-.62:.12)*W/2,(tall?2:.1)+Math.abs(Math.sin(sec*1.9))*.1,tall?.4:1.6);o.a.rotation.set(0,-.5,Math.sin(sec*1.6)*.1);o.b.rotation.set(0,.6,Math.sin(sec*1.9)*.1);o.a.scale.setScalar(tall?.34:.8);o.b.scale.setScalar(tall?.28:.42)}
    o.position.set(x*W/2,y+ab+up,z)}
  plan.visible=(i===4&&fl<.4)||(i===3&&lv>.3);if(plan.visible){const pw=tall?W*.78:Math.min(W*.36,8);plan.scale.set(pw,tall?5:6.4,1);plan.position.set(tall?0:W/2-1.5-pw/2,(tall?1.86:.01),tall?-.6:-1);plan.material.opacity=(i===4?1-seg(fl,0,.35):seg(lv,.3,.6))*.9}
  floor.position.y=lerp(floor.position.y,tall?[0,.6,1.9,1.65,1.85,1.9,2.1,2,.2,0,-1.35,2.1,1.9][cur]:cur===10?1.62:.004,.25)+.0005
  // bath
  const tb=i===9||(i===8&&fl>0),pick=i===9?Math.min(4,Math.floor(seg(u,.02,1)*5)):0,wy=tall?2.1:0;water.visible=bath;water.position.y=wy
  if(pick!==shown||!items[0].t){shown=pick;items.forEach((e,k)=>{e.t=1;e.classList.toggle('now',k===pick)});toys[pick].v=5}
  toys.forEach((o,k)=>{o.visible=tb&&(i===9||lv>.35);rings[k].visible=o.visible;if(!o.visible){o.k=k===0?1:0;return}
    o.k??=0;o.k+=((k===pick?1:0)-o.k)*.09;const e=ease(clamp(o.k))
    o.v=(o.v||0)+(-(o.ky||0)*40-(o.v||0)*3)*.016;o.ky=(o.ky||0)+o.v*.016
    const x=lerp((tall?(k-2)*.4:-.06+k*.23)*W/2,(tall?.4:.66)*W/2,e),z=lerp(tall?-4.5:-11,tall?.6:.2,e),r=lerp(tall?.3:.66,tall?.64:1.28,e),y=[.95,-.35,.95,.75,.45][k]
    o.scale.setScalar(r);o.position.set(x,wy+y*r+Math.sin(sec*1.5+k*2)*.1*r+o.ky+Math.sin(e*Math.PI)*1.2-(i===9?fl*fl*14:0),z);o.rotation.set(Math.sin(sec*1.1+k)*.08,Math.sin(sec*.5+k*1.4)*.4-(tall?.1:.2)*e,Math.sin(sec*1.3+k)*.1+o.ky*.3)
    if(k===2)o.o.t.forEach((q,j)=>{const g=1+.22*(.5+.5*Math.sin(sec*1.2));q.position.copy(q.home).multiplyScalar(g);q.rotation.z=.12*Math.sin(sec+j)*(g-1)*4})
    rings[k].position.set(x,wy+.02,z);rings[k].scale.setScalar(4.2*r)})
  
  rings[5].visible=bath&&tb;if(rings[5].visible){rings[5].position.set(act.position.x,water.position.y+.02,act.position.z);rings[5].scale.setScalar(5.6*pose[6])}rings[6].visible=false
  // the empty hat
  ghost.visible=i===LAST||(i===LAST-1&&lv>.5);if(ghost.visible){D.hatSpot.updateWorldMatrix(true,false);D.hatSpot.getWorldPosition(ghost.position);ghost.position.y+=(1.5+Math.sin(sec*1.8)*.13)*pose[6];ghost.scale.setScalar(pose[6]);ghost.rotation.set(0,-.25+Math.sin(sec*.9)*.2,Math.sin(sec*1.3)*.06)}
  const st=(fl-.22)/.6;drops.visible=st>0&&st<1;if(drops.visible){drops.material.color.set(WORLD[N].big);dv.forEach((d,k)=>{const q=st*1.15;drops.setMatrixAt(k,mt.compose(v3.set(act.position.x+d[0]*q,pose[1]+.8+d[1]*q-11*q*q,pose[2]+1+d[2]*q),qa.identity(),sc.setScalar(d[3]*Math.min(1,(1-st)*4))))});drops.instanceMatrix.needsUpdate=true}
  if(kids){kids.count=bs.length;bs.forEach((b,k)=>kids.setMatrixAt(k,mt.compose(b.p,b.q,sc.setScalar(.34))));kids.instanceMatrix.needsUpdate=true}
  gl.render(scene,cam)
}
let run=true
function loop(t){if(!run)return;requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||.016);
  if(t-last<200&&last){if(t-last>24){if(++slow>70&&dpr>1){dpr=Math.max(1,dpr-.25);slow=0;gl.setPixelRatio(Math.min(devicePixelRatio||1,dpr));gl.setSize(w,h,false);U.ph.value=gl.domElement.height}}else slow=Math.max(0,slow-1)}last=t
  if(glide){const k=Math.min(1,(t-glide.t)/glide.ms);scrollTo(0,lerp(glide.a,glide.b,k*k*k*(k*(6*k-15)+10)));if(k===1)glide=null}
  const y=sAt(scrollY);s=s+(y-s)*(1-Math.exp(-dt*10));if(Math.abs(y-s)<.0004)s=y
  const n=dt>.02?Math.ceil(dt/.0084):2;for(let k=0;k<n;k++)step(dt/n)
  frame(t)}
document.addEventListener('visibilitychange',()=>{run=!document.hidden;if(run){last=0;requestAnimationFrame(loop)}})
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(size,60)});addEventListener('load',measure)
$('#gl').addEventListener('webglcontextlost',e=>{e.preventDefault();run=false;let again=false;try{again=!sessionStorage.gl;sessionStorage.gl=1}catch(e){}again?location.reload():location.search='?still'})
size();poseAt(0);wear(4);wornAt=-9e3
if(location.hash){const i=secs.findIndex(q=>'#'+q.id===location.hash);if(i>0)scrollTo(0,yOf(spot(i)))}s=sAt(scrollY)
frame(performance.now());requestAnimationFrame(loop)
// anything first shown mid-scroll is compiled while the visitor is still reading the hero
const warm=()=>{const v=[];scene.traverse(o=>{if(!o.visible){v.push(o);o.visible=true}});gl.compile(scene,cam);scene.traverse(o=>{const m=o.material?.map;m&&gl.initTexture(m)});v.forEach(o=>o.visible=false)};const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:900}):setTimeout(f,200),cutUp=()=>D.slice(true)?idle(cutUp):idle(warm);idle(cutUp)
if(/[?&]dev/.test(location.search))window.__d={wear,frame,set:v=>{glide=null;scrollTo(0,yOf(v));s=v},beats:()=>secs.flatMap((_,i)=>i===1?[spot(1,.3),spot(1,.8)]:i===9?[0,1,2,3,4].map(k=>spot(9,.12+k*.2)):[spot(i,i===LAST?1:Math.max(.5,HOLD[i]))]).map((v,i)=>i?v:0),
  bounds(){const bx=o=>{o.updateWorldMatrix(true,true);const r=[1e9,1e9,-1e9,-1e9],go=m=>{if(!m.visible)return;const p=m.geometry?.attributes.position;if(p&&m.scale.x>.01)for(let k=0;k<p.count;k+=p.count>900?5:1){v3.fromBufferAttribute(p,k).applyMatrix4(m.matrixWorld).project(cam);const x=(v3.x+1)/2*w,y=(1-v3.y)/2*h;r[0]=Math.min(r[0],x);r[1]=Math.min(r[1],y);r[2]=Math.max(r[2],x);r[3]=Math.max(r[3],y)}m.children.forEach(go)};go(o);return r.map(Math.round)}
    return{nav,title:words.filter(q=>q.g.visible).flatMap(q=>q.L.map(l=>[l.c,...bx(l.k)])),duck:D.slices.visible?bx(D.slices):bx(act),things:[...Object.entries(P),...hats.map((o,i)=>['hat'+i,o]),...toys.map((o,i)=>['toy'+i,o]),['plan',plan],['ghost',ghost]].filter(([k,o])=>o.visible).map(([k,o])=>[k,...bx(o)])}}}
}
