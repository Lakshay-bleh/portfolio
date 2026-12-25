import * as T from 'three'
import {duck,beak,mesh,smax} from './sdf.js'
export const PIV=new T.Vector3(0,2.15,.35)
export const LAYERS=[['#ff7a1f',0,.55],['#19a974',.55,1.1],['#2f6bff',1.1,1.65],['#ff5fa8',1.65,2.25],['#e5172f',2.25,5]]
const YEL='#ffcb00'
export function makeDuck(rich){
  const U={uR:{value:new T.Matrix3()},uP:{value:PIV}}
  const M=(o)=>rich?new T.MeshPhysicalMaterial({roughness:.34,clearcoat:.75,clearcoatRoughness:.16,...o}):new T.MeshStandardMaterial({roughness:.27,...o})
  const DECL='uniform mat3 uR;uniform vec3 uP;float neck(vec3 p){return smoothstep(1.7,2.45,p.y)*smoothstep(-1.5,-.6,p.z);}\n'
  const bend=m=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=DECL+s.vertexShader
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nfloat nk=neck(position);objectNormal=normalize(mix(objectNormal,uR*objectNormal,nk));')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat nq=neck(position);transformed=mix(transformed,uR*(transformed-uP)+uP,nq);')};return m}
  const g=new T.Group(),geo=mesh(duck,[-1.95,-.15,-2.7],[1.95,4.3,2],rich?.085:.11)
  const skin=bend(M({color:YEL,emissive:'#ff9d00',emissiveIntensity:.1})),body=new T.Mesh(geo,skin);body.castShadow=body.receiveShadow=true
  body.customDepthMaterial=bend(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))
  g.add(body)
  // head: rigid parts ride the same rotation as the bent skin
  const head=new T.Group();head.position.copy(PIV);g.add(head)
  const inn=new T.Group();inn.position.copy(PIV).negate();head.add(inn)
  const bk=new T.Mesh(mesh(beak,[-.85,2.3,.7],[.85,3.3,2.5],.05),M({color:'#ff5a0f',roughness:.4}));bk.castShadow=bk.receiveShadow=true;inn.add(bk)
  const eyes=[-1,1].map(s=>{const e=new T.Group(),n=new T.Vector3(s*.5,.3,.82).normalize(),c=new T.Vector3(0,3.02,.5);e.position.copy(c).addScaledVector(n,1.055);e.lookAt(e.position.clone().add(n))
    const b=new T.Mesh(new T.SphereGeometry(1,24,18),new T.MeshStandardMaterial({color:'#17110c',roughness:.12}));b.scale.set(.2,.27,.09)
    const h=new T.Mesh(new T.SphereGeometry(1,12,10),new T.MeshBasicMaterial({color:'#fff'}));h.scale.set(.065,.085,.03);h.position.set(-.06,.1,.08)
    e.add(b,h);inn.add(e);return e})
  const sq=new T.Mesh(new T.CylinderGeometry(.24,.24,.04,24),new T.MeshStandardMaterial({color:'#cfd4d8',metalness:.9,roughness:.3}));sq.position.set(0,.02,.1);g.add(sq)
  // hats sit in here: origin = centre of the skull
  const hatSpot=new T.Group();hatSpot.position.set(0,3.02,.5);inn.add(hatSpot)
  // the same duck, cut like a gobstopper
  const slices=new T.Group();slices.visible=false;g.add(slices)
  let cut=null
  const slice=one=>{cut??=[];if(cut.length===5)return one?false:cut
    do{const i=cut.length,[col,a,b]=LAYERS[i];cut.push((()=>{
      const top=i===4,bot=i===0,f=(x,y,z)=>{let d=duck(x,y,z);if(!top)d=smax(d,y-b+.008,.05);if(!bot)d=smax(d,a+.008-y,.05);return d}
      const c=rich?.06:.085,G=mesh(f,[-1.95,Math.max(-.15,a-.12),-2.7],[1.95,Math.min(4.3,b+.12),2],c,(x,y,z,ny)=>[duck(x,y,z),Math.abs(ny)>.75&&((!top&&y>b-.06)||(!bot&&y<a+.06))?1:0])
      const m=M({color:'#fff',emissive:'#ff9d00',emissiveIntensity:.05}),uc={value:new T.Color(col)},uy={value:new T.Color(YEL)}
      m.onBeforeCompile=s=>{s.uniforms.uC=uc;s.uniforms.uY=uy
        s.vertexShader='attribute vec2 cap;varying vec2 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=cap;')
        s.fragmentShader='varying vec2 vC;uniform vec3 uC,uY;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          {float d=-vC.x,w=fwidth(d)+.004;vec3 c=uY;
          c=mix(c,vec3(1.),smoothstep(.13-w,.13+w,d));c=mix(c,uC,smoothstep(.24-w,.24+w,d));
          c=mix(c,vec3(1.),smoothstep(.52-w,.52+w,d));c=mix(c,uC,smoothstep(.6-w,.6+w,d));
          c=mix(c,uY,smoothstep(.88-w,.88+w,d));
          diffuseColor.rgb=mix(uY,c,smoothstep(.45,.55,vC.y));}`)}
      const o=new T.Mesh(G,m);o.castShadow=o.receiveShadow=true;const r=new T.Group();r.mid=(a+Math.min(b,3.2))/2;o.position.y=-r.mid;r.position.y=r.mid;r.add(o);slices.add(r);r.anchor=new T.Vector3(1.3,0,.2);return r})())}while(!one&&cut.length<5)
    return one||cut}
  const e=new T.Euler(),m4=new T.Matrix4()
  return {g,body,head,inn,eyes,hatSpot,slices,slice,sq,
    look(yaw,pitch,tilt){e.set(pitch,yaw,tilt,'YXZ');head.rotation.copy(e);m4.makeRotationFromEuler(e);U.uR.value.setFromMatrix4(m4)},
    blink(k){eyes.forEach(q=>q.scale.y=Math.max(.08,1-k))}}
}
export const babyGeo=()=>{const c=(g,col)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),q=new T.Color(col);for(let i=0;i<n;i++)q.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
  const a=c(mesh(duck,[-1.95,-.2,-2.7],[1.95,4.3,2],.23),YEL),b=c(mesh(beak,[-.85,2.3,.7],[.85,3.3,2.5],.13),'#ff5a0f'),P=[a,b]
  ;[-1,1].forEach(s=>{const n=new T.Vector3(s*.5,.3,.82).normalize(),e=new T.SphereGeometry(.2,8,6);e.translate(n.x*1.0,3.02+n.y*1.0,.5+n.z*1.0);P.push(c(e,'#17110c'))})
  const pos=[],nor=[],col=[],idx=[];let o=0;P.forEach(g=>{pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);col.push(...g.attributes.color.array);idx.push(...[...g.index.array].map(i=>i+o));o+=g.attributes.position.count})
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('normal',new T.Float32BufferAttribute(nor,3));G.setAttribute('color',new T.Float32BufferAttribute(col,3));G.setIndex(idx);G.translate(0,-1.7,0);return G}
