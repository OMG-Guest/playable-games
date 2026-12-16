import * as T from './vendor/three.module.js';
const U=new T.Vector3(0,1,0), V=(...v)=>new T.Vector3(...v), pi=Math.PI;
let seed=42621;
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const jitter=(a,b)=>a+(b-a)*rng(), pick=a=>a[Math.floor(rng()*a.length)], rot=(a,b,c)=>new T.Quaternion().setFromEuler(new T.Euler(a,b,c));
const box=new T.BoxGeometry(1,1,1),panel=new T.PlaneGeometry(1,1),rock=new T.DodecahedronGeometry(1,0),bolt=new T.CylinderGeometry(1,1,1,7),tube=new T.CylinderGeometry(1,1,1,12),sphere=new T.SphereGeometry(1,12,10);
class Batch{
 constructor(){this.pos=[];this.n=[];this.col=[];this.f=[];this.u=[];this.idx=[];}
 stamp(g,m,clr,x,y,z,w,h,d,q,atlas=-1){
  const p=g.attributes.position,ix=g.index,n=g.attributes.normal,uv=g.attributes.uv;
  const start=this.pos.length/3, v=V(), norm=V(),c=typeof clr==='number'?[((clr>>16)&255)/255,((clr>>8)&255)/255,(clr&255)/255]:clr;
  for(let j=0;j<p.count;j++){
   v.set(p.getX(j)*w,p.getY(j)*h,p.getZ(j)*d);
   norm.set(n.getX(j)/w,n.getY(j)/h,n.getZ(j)/d).normalize();
   if(q){v.applyQuaternion(q);norm.applyQuaternion(q);}
   this.pos.push(v.x+x,v.y+y,v.z+z);this.n.push(norm.x,norm.y,norm.z);this.col.push(c[0],c[1],c[2]);this.f.push(m);
   if(atlas>=0)this.u.push((atlas%2+.008+uv.getX(j)*.984)/2,1.-(Math.floor(atlas/2)+.008+(1-uv.getY(j))*.984)/4);
   else this.u.push(uv?uv.getX(j):0,uv?uv.getY(j):0);
  }
  const count=ix?ix.count:p.count;
  for(let i=0;i<count;i++)this.idx.push(start+(ix?ix.getX(i):i));
 }
 cube(...a){this.stamp(box,...a);}
 rod(m,c,x,y,z,X,Y,Z,r=.018,g=bolt){let delta=V(X-x,Y-y,Z-z);this.stamp(g,m,c,(X+x)*.5,(Y+y)*.5,(Z+z)*.5,r,delta.length(),r,new T.Quaternion().setFromUnitVectors(U,delta.normalize()));}
 finish(material){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('family',new T.Float32BufferAttribute(this.f,1));g.setAttribute('tint',new T.Float32BufferAttribute(this.col,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setIndex(this.idx);g.computeBoundingSphere();return new T.Mesh(g,material);}
}
export const signals=[
 {x:4.47,y:.88,z:-3.48,tag:'01',area:'Side room',line:'The operator • 08:12'},
 {x:.78,y:.78,z:-17.09,tag:'02',area:'Green chair',line:'The evacuation • 08:19'},
 {x:-3.73,y:4.43,z:-16.47,tag:'03',area:'Upper landing',line:'The last call • 08:24'}
];
export function architecture(scene,mat){
 seed=42621;
 const batch=new Batch(), ao=new Batch();
 const b=(...v)=>batch.cube(...v), rod=(...v)=>batch.rod(...v),patch=(...v)=>batch.stamp(...v);
 const cement=0xc1bbb0,tar=0x343234,bone=0xb0aaa0,frame=0x564a42,dust=0xb8b2a7;
 const mural=(id,x,y,z,width,angle=0,tilt=0)=>patch(panel,5,cement,x,y,z,width,width*.5,1,rot(0,angle,tilt),id);
 const shadow=(x,y,z,w,d,a=.6)=>ao.stamp(panel,6,[a,a,a],x,y+.007,z,w,d,1,rot(-pi/2,0,0));
 const floor=(x,y,z,w,d)=>b(1,0xb5afae,x,y-.1,z,w,.2,d);
 const roof=(x,y,z,w,d)=>b(2,0xc8c3ba,x,y+.085,z,w,.17,d);
 const win=(centre,axis,x,y,z,width,height,sign=1)=>{
  const wall=(m,c,a,h,depth,ww,hh,dd)=>axis==='x'?b(m,c,x+depth*sign,y+h,z+a,dd,hh,ww):b(m,c,x+a,y+h,z+depth*sign,ww,hh,dd);
  const ux=width/2,uy=height/2;
  wall(7,0xfffefa,0,0,-.085,width,height,.024);
  for(const k of [-1,1]){wall(3,0x514945,ux*k,0,-.04,.071,height+.032,.08);wall(3,0x605954,0,uy*k,-.05,width,.07,.08)}
  for(const k of [-1,1])wall(3,0x4d483e,k*width/6,0,-.04,.033,height,.045);
  wall(3,0x48413b,0,0,-.04,width,.037,.065);
  wall(0,0xdbd6cc,0,-uy-.047,.028,width+.17,.078,.29);
  for(let i=0;i<11;i++){
    const a=jitter(-ux,ux),ww=jitter(.008,.046);
    wall(3,0x625e59,a,-uy-.085,.03,ww,.021,.164);
  }
  if(centre){
   const hz=y-uy-.46;
   for(let i=0;i<21;i++){
    const off=-.775+i*.077;
    wall(3,0x928f86,off,-uy-.51,.196,.055,.65,.11);
    wall(3,0xa59f90,off,-uy-.51,.229,.044,.586,.09);
   }
   for(let k of [-1,1])wall(3,0x7d6958,0,-uy-.51+k*.237,.161,1.82,.053,.067);
   rod(3,0x736151,x+.19,hz,z+.88,x+.19,.03,z+.88,.026);shadow(x+.22,0,z,.57,2.59,.63);
  }
 };
 const xs=(x,y0,y1,z0,z1,c=cement)=>b(0,c,x,(y1+y0)/2,(z0+z1)/2,.21,y1-y0,z1-z0);
 const zs=(z,y0,y1,x0,x1,c=cement)=>b(0,c,(x1+x0)/2,(y1+y0)/2,z,x1-x0,y1-y0,.21);
 // Main gallery, three recessed windows. Doorway returns are actual wall thickness.
 floor(0,0,-6.4,3.4,18.8);roof(0,3.5,-6.38,3.35,18.8);
 xs(-1.65,0,.93,-15.81,2.82);xs(-1.65,2.88,3.52,-15.81,2.82);
 for(const [a,t] of [[-15.81,-13.17],[-10.43,-8.47],[-5.73,-3.77],[-1.03,2.82]])xs(-1.65,.93,2.88,a,t);
 for(const z of [-2.4,-7.1,-11.8])win(true,'x',-1.65,1.905,z,2.74,1.95);
 for(const [a,t] of [[-15.84,-10.30],[-8.8,-4.05],[-2.55,2.82]])xs(1.65,0,3.5,a,t);
 for(const z of [-3.3,-9.55]){
  xs(1.65,2.53,3.5,z-.75,z+.75);
  for(const s of [-1,1]){b(3,frame,1.661,1.26,z+.734*s,.22,2.52,.053);b(3,0x504744,1.555,1.26,z+.755*s,.04,2.55,.068);}
  b(3,frame,1.657,2.513,z,.235,.052,1.52);
 }
 zs(2.84,0,3.5,-1.72,1.72);
 // rooms
 floor(4.02,.001,-6.55,4.86,12.6);roof(4.02,3.5,-6.55,4.86,12.6);
 for(const z of [-.3,-6.55,-12.87])zs(z,0,3.5,1.74,6.57,0xa1a09b);
 xs(6.47,0,3.5,-12.97,-3.47);xs(6.47,0,3.5,-1.68,-.32);
 xs(6.47,0,.97,-3.47,-1.68);xs(6.47,2.93,3.5,-3.47,-1.68);
 win(false,'x',6.47,1.95,-2.575,1.79,1.96,-1);
 // service stair
 floor(-1.635,0,-19.51,6.56,7.43);roof(-1.63,7.26,-19.56,6.66,7.65);
 xs(1.65,0,7.33,-23.4,-15.8);xs(-5.01,0,7.35,-23.4,-15.84);
 zs(-15.72,0,3.66,-5.11,-1.56);
 zs(-15.72,3.61,4.5,-5.11,1.76);zs(-15.72,6.52,7.35,-5.11,1.76);
 zs(-15.72,4.5,6.52,-5.11,-1.24);zs(-15.72,4.5,6.52,1.08,1.76);
 win(false,'z',-.08,5.51,-15.72,2.33,2.02,-1);
 zs(-23.39,0,1.78,-5.12,1.79);zs(-23.39,4.56,7.35,-5.12,1.79);
 zs(-23.39,1.78,4.56,-5.12,-3.94);zs(-23.39,1.78,4.56,-1.11,1.79);
 win(false,'z',-2.525,3.17,-23.39,2.83,2.78);
 floor(-2.75,1.82,-22.27,4.37,2.14);
 floor(-1.65,3.64,-16.69,6.6,1.82);
 function rail(x1,y1,z1,x2,y2,z2,n,side=true){
  for(let j=0;j<=n;j++){
   let x=x1+(x2-x1)*j/n,y=y1+(y2-y1)*j/n,z=z1+(z2-z1)*j/n;
   b(3,tar,x,y+.467,z,.035,1.035,.035);
   b(3,0x655349,x,y+.016,z,.103,.032,.103);
  }
  for(const t of [.21,.56,.995]){
   const thick=t>.96?.065:.026;
   const L=Math.hypot(x2-x1,y2-y1,z2-z1);
   b(3,t>.96?0x58423a:0x443e3a,(x1+x2)/2,(y1+y2)/2+t,(z1+z2)/2,thick,L+.02,thick,new T.Quaternion().setFromUnitVectors(U,V(x2-x1,y2-y1,z2-z1).normalize()));
  }
 }
 for(let i=0;i<2;i++){
   const x=i?-1.64:-3.881, sign=i?1:-1, start=i?-21.21:-17.59, y0=i?1.82:0;
   for(let j=0;j<11;j++){
    const z=start+sign*(j+.5)*3.62/11,h=y0+(j+1)*(1.82/11);
    b(8,0xb4b1ae,x,h-.138,z,2,.276,.329);
    b(3,0xa3998c,x,h-.022,z-sign*.162,2.002,.041,.024);
    for(let t=0;t<13;t++){
     const cx=x+pick([-1,1])*jitter(.72,.936),cz=z+jitter(-.125,.125),r=jitter(.014,.083);
     patch(rock,8,pick([0x766e69,0xd4c8b9,0xc2beb2,0x888381]),cx,h+r*.3,cz,r*.9,r*.71,r,rot(rng(),rng(),rng()));
    }
   }
   b(8,0x7b7776,x,y0+.73,-19.4,1.972,.21,4.035,rot(-sign*Math.atan(1.82/3.62),0,0));
   rail(x+.92,y0,-17.59-(i?3.62:0),x+.92,y0+1.82,-21.21+(i?3.62:0),4);
   if(i)rail(x-.92,y0,-21.21,x-.92,y0+1.82,-17.59,4);
 }
 rail(-4.83,3.64,-17.52,-2.63,3.64,-17.52,2);
 rail(-.72,3.64,-17.52,1.5,3.64,-17.52,2);
 rail(-.72,1.82,-21.22,-.72,1.82,-23.28,2);
 // Cables with porcelain clamps, pendant reflectors, rusted supply lines.
 for(const x of [1.29,1.402]){
  rod(3,0x665143,x,3.34,2.79,x,3.34,-15.7,.038,tube);
  for(let z=2;z>-15.8;z-=2.6){rod(3,0x473c35,x,3.34,z,x,3.34,z-.1,.052,tube);rod(3,0x473c35,x,3.34,z,x,3.5,z,.012)}
 }
 for(let k=0;k<42;k++){
  let z=2.79-.439*k,cy=3.474-.035*Math.abs(Math.sin(.439*k*1.44));
  rod(3,0x29231f,-.78,cy,z,-.78,3.474-.035*Math.abs(Math.sin(.439*(k+1)*1.44)),z-.439,.013);
 }
 function fixture(x,y,z,drop){
  rod(3,0x2a2623,x,y-drop,z,x,y,z,.012);
  rod(3,0x312925,x,y-.055,z,x,y,z,.083,tube);
  patch(new T.CylinderGeometry(.046,.23,.115,20,1,true),3,0x584938,x,y-drop-.084,z,1,1,1);
  patch(tube,3,0x8e7a61,x,y-drop-.148,z,.227,.011,.227);
  patch(sphere,4,0x9e9d8e,x,y-drop-.16,z,.06,.057,.06);
 }
 for(const z of [-2.9,-7.7,-12.65]){fixture(0,3.49,z,.468);rod(3,0x302d2d,-.78,3.461,z,0,3.471,z,.013)}
 fixture(-.34,7.25,-19.55,1.6);fixture(3.92,3.5,-4.7,.67);
 // Layered spray and scratched chalk along the original route.
 for(const [z,y,w,k] of [[-.42,1.61,3.8,3],[-1.3,2.51,1.59,6],[-6.14,1.53,3.94,0],[-4.9,2.43,1.52,6],[-11.78,1.74,2.3,7],[-13.5,1.45,3.3,5]]){
  mural(k,1.54-rng()*.008,y,z,w,-pi/2,jitter(-.17,.14));
 }
 for(const [z,k] of [[-4.8,7],[-14.6,4]])mural(k,-1.537,1.7,z,1.75,pi/2,.06);
 mural(1,-.18,1.68,-23.27,2.46);mural(0,.32,1.85,-20.76,2.41,0,-.097);
 mural(2,-4.892,3.87,-18.7,4.53,pi/2,.031);mural(6,-4.887,1.75,-17,2.1,pi/2,.087);
 mural(3,4.12,1.74,-6.427,3.6,0,-.165);mural(6,4.4,2.1,-12.747,3.7,0,.05);
 mural(0,1.527,1.5,-18.42,3.5,-pi/2,-.073);
 mural(4,-3.29,5.45,-15.838,2.8,pi);
 mural(6,.36,4.87,-23.267,2.01);
 // Stained partition framing a waiting nook
 b(0,0x9a958c,.32,1.795,-20.92,2.60,3.59,.28);
 for(const x of [-.97,1.5])b(3,0x57514c,x,1.73,-20.754,.044,3.47,.039);
 for(const y of [1.57,2.8])b(3,0x514941,.32,y,-20.753,2.48,.024,.04);
 // Broken upholstered chair and rolled rug, discarded contractors' table in the side room.
 function chair(x,y,z){
  for(const i of [-1,1]){
   for(const k of [-1,1])b(3,0x41332e,x+i*.44,y+.123,z+k*.32,.079,.24,.065);
   b(4,0x466859,x+i*.49,y+.46,z,.156,.48,.875);
   patch(sphere,4,0x4d6f63,x+i*.49,y+.69,z,.082,.063,.437);
  }
  b(4,0x3b5a54,x,y+.28,z,1.02,.203,.86);
  b(4,0x53786a,x,y+.438,z+.05,.86,.194,.72,rot(.061,0,0));
  b(4,0x486b61,x,y+.71,z-.33,.925,.94,.195,rot(-.15,0,0));
  for(let i=-1;i<=1;i++)for(const q of [0,.18])patch(sphere,4,0x263f36,x+i*.216,y+.77+q,z-.239-q*.15,.023,.024,.023);
  shadow(x,y,z,2.3,1.88,.92);
  rod(3,0x5b4c4a,x-1.35,y+.186,z-.65,x-.95,y+.186,z+.48,.19,tube);
  rod(3,0x312726,x-.95,y+.186,z+.48,x-.945,y+.186,z+.49,.117,tube);
 }
 chair(.8,0,-17.18);
 for(const [x,y,z] of [[4.51,0,-3.53],[-3.75,3.64,-16.47],[4.58,0,-10.4]]){
  b(3,0x9a8770,x,y+.67,z,1.07,.071,.77);
  for(const s of [-.46,.46])for(const t of [-.303,.303]){b(3,tar,x+s,y+.329,z+t,.038,.66,.038);}
  shadow(x,y,z,2.4,1.69,.78);
 }
 for(const [i,t] of signals.entries()){
  let h=t.y-.046;
  if(i===1)h=.65;
  b(3,0x363431,t.x,h,t.z,.31,.282,.213);b(4,0x1d2020,t.x,h+.078,t.z+.111,.238,.065,.012);
  for(let j=0;j<5;j++)b(3,0x181a1c,t.x,h-.002-j*.021,t.z+.111,.207,.012,.013);
  b(10+i,0xffffff,t.x,h+.078,t.z+.124,.19,.032,.009);
  rod(3,tar,t.x-.1,h+.125,t.z,t.x-.19,h+.524,t.z-.02,.008);
  for(const sign of [-1,1]){
   b(10+i,0xffffff,t.x+.158*sign,h+.073,t.z,.01,.034,.148);
   rod(10+i,0xffffff,t.x-.191,h+.526,t.z-.02,t.x-.187,h+.503,t.z-.02,.013);
  }
  for(const s of [-.121,.121])rod(3,0x94958d,t.x+s,h+.138,t.z,t.x+s,h+.166,t.z,.019,tube);
 }
 // Irregular piles, bottle glass, torn sheets and concrete fragments.
 function debris(x,y,z,rubble){
  const radius=rubble?jitter(.027,.176):jitter(.013,.075),hh=radius*jitter(.26,.94);
  patch(rock,8,pick([0x998d80,0xc8c1b4,0x867c70,0xaca497,0x62574e,0xd5cdc1]),x,y+hh*.32,z,radius,hh,radius*jitter(.54,1.14),rot(.144,rng()*7,.11));
  if(radius>.044)shadow(x,y,z,radius*3.83,radius*3.57,.67);
 }
 for(let i=0;i<640;i++){
  let k=i<348,x=pick([-1,1])*(k?jitter(1.16,1.49):jitter(.03,1.34)),z=jitter(-15.74,1.91);
  debris(x,0,z,k);
 }
 for(let i=0;i<190;i++){
  let rx=jitter(1.85,6.32),rz=jitter(-12.75,-.5);
  debris(rx,.001,rz,i<48);
 }
 for(let i=0;i<156;i++){
  const z=jitter(-17.53,-15.88),x=jitter(-4.85,1.45);debris(x,i>75?3.64:0,z,i<31);
 }
 for(let i=0;i<56;i++)debris(jitter(-4.8,-.74),1.82,jitter(-23.15,-21.23),i<23);
 for(let i=0;i<78;i++){
  const x=i<54?jitter(-1.34,1.44):jitter(1.82,5.82),z=jitter(-12.6,.03),r=jitter(.086,.29),a=jitter(0,pi*2);
  const q=rot(-pi/2+jitter(-.042,.055),0,a);
  patch(panel,4,pick([0xf8f3e5,0xcabca7,0xe4e5de,0xb0b2aa]),x,.017,z,r,r*1.33,1,q);
  shadow(x,.003,z,r*2.24,r*2.64,.49);
  if(i%2===0)for(let t=0;t<4;t++){
   const shift=r*(.27-t*.095);patch(panel,3,0x716a5d,x-Math.sin(a)*shift,.0185,z-Math.cos(a)*shift,r*.64,r*.018,1,q)
  }
 }
 // A local wall blow-out has left porous chunks, old enamel and paper in
 // the corner by the first newel, separate from the scattered floor chips.
 shadow(-4.21,.002,-16.50,2.27,2.02,.85);
 shadow(-4.67,.005,-16.58,1.13,1.98,.88);
 for(let i=0;i<133;i++){
  const x=-4.56+jitter(-.18,1.18),z=-16.13-jitter(-.05,1.15),r=jitter(.032,.165);
  const h=Math.max(0,.47-.35*Math.hypot(x+4.72,z+16.10));
  const py=h*rng()+r*.33;
  patch(rock,8,pick([0xebe7dd,0xfff9e8,0xbab6ac,0x85786f,0xefe8de]),x,py,z,r*1.3,r*.59,r*.87,rot(rng()*.42,rng()*5,.18));
  if(i%3===0)shadow(x,0,z,r*3.47,r*3.52,.59);
 }
 for(let i=0;i<18;i++){
  const x=jitter(-4.62,-3.12),z=jitter(-16.97,-16.18),r=jitter(.14,.28);
  const h=Math.max(.033,.58-.37*Math.hypot(x+4.67,z+16.2));
  patch(panel,4,pick([0xf3efe2,0xc9c2bb,0xf2ecdf]),x,h,z,r,r*1.35,1,rot(-pi/2+jitter(-.32,.28),0,jitter(0,pi*2)));
 }
 for(let i=0;i<128;i++){
  const x=-4.895+jitter(0,.019),z=jitter(-17.39,-15.94),y=jitter(.23,2.47);
  const r=jitter(.036,.136)*Math.max(.2,1.-Math.pow((z+16.42)*.96,2.)-.74*Math.pow((y-1.22)*.65,2.));
  patch(rock,8,pick([0xa9a8ac,0xdcd7d0,0xbeb4b1,0xf3eadb,0xc1bdb7]),x,y,z,.011,r*1.36,r*.82,rot(rng()*.71,.017,0));
 }
 scene.add(batch.finish(mat.world),ao.finish(mat.shade));
}
export function recorder(scene,mat){
 const receiver=new T.Group();scene.add(receiver);
 const a=new Batch(),p=(...args)=>a.stamp(...args),b=(...v)=>a.cube(...v);
 const bal=0x171c20,edge=0x34383a,slate=0x303639,blk=0x101214;
 // Folded sleeve and black leather mitten, compact analogue receiver and frequency bars.
 a.rod(13,bal,.088,-.251,.201,0,-.076,-.002,.059,tube);
 p(sphere,13,bal,.011,-.056,0,.051,.069,.061,rot(.3,-.23,.29));
 for(let i=0;i<4;i++){
   p(sphere,13,0x252a2d,-.036,-.016-.019*i,-.044,.025,.016,.036,rot(-.22,.12,.18));
   p(sphere,13,0x1f2227,.037,-.023-i*.019,-.027,.021,.015,.046,rot(-.13,-.12,.1));
 }
 for(let i=0;i<7;i++){
  const s=1+i*.09;
  a.rod(13,i%2?0x202327:0x16181b,.016+i*.011,-.105-i*.018,.044+i*.019,.022+i*.011,-.117-i*.018,.056+i*.019,.057*s,tube);
 }
 p(sphere,13,edge,-.046,-.025,.032,.019,.046,.018,rot(-.4,.16,.54));
 p(sphere,13,0x2b3236,-.058,.001,.041,.013,.018,.013,rot(-.2,.33,.4));
 for(let i=0;i<3;i++){
  a.rod(13,i===1?0x161a1e:0x424a4c,-.069,-.005-i*.004,.046,-.044,-.011-i*.004,.052,.0013);
 }
 for(let i=0;i<3;i++){
  p(sphere,13,0x293034,.019+i*.016,-.062+i*.004,.048-i*.005,.017,.034,.018,rot(-.31,.1,-.49));
  a.rod(13,0x101417,.016+i*.016,-.044,.061-i*.005,.036+i*.016,-.095,.041-i*.005,.0026);
 }
 for(let i=0;i<5;i++){
  a.rod(13,i%2?0x242a2e:0x0f1315,-.028+i*.014,-.104-i*.003,.079,.014+i*.014,-.134-i*.003,.127,.0038);
 }
 b(13,edge,0,.003,0,.094,.156,.06);b(13,blk,0,.013,.031,.082,.118,.004);
 b(13,0x132d29,0,.043,.034,.07,.038,.002);
 for(let i=0;i<6;i++)b(13,slate,0,.006-.006*i,.034,.054,.0035,.003);
 for(let k of [-1,1]){
   b(13,blk,.046*k,.013,0,.009,.154,.057);
   a.rod(13,blk,.031*k,.081,0,.031*k,.096,0,.011,tube);
 }
 a.rod(13,bal,-.031,.094,0,-.031,.18,0,.004,tube);
 a.rod(13,bal,-.031,.18,0,-.031,.183,0,.005);
 for(const side of [-1,1]){
  a.rod(13,0x24272b,side*.039,.075,.03,side*.039,-.016,.03,.0037);
  a.rod(13,0x77756f,side*.033,.072,.031,side*.033,.072,.035,.0024);
  for(let j=0;j<6;j++)b(13,0x2d2d2d,side*.046,.014+j*.009,.021,.013,.004,.021);
 }
 b(9,0xc4bba5,0,.067,.034,.032,.002,.001);
 b(9,0xf0a952,.034,.077,.035,.006,.004,.003);
 receiver.add(a.finish(mat.world));
 const bars=[];
 for(let i=0;i<11;i++){
  const strip=new Batch();strip.cube(9,i<8?0x92dfc6:0xffbb71,0,0,0,.0038,.017,.001);
  const el=strip.finish(mat.world);el.position.set(-.027+i*.0054,.041,.036);receiver.add(el);bars.push(el);
 }
 receiver.userData.bars=bars;
 return receiver;
}
