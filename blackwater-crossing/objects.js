import * as T from './vendor/three.module.js';
import {seeded} from './sound.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), TAU=Math.PI*2;
const box=(group,mat,w,h,l,x,y,z)=>{
 const m=new T.Mesh(new T.BoxGeometry(w,h,l),mat);m.position.set(x,y,z);group.add(m);return m;
};
function timber(dom,base,span,seed){
 const r=seeded(seed),cv=dom.createElement('canvas');cv.width=96;cv.height=192;
 const cx=cv.getContext('2d'),b=cx.createImageData(cv.width,cv.height);
 const q=Number.parseInt(base.slice(1),16);const col=[(q>>16)&255,(q>>8)&255,q&255];
 for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){
   const fine=Math.sin(x*1.94+Math.sin(y*.081+x*.14)*.53)*5;
   const midd=Math.sin(x*.87+Math.cos(y*.03)*1.32)*11;
   const broad=Math.cos(x*.103+Math.sin(y*.06)*.38)*12+Math.sin(y*.32)*1.1;
   const scratch=Math.sin(y*.88+x*.02)> .993&&r()<.77?12:0;
   const v=(fine+midd+broad+scratch+r()*7-4)*span,p=(y*cv.width+x)*4;
   b.data[p]=col[0]+v;b.data[p+1]=col[1]+v*.91;b.data[p+2]=col[2]+v*.70;b.data[p+3]=255;
 }
 cx.putImageData(b,0,0);
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.wrapT=T.RepeatWrapping;
 return new T.MeshStandardMaterial({map:t,roughness:.43,metalness:.035,side:T.DoubleSide});
}
const width=z=>.666*Math.pow(Math.max(.002,1-Math.pow(Math.abs(z)/2.73,2)),.63);
const sheer=z=>.44+.29*Math.pow(Math.abs(z)/2.73,3.4);
const rocker=z=>.265*Math.pow(Math.abs(z)/2.73,2.2);
const cross=(a,z,inset=0)=>{
  const outerWidth=width(z),w=Math.max(.002, outerWidth-inset*Math.min(1,outerWidth/.24));
  return new T.Vector3(w*Math.sin(a),sheer(z)-(.48+(.038-inset))*Math.cos(a)+rocker(z)*Math.cos(a),z);
};
function shell(inset){
 const N=54,M=30,v=[],uv=[],ix=[];
 for(let j=0;j<=N;j++){
  const z=(j/N*2-1)*2.73;
  for(let i=0;i<=M;i++){
   const a=(i/M-.5)*Math.PI;
   const p=cross(a,z,inset);
   v.push(p.x,p.y,p.z);uv.push(i/M,j/N*2);
   if(j>0&&i>0){const b=j*(M+1)+i,prev=b-M-1;ix.push(prev-1,prev,b,b,b-1,prev-1);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
function tube(group,mat,pts,r,n=50){
 const c=new T.CatmullRomCurve3(pts);
 const m=new T.Mesh(new T.TubeGeometry(c,n,r,7),mat);group.add(m);return m;
}
export function canoe(dom){
 const group=new T.Group();
 const outer=timber(dom,'#654b3d',.76,872),inner=timber(dom,'#957055',.79,409);
 const rail=timber(dom,'#48382c',.62,558),rib=timber(dom,'#755e48',.60,718);
 group.add(new T.Mesh(shell(0),outer),new T.Mesh(shell(.040),inner));
 for(const s of [-1,1]){
  const pts=Array.from({length:49},(_,i)=>{const z=2.731*(i/24-1);return new T.Vector3(width(z)*s,sheer(z)+.008,z);});
  tube(group,rail,pts,.037,75);
  tube(group,rib,pts.map(p=>new T.Vector3(p.x*.981,p.y-.056,p.z)),.018,65);
 }
 for(let j=-10;j<=10;j++){
  const z=j*.235;
  const pts=Array.from({length:15},(_,i)=>{const p=cross((i/14-.5)*Math.PI*.93,z,.054);p.y+=.014;return p;});
  tube(group,rib,pts,.0155,23);
 }
 for(const z of [-1.54,.02,1.41]){
  const w=width(z)*2-.10;
  const tf=box(group,rail,w,.043,.102,0,.327,z);
  tf.rotation.y=z===1.41?.028:0;
  if(z!==.02){
   for(let j=0;j<2;j++)box(group,rib,w*.93,.031,.074,0,.346,z+.107+j*.092);
  }
 }
 for(let j=-3;j<=3;j++){
  const k=box(group,inner,.082,.023,2.64,j*.087,.015+(j*j)*.006,-.06);
  k.rotation.x=.013;
 }
 const fitting=new T.MeshStandardMaterial({color:0x30424a,metalness:.69,roughness:.26});
 for(const y of [-1,1])for(let i=0;i<16;i++){
  const z=-2.27+i*.295;
  const m=new T.Mesh(new T.SphereGeometry(.013,6,4),fitting);
  m.position.set(y*width(z),sheer(z)+.034,z);group.add(m);
 }
 for(const z of [-2.63,2.63]){
  const tip=box(group,fitting,.10,.04,.30,0,sheer(z)+.012,z);tip.rotation.x=z>0?-.15:.15;
 }
 const rope=new T.MeshStandardMaterial({color:0x8b7658,roughness:.63});
 const cpts=Array.from({length:87},(_,i)=>{
  const u=i/10,a=u*TAU,r=.178+Math.cos(i*.52)*.019;return new T.Vector3(.17+Math.sin(a)*r,.267+u*.007,1.66+Math.cos(a)*r*.75);
 });
 tube(group,rope,cpts,.012,123);
 const line=tube(group,rope,[new T.Vector3(.14,.343,1.69),new T.Vector3(.22,.31,1.97),new T.Vector3(.12,.43,2.23),new T.Vector3(.04,.63,2.56)],.009,32);
 const cargo=new T.Mesh(new T.CylinderGeometry(.115,.137,.337,12,1),new T.MeshStandardMaterial({color:0x523e2d,roughness:.44}));
 cargo.rotation.z=.49;cargo.rotation.x=Math.PI/2.17;cargo.position.set(-.189,.227,-1.09);group.add(cargo);
 const cuff=new T.Mesh(new T.TorusGeometry(.12,.015,7,19),fitting);cuff.rotation.copy(cargo.rotation);cuff.position.set(-.227,.262,-1.237);group.add(cuff);
 return group;
}
const sphere=new T.SphereGeometry(1,19,14),cy=new T.CylinderGeometry(1,1,1,12,1);
function ell(group,mat,rx,ry,rz,x,y,z){
 const m=new T.Mesh(sphere,mat);m.scale.set(rx,ry,rz);m.position.set(x,y,z);group.add(m);return m;
}
function limb(group,mat,r){const o=new T.Mesh(cy,mat);o.scale.set(r,1,r);group.add(o);return o;}
const u=new T.Vector3(0,1,0),d=new T.Vector3();
function rod(mesh,a,b){d.subVectors(b,a);mesh.position.copy(a).addScaledVector(d,.5);mesh.scale.y=d.length();mesh.quaternion.setFromUnitVectors(u,d.normalize());}
const V=(x,y,z)=>new T.Vector3(x,y,z);
export class Paddler{
 constructor(){
  this.root=new T.Group();
  const coat=new T.MeshStandardMaterial({color:0x794d33,roughness:.58});
  const torso=new T.MeshStandardMaterial({color:0x9b5835,roughness:.52});
  const padding=new T.MeshStandardMaterial({color:0x73412c,roughness:.61});
  const wetBlack=new T.MeshStandardMaterial({color:0x27352f,roughness:.45});
  const strap=new T.MeshStandardMaterial({color:0x293031,roughness:.74});
  const face=new T.MeshStandardMaterial({color:0x896b53,roughness:.52});
  const shoes=new T.MeshStandardMaterial({color:0x202628,roughness:.47});
  this.top=new T.Group();this.root.add(this.top);
  ell(this.top,coat,.224,.282,.127,0,.355,0);
  const vest=ell(this.top,torso,.207,.243,.111,0,.354,-.065);vest.rotation.x=-.08;
  for(const q of [-1,1]){
   ell(this.top,padding,.106,.225,.108,.105*q,.344,-.049).rotation.z=q*.11;
   box(this.top,strap,.041,.343,.028,.119*q,.363,-.176).rotation.z=q*.05;
  }
  box(this.top,strap,.342,.033,.03,0,.236,-.174);
  box(this.top,new T.MeshStandardMaterial({color:0xc9ba83,roughness:.31}),.045,.044,.017,0,.237,-.198);
  ell(this.top,wetBlack,.113,.128,.118,0,.665,.01);
  ell(this.top,face,.076,.091,.073,0,.649,.072);
  ell(this.top,face,.035,.032,.035,0,.647,.124);
  ell(this.top,wetBlack,.115,.066,.108,0,.704,.041);
  ell(this.root,wetBlack,.193,.132,.129,0,.103,.023);
  this.parts=[];
  for(const s of [-1,1]){
    this.parts.push({s,aa:limb(this.top,coat,.063),ab:limb(this.top,coat,.051),glove:ell(this.top,shoes,.046,.043,.048,0,0,0),
      la:limb(this.root,wetBlack,.089),lb:limb(this.root,wetBlack,.064),boot:ell(this.root,shoes,.062,.059,.131,0,0,0)});
  }
  this.oar=new T.Group();this.top.add(this.oar);
  const wood=new T.MeshStandardMaterial({color:0x765337,roughness:.35,metalness:.04});
  const shaft=new T.Mesh(new T.CylinderGeometry(.017,.020,1.68,12),wood);shaft.position.y=.05;this.oar.add(shaft);
  const blade=ell(this.oar,new T.MeshStandardMaterial({color:0x80562d,roughness:.32}),.107,.267,.024,0,-.955,0);
  blade.rotation.z=-.05;
  const grip=ell(this.oar,wetBlack,.048,.033,.025,0,.907,0);
  grip.rotation.z=.13;
 }
 pose(t,state,steer,brace,swim=0){
  const inBoat=state==='crossing'||state==='ready'||state==='tipping';
  const stroke=inBoat?(steer?Math.sin(t*6.7)*.53:Math.sin(t*1.85)*.12):0;
  this.top.rotation.set(inBoat?.13+brace*.24+Math.abs(stroke)*.1:-.22+swim*.28,steer*.18,brace*.035+stroke*.29);
  this.oar.visible=inBoat;
  this.oar.position.set(.14*steer,.32,.32+stroke*.29);
  this.oar.rotation.set(.20+stroke*.28,.22+steer*.48,-1.07+steer*.59+stroke*.45);
  this.oar.updateMatrix();
  for(const p of this.parts){
   const s=p.s,shoulder=V(.182*s,.465,.006);
   const hand=inBoat?V(0,s*.251,-.001).applyMatrix4(this.oar.matrix):V((.48+swim*-.17)*s,.43+Math.sin(t*3.5+s)*.25*swim,.13+.22*swim);
   const elbow=V((shoulder.x+hand.x)*.50+s*.059,Math.min(shoulder.y,hand.y)-.09,(shoulder.z+hand.z)*.50+.033);
   rod(p.aa,shoulder,elbow);rod(p.ab,elbow,hand);p.glove.position.copy(hand);
   const hip=V(.106*s,.105,.048),knee=inBoat?V(.146*s,.101,.379):V(s*.143,-.228,.185+Math.sin(t*3.1+s)*.13*swim);
   const ankle=inBoat?V(.163*s,-.284,.489):V(s*.196,-.54,.277+Math.sin(t*3.15+s)*.23*swim);
   rod(p.la,hip,knee);rod(p.lb,knee,ankle);
   p.boot.position.copy(ankle).add(V(0,-.029,.059));
   p.boot.rotation.x=inBoat?.24:Math.sin(t*2.4+s)*.44*swim-.37;
  }
 }
}
