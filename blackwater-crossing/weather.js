import * as T from './vendor/three.module.js';
import {seeded} from './sound.js';
const TAU=Math.PI*2;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const mix=(a,b,k)=>a+(b-a)*k;
const waves=[
 [.72,25.5,.26,.8],[.39,13.7,-.53,2.4],[.23,7.1,.84,1.2],
 [.115,3.7,-1.00,2.8],[.052,1.82,1.37,-.45],[.022,.86,-.73,1.64],
].map(([a,l,angle,ph])=>({a,k:TAU/l,x:Math.sin(angle),z:Math.cos(angle),ph,speed:Math.sqrt(9.81*TAU/l)}));
export function seaAt(x,z,t,crest=9.8,precise=true){
 // Invert horizontal Gerstner drift so buoyancy and splashes use the drawn surface.
 let bx=x,bz=z;
 if(precise)for(let i=0;i<3;i++){
  let dx=0,dz=0;
  for(const w of waves){const h=.47*w.a*Math.cos(w.k*(w.x*bx+w.z*bz)-t*w.speed+w.ph);dx+=w.x*h;dz+=w.z*h;}
  bx=x-dx;bz=z-dz;
 }
 let v=0;
 for(const w of waves)v+=w.a*Math.sin(w.k*(w.x*bx+w.z*bz)-t*w.speed+w.ph);
 const q=(bz+(t-crest)*5.4+bx*.17)*.22;
 return v+1.41*Math.exp(-.43*q*q-.0041*bx*bx)*Math.cos(q*1.06);
}
const GLSLW=waves.map(w=>'waves(p.xz, '+w.a.toFixed(4)+', '+w.k.toFixed(5)+', vec2('+w.x.toFixed(6)+','+w.z.toFixed(6)+'), '+w.speed.toFixed(6)+', '+w.ph.toFixed(4)+', v, ridge, dh, j);').join('\n');
const NOISE=[
 'float hashV(vec2 p){p=fract(p*vec2(.1031,.0931));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}',
 'float nV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hashV(i),hashV(i+vec2(1,0)),f.x),mix(hashV(i+vec2(0,1)),hashV(i+1.),f.x),f.y);}',
 'float cloud(vec2 p){float v=0.,a=.56;mat2 m=mat2(.84,-.54,.54,.84);for(int i=0;i<5;i++){v+=a*nV(p);p=m*p*2.04+vec2(17.4,11.1);a*=.50;}return v;}'
].join('\n');
const OUT='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const SKY_VS='varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
const SKY_FS=[
 'uniform float tm,fl,ux;uniform vec3 bolt;varying vec3 vP;',NOISE,
 'void main(){vec3 d=normalize(vP-cameraPosition);float y=max(0.,d.y);',
 'vec2 g=d.xz/(.19+y);vec2 scroll=vec2(-tm*.023,tm*.011);',
 'float a=cloud(g*2.9+scroll+vec2(2.8,5.1)), b=cloud(g*6.3+scroll*1.63+vec2(14.6,5.6));',
 'float shape=smoothstep(.30,.72,a*.91+b*.20);float shelves=smoothstep(.32,.69,cloud(g*1.38+vec2(8.0,5.3)+scroll));',
 'float under=smoothstep(.015,.33,y);vec3 lightSky=mix(vec3(.126,.170,.190),vec3(.048,.081,.107),under);',
 'vec3 dense=mix(vec3(.057,.084,.099),vec3(.014,.027,.046),under);',
 'vec3 col=mix(lightSky,dense,shape*.89);col=mix(col,col*.49,shelves*.49);',
 'float edge=(1.-abs(shape-.55)*1.5)*(.41+.59*b);vec3 toward=normalize(bolt-cameraPosition);',
 'float local=pow(max(0.,dot(d,toward)),9.0);float wide=pow(max(0.,dot(d,toward)),2.0);',
 'col+=fl*vec3(.48,.65,.85)*(local*(.29+.71*edge)+.10*wide);',
 'col=mix(vec3(.096,.135,.163)*(1.+fl*.41),col,smoothstep(-.028,.095,d.y));',
 'gl_FragColor=vec4(col,1.);',OUT,'}'
].join('\n');
const WATER_VS=[
 'uniform float tm,crest;varying vec3 wp,nWave;varying vec2 base;varying float peaks;',
 'void waves(vec2 p,float a,float k,vec2 dir,float sp,float phase,inout vec3 v,inout float ridge,inout vec2 dh,inout vec3 j){',
 'float s=k*dot(p,dir)-tm*sp+phase;float ac=a*cos(s);float aks=a*k*sin(s);v.y+=a*sin(s);v.xz+=dir*(.47*ac);ridge+=aks;dh+=k*ac*dir;j-=.47*aks*vec3(dir.x*dir.x,dir.x*dir.y,dir.y*dir.y);}',
 'void main(){vec3 p=position;vec3 v=p;float ridge=0.;vec2 dh=vec2(0.);vec3 j=vec3(1.,0.,1.);',GLSLW,
 'float q=(p.z+(tm-crest)*5.4+p.x*.17)*.22;float amp=1.41*exp(-.43*q*q-.0041*p.x*p.x);float xq=1.06*q;float surge=amp*cos(xq);',
 'dh+=vec2(.17*.22,.22)*amp*(-.86*q*cos(xq)-1.06*sin(xq))+vec2(-.0082*p.x*surge,0.);v.y+=surge;peaks=ridge+surge*.33;',
 'nWave=normalize(cross(vec3(j.y,dh.y,j.z),vec3(j.x,dh.x,j.y)));base=p.xz;wp=v;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}'
].join('\n');
const WATER_FS=[
 'uniform float tm,fl,impactAge;uniform vec3 bolt,boat;uniform vec2 hit;varying vec3 wp,nWave;varying vec2 base;varying float peaks;',NOISE,
 'void main(){vec3 eye=normalize(cameraPosition-wp);float dis=length(cameraPosition-wp);',
 'vec3 n=normalize(nWave);',
 'float g=cloud(base*1.33+vec2(tm*.29,-tm*.33)),h=nV(base*2.9+tm*.33);',
 'vec2 windP=vec2(.89*base.x+.45*base.y,-.45*base.x+.89*base.y);',
 'vec2 detail=base+vec2(g-.51,h-.5)*.26;',
 'vec2 d1=vec2(sin(dot(detail,vec2(16.2,2.9))-tm*10.+g*5.7),sin(dot(detail,vec2(-5.4,21.8))+tm*13.+h*4.9));',
 'vec2 d2=vec2(cos(dot(detail,vec2(4.3,-8.3))+tm*5.3+g*4.2),cos(dot(detail,vec2(10.2,4.5))-tm*5.7+h*3.1));',
 'n=normalize(n+vec3((d1.x*.037+d2.x*.038)*(1.+g),0.,(d1.y*.028+d2.y*.046)*(1.+h)));',
 'float f=pow(1.-max(0.,dot(n,eye)),4.4);vec3 refl=reflect(-eye,n),lt=normalize(bolt-wp);',
 'float haze=smoothstep(12.,160.,dis),skyR=cloud(refl.xz/(.26+max(0.,refl.y))*3.8-vec2(tm*.023));',
 'vec3 reflected=mix(vec3(.063,.100,.128),vec3(.186,.229,.252),pow(max(0.,1.-refl.y),1.55))*(.51+.49*skyR);',
 'vec3 body=mix(vec3(.012,.045,.062),vec3(.032,.089,.103),g*.65+.23*h);',
 'float glint=pow(max(0.,dot(refl,normalize(vec3(-.19,.27,.94)))),29.);',
 'float lspec=pow(max(0.,dot(refl,lt)),52.),lspread=pow(max(0.,dot(refl,lt)),15.);',
 'vec3 col=mix(body,reflected,.19+.78*f);col+=vec3(.049,.064,.072)*glint+fl*vec3(.66,.82,1.)*(.35*lspec+.27*lspread);',
 'vec2 pb=wp.xz-boat.xy;float sn=sin(boat.z),cs=cos(boat.z);vec2 local=vec2(cs*pb.x-sn*pb.y,sn*pb.x+cs*pb.y);',
 'float hull=length(local*vec2(1.23,.38));float beam=.53*pow(max(0.,1.-pow(abs(local.y)/2.74,2.)),.68);',
 'float contact=exp(-pow((abs(local.x)-beam)/.126,2.))*(1.-smoothstep(2.29,3.05,abs(local.y)));',
 'col*=1.-.55*(1.-smoothstep(.57,1.22,hull));',
 'float crest=smoothstep(.58,1.09,peaks+.091*h+.084*length(n.xz));',
 'float streak=cloud(windP*vec2(.92,3.71)+vec2(-tm*.47,-tm*.20)+vec2(g*.30,h*.27));',
 'float fleck=nV(windP*vec2(3.7,11.9)+vec2(-tm*.87,-tm*.29));',
 'float mesh=smoothstep(.46,.70,streak*.68+fleck*.32)*smoothstep(.24,.51,fleck);',
 'float wake=exp(-pow((abs(local.x)-max(.25,.39-local.y*.13))/.27,2.))*smoothstep(0.,1.,-local.y)*exp(max(-22.,local.y)*.37);',
 'float white=crest*mesh*.82+wake*mesh*.56+contact*(mesh*.44+smoothstep(.44,.75,streak)*.16);',
 'float distHit=length(wp.xz-hit);float ring=exp(-pow((distHit-impactAge*.90)/(.24+impactAge*.12),2.))*exp(-impactAge*.57);',
 'if(impactAge<0.||impactAge>7.)ring=0.;',
 'col=mix(col,vec3(.34,.44,.448)*(1.+fl*.62),clamp(white+ring*.68*mesh,0.,.77));',
 'col=mix(col,vec3(.074,.114,.141)*(1.+fl*.38),haze*.82);',
 'if(!gl_FrontFacing)col=mix(col,vec3(.009,.036,.053),.74);',
 'gl_FragColor=vec4(col,1.);',OUT,'}'
].join('\n');
const RAIN_VS=[
 'uniform float tm,fl,wind;uniform vec3 home;attribute float rnd;attribute float tip;varying float a;',
 'void main(){float fall=11.+rnd*8.;vec3 p=position;float age=tm+rnd*2.7;',
 'p.y=mod(p.y-age*fall,20.)-.5;p.x=mod(p.x+age*(3.+wind*2.2),68.)-34.;p.z=mod(p.z-age*1.51,79.)-39.;',
 'vec3 delta=vec3(3.+2.2*wind,-fall,-1.51)*(.023+rnd*.019);vec3 w=home+p+tip*delta;',
 'float d=length(w-cameraPosition);a=(.08+rnd*.40)*smoothstep(.44,1.8,d)*(1.-smoothstep(21.,53.,d))*(.51+.86*fl)*(tip>.5?.95:.19);',
 'gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}'
].join('\n');
const RAIN_FS='varying float a;void main(){gl_FragColor=vec4(.68,.80,.86,a);'+OUT+'}';
const SPRAY_VS=[
 'attribute float alive;attribute float scale;uniform float fl;varying float op;',
 'void main(){vec4 obs=modelViewMatrix*vec4(position,1.);op=alive;gl_PointSize=clamp(scale*252./max(1.,-obs.z),1.,8.);gl_Position=projectionMatrix*obs;}'
].join('\n');
const SPRAY_FS='uniform float fl;varying float op;void main(){vec2 dp=gl_PointCoord-.5;dp=vec2(dp.x+dp.y*.47,dp.y*.72);float a=pow(max(0.,1.-dot(dp,dp)*7.),1.85);gl_FragColor=vec4(vec3(.58,.72,.75)*(1.+fl*.63),a*op);'+OUT+'}';
const SHEET_VS=[
 'uniform vec3 hitPoint;uniform vec2 surfaceSlope;uniform float age;varying vec2 ribbon;varying float lip;',
 'void main(){float a=position.x,v=position.y;float u=clamp(age,0.,.86);float side=.42*sin(a*3.0+1.2)+.25*sin(a*7.0)+.13*sin(a*12.+u*11.);',
 'float rise=.65*smoothstep(0.,.11,u)*exp(-5.8*max(0.,u-.11));',
 'float spread=.085+1.13*u+(u+.12)*v*(.26+.17*side);float h=rise*(.14+v*.53+side*v*.39)*v;',
 'vec2 dx=vec2(cos(a)*spread+.22*u,sin(a)*spread+.28*u);vec3 p=hitPoint+vec3(dx.x,dot(dx,surfaceSlope)+h-.035,dx.y);ribbon=vec2(a,v);lip=side;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}'
].join('\n');
const SHEET_FS=[
 'uniform float age,fl;varying vec2 ribbon;varying float lip;',
 'void main(){float a=ribbon.x,v=ribbon.y;float holes=sin(a*21.-v*4.+age*12.)*.41+sin(a*11.+v*4.4)*.32+sin(a*27.-v*11.)*.13;',
 'float spray=smoothstep(-.61,.16,holes+lip*.42+.52*(1.-v));',
 'float lifetime=smoothstep(0.,.06,age)*(1.-smoothstep(.19,.57,age));float crest=smoothstep(.23,.83,v);float feather=1.-smoothstep(.73,1.,v);',
 'vec3 c=mix(vec3(.029,.105,.146),vec3(.24,.37,.41),crest*.75+spray*.19)*(1.+fl*.46);',
 'gl_FragColor=vec4(c,spray*lifetime*feather*mix(.12,.42,crest));',OUT,'}'
].join('\n');
function splashSheet(){
 const v=[],ix=[],N=58,M=5;
 for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
  v.push(i*TAU/N,j/M,0);
  if(i&&j){const n=i*(M+1)+j,prev=n-M-1;ix.push(prev-1,prev,n,n,n-1,prev-1);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);return g;
}
function seaGeometry(){
 const size=244,N=198;
 const g=new T.PlaneGeometry(size,size,N,N);g.rotateX(-Math.PI/2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i);
  p.setX(i,x*(.23+.77*Math.pow(Math.abs(x)/(size*.5),1.82)));
  p.setZ(i,z*(.23+.77*Math.pow(Math.abs(z)/(size*.5),1.82)));
 }
 p.needsUpdate=true;return g;
}
function horizonMesh(){
 const r=seeded(8130),v=[],idx=[];
 for(let i=0;i<74;i++){
  const x=-540+i*15,z=197+8*Math.cos(i*.63)+r()*14;
  let y=0;
  if(i<26||i>50)y=.08+3.50*Math.pow(r(),2)+Math.max(0,2.7*Math.cos(i*.14)-.71);
  v.push(x,-.12,z,x,y,z+3);
  if(i>0){let q=i*2;idx.push(q-2,q-1,q,q,q-1,q+1);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);
 return new T.Mesh(g,new T.MeshBasicMaterial({color:0x2a3941,side:T.DoubleSide,fog:true}));
}
export class Weather{
 constructor(scene,quality=1){
  this.scene=scene;this.r=seeded(44271);this.camPos=new T.Vector3();this.boltP=new T.Vector3(-14,15,36);
  this.f={value:0};const common={fl:this.f,tm:{value:0},bolt:{value:this.boltP}};
  const sky=new T.Mesh(new T.SphereGeometry(510,28,16),new T.ShaderMaterial({vertexShader:SKY_VS,fragmentShader:SKY_FS,side:T.BackSide,depthWrite:false,uniforms:{...common,ux:{value:0}}}));
  sky.renderOrder=-90;sky.frustumCulled=false;scene.add(sky);this.sky=sky;
  this.u={...common,crest:{value:9.8},boat:{value:new T.Vector3()},hit:{value:new T.Vector2()},impactAge:{value:-1}};
  const sea=new T.Mesh(seaGeometry(),new T.ShaderMaterial({vertexShader:WATER_VS,fragmentShader:WATER_FS,uniforms:this.u,side:T.DoubleSide}));
  sea.frustumCulled=false;sea.renderOrder=-50;scene.add(sea);
  scene.add(horizonMesh());
  this.wind={value:.32};const n=quality<1?970:1660,pts=[],rnd=[],tip=[];
  for(let i=0;i<n;i++){
    const x=this.r()*68,y=this.r()*20,z=this.r()*79,a=this.r();
    pts.push(x,y,z,x,y,z);rnd.push(a,a);tip.push(0,1);
  }
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(pts,3));rg.setAttribute('rnd',new T.Float32BufferAttribute(rnd,1));rg.setAttribute('tip',new T.Float32BufferAttribute(tip,1));
  const drops=new T.LineSegments(rg,new T.ShaderMaterial({vertexShader:RAIN_VS,fragmentShader:RAIN_FS,transparent:true,depthWrite:false,uniforms:{...common,home:{value:this.camPos},wind:this.wind}}));
  drops.renderOrder=6;drops.frustumCulled=false;scene.add(drops);
  this.sparks=[];this.max=480;this.pos=new Float32Array(this.max*3);this.op=new Float32Array(this.max);this.size=new Float32Array(this.max);
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(this.pos,3));sg.setAttribute('alive',new T.BufferAttribute(this.op,1));sg.setAttribute('scale',new T.BufferAttribute(this.size,1));sg.setDrawRange(0,0);
  const spray=new T.Points(sg,new T.ShaderMaterial({vertexShader:SPRAY_VS,fragmentShader:SPRAY_FS,transparent:true,depthWrite:false,uniforms:{fl:this.f}}));
  spray.frustumCulled=false;spray.renderOrder=7;this.spray=spray;scene.add(spray);
  this.sheetU={hitPoint:{value:new T.Vector3()},surfaceSlope:{value:new T.Vector2()},age:{value:-1},fl:this.f};
  this.sheet=new T.Mesh(splashSheet(),new T.ShaderMaterial({uniforms:this.sheetU,vertexShader:SHEET_VS,fragmentShader:SHEET_FS,side:T.DoubleSide,transparent:true,depthWrite:false}));
  this.sheet.visible=false;this.sheet.frustumCulled=false;this.sheet.renderOrder=6.5;scene.add(this.sheet);
  this.flashAt=-9;this.hitAt=-11;this.paths=[];this.bolts=[];
  for(let j=0;j<3;j++){
    const g=new T.BufferGeometry();
    const m=new T.MeshBasicMaterial({color:[0x91c8ff,0xcfeeff,0xfcffff][j],transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
    const obj=new T.Mesh(g,m);obj.visible=false;obj.frustumCulled=false;obj.renderOrder=5;scene.add(obj);this.bolts.push(obj);
  }
 }
 bolt(t,x,z,seed,soft=false){
   this.flashAt=t;this.soft=soft;this.boltP.set(x,11,z);
   const r=seeded(seed),paths=[],main=[];
   let a=new T.Vector3(x+(r()-.5)*14,32+r()*5,z+3);
   const end=new T.Vector3(x+(r()-.5)*1.6,0,z);
   for(let i=0;i<=18;i++){
     const k=i/18;
     main.push(a.clone().lerp(end,k).add(new T.Vector3(i&&i<18?(r()-.5)*3.9:0,(r()-.50)*.6,(r()-.5)*2.5)));
   }
   paths.push({p:main,w:1.0});
   for(const i of [3,6,8,11,13,15]){
     const p=[main[i].clone()],s=r()<.5?-1:1,n=3+Math.floor(r()*5);
     for(let j=0;j<n;j++)p.push(p[j].clone().add(new T.Vector3(s*(.7+r()*2.3)+(r()-.5)*.64,-.66-r()*2.1,(r()-.5)*2.2)));
     paths.push({p,w:.27+r()*.25});
     if(i<13&&n>4)paths.push({p:[p[2],p[2].clone().add(new T.Vector3(s*2.14,-.99,1.7)),p[2].clone().add(new T.Vector3(s*4.2,-1.77,2.9))],w:.13});
   }
   this.paths=paths;
   for(let layer=0;layer<3;layer++){
      const o=this.bolts[layer],width=[.42,.132,.039][layer],verts=[];
      for(const q of paths)for(let i=1;i<q.p.length;i++){
        const A=q.p[i-1],B=q.p[i];
        const r=new T.Vector3(B.y-A.y,-(B.x-A.x),.04).normalize().multiplyScalar(width*q.w*(1-.50*i/q.p.length));
        const c=A.clone().sub(r),d=A.clone().add(r),e=B.clone().sub(r),f=B.clone().add(r);
        for(const a of [c,d,e,d,f,e])verts.push(a.x,a.y,a.z);
      }
      o.geometry.dispose();o.geometry=new T.BufferGeometry();o.geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
   }
 }
 emit(x,y,z,amount,strength=1){
  for(let j=0;j<amount;j++){
    const r=this.r,a=r()*TAU,sp=(.5+3.6*r())*strength;
    this.sparks.push({x:x+(r()-.5)*.45,y:y+.02+r()*.13,z:z+(r()-.5)*.45,
      vx:Math.cos(a)*sp+.53,vy:(.84+r()*3.22)*strength,vz:Math.sin(a)*sp,v:.45+r()*.36,m:.65+r()*.7,s:.08+r()*.068,age:0});
  }
  if(this.sparks.length>this.max)this.sparks.splice(0,this.sparks.length-this.max);
 }
 splash(t,x,y,z){this.hitAt=t;this.u.hit.value.set(x,z);this.sheetU.hitPoint.value.set(x,y,z);this.emit(x,y,z,138,1.19);}
 reset(){this.flashAt=-9;this.hitAt=-11;this.sparks.length=0;this.paths.length=0;this.u.impactAge.value=-1;}
 step(t,dt,cam,x,z,yaw,crest,rough){
  const elapsed=t-this.flashAt,a=Math.max(0,elapsed);
  const pulse=elapsed<0?0:Math.exp(-a*7.6)+.48*Math.exp(-Math.pow((a-.129)/.038,2))+.19*Math.exp(-Math.pow((a-.264)/.047,2));
  this.f.value=pulse*(this.soft?.27:.91);this.u.tm.value=t;this.u.crest.value=crest;
  this.u.boat.value.set(x,z,yaw);this.wind.value=rough;this.u.impactAge.value=t-this.hitAt;
  this.camPos.set(cam.position.x,Math.max(.0,cam.position.y*.31),cam.position.z);
  for(const [i,b] of this.bolts.entries()){
   b.visible=elapsed>=0&&elapsed<(this.soft?.55:.37);
   b.material.opacity=Math.min(1,pulse)*[.25,.61,.94][i]*(this.soft?.61:1);
  }
  this.sheetU.age.value=t-this.hitAt;this.sheet.visible=this.sheetU.age.value>=0&&this.sheetU.age.value<.58;
  if(this.sheet.visible){
   const hit=this.sheetU.hitPoint.value,d=.25;
   hit.y=seaAt(hit.x,hit.z,t,crest);
   this.sheetU.surfaceSlope.value.set(
     (seaAt(hit.x+d,hit.z,t,crest)-seaAt(hit.x-d,hit.z,t,crest))/(2*d),
     (seaAt(hit.x,hit.z+d,t,crest)-seaAt(hit.x,hit.z-d,t,crest))/(2*d));
  }
  this.spray.position.set(0,0,0);
  for(let i=this.sparks.length-1;i>=0;i--){
   const b=this.sparks[i];b.age+=dt;
   b.vy-=9.81*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
   if(b.age>b.m||b.y<seaAt(b.x,b.z,t,crest,false)-.15)this.sparks.splice(i,1);
  }
  this.spray.geometry.setDrawRange(0,this.sparks.length);
  this.sparks.forEach((b,i)=>{const p=i*3;this.pos[p]=b.x;this.pos[p+1]=b.y;this.pos[p+2]=b.z;this.op[i]=Math.min(b.age*35,1)*b.v*(1-b.age/b.m);this.size[i]=b.s;});
  for(const a of Object.values(this.spray.geometry.attributes))a.needsUpdate=true;
  return this.f.value;
 }
}
