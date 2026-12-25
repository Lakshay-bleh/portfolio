// The duck is maths, not a download: distance functions, meshed in the browser with surface nets,
// then every vertex is slid onto the exact surface so a coarse grid still looks smooth.
import * as T from 'three'
const {sqrt,hypot,max,min,abs}=Math
export const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}
export const smax=(a,b,k)=>-smin(-a,-b,k)
const ell=(x,y,z,a,b,c)=>{const k0=hypot(x/a,y/b,z/c),k1=hypot(x/a/a,y/b/b,z/c/c);return k1<1e-6?-min(a,b,c):k0*(k0-1)/k1}
const cone=(x,y,z,ax,ay,az,bx,by,bz,ra,rb)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,px=x-ax,py=y-ay,pz=z-az;const t=min(1,max(0,(px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz)));return hypot(px-dx*t,py-dy*t,pz-dz*t)-(ra+(rb-ra)*t)}
export function duck(x,y,z){
  x=abs(x)
  let d=ell(x,y-1.2,z+.25,1.45,1.22,1.78)
  d=smin(d,cone(x*.72,y,z,0,1.45,-1.25,0,2.5,-2.2,.72,.1),.45)
  d=smin(d,ell(x,y-3.02,z-.5,1.12,1.05,1.08),.42)
  const w=smin(ell(x-1.24,y-1.42-(z+.3)*-.16,z+.25,.36,.62,.98),cone(x,y,z,1.3,1.5,-.8,1.5,2.05,-1.62,.34,.07),.22)
  d=smin(d,w,.1)
  return smax(d,.03-y,.28)
}
export function beak(x,y,z){
  const l=(z-1.5),up=ell(x,y-2.83-.2*l*l*(l>0?1:.2)-.02,z-1.58,.62-.0,.17,.66),lo=ell(x,y-2.63-.1*l*l,z-1.48,.47,.13,.52)
  return smin(up,lo,.05)
}
export function mesh(f,lo,hi,c,extra){
  const nx=Math.ceil((hi[0]-lo[0])/c)+1,ny=Math.ceil((hi[1]-lo[1])/c)+1,nz=Math.ceil((hi[2]-lo[2])/c)+1
  const g=new Float32Array(nx*ny*nz),id=new Int32Array(nx*ny*nz).fill(-1),at=(i,j,k)=>i+nx*(j+ny*k)
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[at(i,j,k)]=f(lo[0]+i*c,lo[1]+j*c,lo[2]+k*c)
  const P=[],I=[],C=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const b=at(i,j,k);let m=0;for(let q=0;q<8;q++)if(g[b+C[q]]<0)m|=1<<q
    if(!m||m===255)continue
    let x=0,y=0,z=0,n=0
    for(const [p,q] of E){if((m>>p&1)===(m>>q&1))continue;const u=g[b+C[p]],v=g[b+C[q]],t=u/(u-v);x+=(p&1)+((q&1)-(p&1))*t;y+=(p>>1&1)+((q>>1&1)-(p>>1&1))*t;z+=(p>>2)+((q>>2)-(p>>2))*t;n++}
    id[b]=P.length/3;P.push(lo[0]+(i+x/n)*c,lo[1]+(j+y/n)*c,lo[2]+(k+z/n)*c)
  }
  const quad=(a,b,c2,d,s)=>s?I.push(a,b,c2,a,c2,d):I.push(a,c2,b,a,d,c2)
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
    const b=at(i,j,k),s=g[b]<0
    if(s!==(g[b+1]<0))quad(id[b],id[b-nx],id[b-nx-nx*ny],id[b-nx*ny],s)
    if(s!==(g[b+nx]<0))quad(id[b],id[b-nx*ny],id[b-1-nx*ny],id[b-1],s)
    if(s!==(g[b+nx*ny]<0))quad(id[b],id[b-1],id[b-1-nx],id[b-nx],s)
  }
  const N=new Float32Array(P.length),e=.004,ex=extra?new Float32Array(P.length/3*2):null
  for(let q=0;q<P.length;q+=3){let x=P[q],y=P[q+1],z=P[q+2],a,b2,c3,l
    for(let r=0;r<3;r++){a=f(x+e,y,z)-f(x-e,y,z);b2=f(x,y+e,z)-f(x,y-e,z);c3=f(x,y,z+e)-f(x,y,z-e);l=hypot(a,b2,c3)||1;a/=l;b2/=l;c3/=l;if(r<2){const d=max(-c,min(c,f(x,y,z)));x-=a*d;y-=b2*d;z-=c3*d}}
    P[q]=x;P[q+1]=y;P[q+2]=z;N[q]=a;N[q+1]=b2;N[q+2]=c3;if(ex){const o=extra(x,y,z,b2);ex[q/3*2]=o[0];ex[q/3*2+1]=o[1]}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(N,3));if(ex)G.setAttribute('cap',new T.BufferAttribute(ex,2));G.setIndex(I);G.computeBoundingSphere();return G
}
