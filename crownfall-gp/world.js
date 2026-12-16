"use strict";
const off=(w,h)=>{let c=document.createElement("canvas");c.width=w;c.height=h;return c};
const grad=(a,x,y,X,Y,...colors)=>{const g=a.createLinearGradient(x,y,X,Y);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g};
function box(a,x,y,w,h,c){a.fillStyle=c;a.fillRect(x,y,w,h)}
function oval(a,x,y,w,h,c){a.fillStyle=c;a.beginPath();a.ellipse(x,y,w,h,0,0,TAU);a.fill()}
function line(a,x,y,X,Y,w,c){a.lineWidth=w;a.strokeStyle=c;a.beginPath();a.moveTo(x,y);a.lineTo(X,Y);a.stroke()}
function poly(a,c,...p){a.fillStyle=c;a.beginPath();a.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)a.lineTo(p[i],p[i+1]);a.closePath();a.fill()}
function glowMap(color){let s=off(128,128),a=s.getContext("2d"),g=a.createRadialGradient(64,64,0,64,64,64);for(let [p,t] of [[0,.94],[.06,.63],[.17,.29],[.45,.09],[1,0]])g.addColorStop(p,"rgba("+color+","+t+")");box(a,0,0,128,128,g);return s}
const warm=glowMap("255,151,49"),cold=glowMap("84,207,255"),red=glowMap("255,18,8"),sun=glowMap("255,215,160"),shade=glowMap("9,3,9");
function glow(a,o,x,y,w,h=w,c=1){let prev=a.globalCompositeOperation,al=a.globalAlpha;a.globalAlpha*=c;a.globalCompositeOperation=o===shade?"source-over":"lighter";a.drawImage(o,x-w,y-h,2*w,2*h);a.globalCompositeOperation=prev;a.globalAlpha=al}
function texture(){
 let s=off(1024,1024),a=s.getContext("2d");box(a,0,0,1024,1024,"#474147");
 for(let y=0;y<1024;y+=32)for(let x=-32*(y/32%2);x<1024;x+=64){
  let g=rand(x+y*.0125),h=rand(y+x*41.2);let b=78+~~(g*20);
  let u=x+.8,v=y+.8;a.fillStyle="rgb("+b+","+(b-4)+","+(b-2)+")";a.beginPath();a.roundRect(u,v,62.4,30.4,[2+h*3,4,2,g*4+1]);a.fill();
  line(a,u+4,v+1,u+58,v+1,.8,"rgba(255,245,230,.19)");line(a,u+3,v+30,u+60,v+30,1.1,"rgba(14,13,17,.22)")
 }
 let r=a.getImageData(0,0,1024,1024),d=r.data;let n=7728;
 for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
  let p=(j*1024+i)*4;n=(n*16807)%2147483647;
  let u=TAU*i/1024,v=TAU*j/1024;
  const sc=sin(u*3+cos(v*3)*1.7)+.72*cos(v*4+sin(u*7))+sin(u*11+v*13)*.25+cos(v*19+u*27)*.1;
  const wet=clamp(.53+sc*.48),tone=(n/2147483647-.5)*28+sc*4;
  d[p]+=tone;d[p+1]+=tone;d[p+2]+=tone+wet*10;d[p+3]=222-wet*95;
 }
 a.putImageData(r,0,0);return s
}
function skyline(night){
 let s=off(2200,840),a=s.getContext("2d"),n=night;
 box(a,0,0,2200,840,grad(a,0,90,0,760,...(n?["#0d1624","#233756","#697580","#b19b95"]:["#4a526d","#c98c86","#f7c796","#e8ac7b"])));
 glow(a,sun,1010,529,406,270,n?.14:.82);
 for(let i=0;i<240;i++){let x=rand(i)*2200,y=rand(i+234)*502;glow(a,shade,x,y,35+rand(i+2345)*276,2+rand(i+365)*68,.14)}
 for(let j=0;j<3;j++){
  a.beginPath();a.moveTo(0,840);
  for(let i=0;i<=2200;i+=7){
   let y=517+j*65+sin(i*.012+j*5)*57+sin(i*.038+j*7)*17+rand(i)*12+cos(i*.005)*47;a.lineTo(i,y)
  }a.lineTo(2200,840);a.fillStyle=n?["#3e5069","#353e50","#283241"][j]:["#aa7370","#825863","#694352"][j];a.fill();
  for(let i=0;i<65;i++){
   let x=rand(i+j*47.7)*2200,h=70+rand(i+378.3)*182,w=16+rand(i+349)*32,y=800-h+j*42,c=n?"#253240":"#694352";
   box(a,x,y,w,h,c);box(a,x-2,y-6,w+4,10,c);
   poly(a,c,x-6,y,x+w*.5,y-w*1.9,x+w+6,y);line(a,x+w*.5,y-w*2,x+w*.5,y,1.6,c);
   for(let t=0;t<6;t++)if(rand(t+i)>.49)box(a,x+w*rand(i+t*677),y+t*23+14,3,7,"#f3b26d")
  }
 }return s
}
function blossom(seed){
 let s=off(640,720),a=s.getContext("2d"),t=seed;const rng=()=>rand(++t);
 let flowers=[];
 function branch(x,y,angle,len,r,n){
  let X=x+sin(angle)*len,Y=y-cos(angle)*len;
  a.lineCap="round";line(a,x,y,X,Y,r,"#291a1d");line(a,x-r*.22,y,X-r*.22,Y,r*.24,"#694340");
  if(n>0){branch(X,Y,angle+(rng()-.55)*.8,len*.79,r*.68,n-1);branch(X,Y,angle+(rng()>.5?1:-1)*(.32+rng()*.75),len*.73,r*.6,n-1);if(n<=3)branch(X,Y,angle+rng()*2-1,len*.72,r*.48,n-1)}
  if(n<3)flowers.push([X,Y])
 }
 branch(308,707,.065,156,38,6);
 for(let [x,y] of flowers)for(let j=0;j<28;j++){
   let p=rng()*TAU,r=4+rng()*49,X=x+cos(p)*r,Y=y+sin(p)*r*.77;
   let lum=clamp((1-Y/650)*.6+rng()*.54-(Y>y? .15:0));
   oval(a,X,Y,2+rng()*9,3+rng()*5,["#451a30","#79334e","#a24f6d","#cc748c","#eb9da7","#f7c6c6","#ffe2d6"][~~(lum*6.9)])
 }
 return s
}
function shop(japan){
 const s=off(1200,760),a=s.getContext("2d"),j=japan;
 box(a,0,0,1200,760,j?"#27171b":"#846352");
 for(let i=0;i<4;i++){
 let x=i*300;
 if(!j){poly(a,"#22181e",x-4,177,x+150,0,x+304,177);poly(a,"#c39676",x+20,160,x+150,18,x+280,160);line(a,x+150,18,x+150,155,15,"#271a1a")}
 for(let m=0;m<3;m++){
  let y=170+m*184;box(a,x,y,300,170,j?"#3c2322":"#94725d");box(a,x,y,15,176,"#241719");
  for(let t=0;t<(j?4:2);t++){
   const w=j?58:77,u=x+24+t*(j?67:130);box(a,u-6,y+12,w+12,131,"#21141a");let b=rand(u+y);
   box(a,u,y+21,w,114,grad(a,u,y+21,u,y+135,b>.28?"#dc8344":"#5a3533",b>.28?"#f9c783":"#9c573f"));
   for(let v=0;v<w;v+=13)box(a,u+v,y+21,3,114,"#351f20");for(let v=0;v<114;v+=24)box(a,u,y+21+v,w,3,"#351f20");
  }
  box(a,x,y-7,300,20,"#1a1116");box(a,x,y+155,300,30,"#130f14");
  if(j){for(let t=0;t<300;t+=8)box(a,x+t,y-12,6,19,"#473136")}
 }
 box(a,x+128,596,71,164,"#241720");
 for(let y=0;y<20;y++)line(a,x+128+y*3.5,599,x+128+y*3.5,755,1,"#51302b");
 for(let m=0;m<(j?4:1);m++){
  let u=x+18+m*72;oval(a,u,582,18,28,j?"#fd3828":"#e3923a");line(a,u-11,562,u-11,600,3,"#ffa357");glow(a,j?red:warm,u,582,72,74,.8)}
 }
 return s
}
function archArt(j){
 const s=off(1000,680),a=s.getContext("2d");
 if(j){
 for(let k of [190,810]){
  box(a,k-21,100,42,580,grad(a,k-20,0,k+20,0,"#421416","#ae3625","#461622"));box(a,k-24,604,48,76,"#1d1820");
  let u=k+(k<500?55:-55);box(a,u-1,184,2,101,"#392123");
  oval(a,u,262,27,44,"#c42f1d");glow(a,red,u,259,125,115);glow(a,warm,u,259,40)
 }
 box(a,85,74,830,45,"#7a251d");box(a,125,159,750,23,"#68231e");poly(a,"#21151b",37,26,500,63,963,26,928,73,500,100,72,73);
 }else{
 let g=grad(a,0,170,0,685,"#55443e","#735444","#ad7547");
 box(a,0,161,1000,519,g);for(let i=0;i<1000;i+=50)box(a,i,124,27,42,"#55443e");
 for(let i=0;i<2;i++){let x=i*815;box(a,x,75,185,605,g);for(let u=0;u<180;u+=45)box(a,x+u,39,27,38,"#59403d")}
 for(let y=78;y<677;y+=28)for(let i=0;i<1000;i+=52){if((i<185||i>820)||y>162){box(a,i-(y%56)*.5,y,51,27,"rgba(10,7,9,"+(rand(y+i)*.32)+")")}}
 for(let k of [187,813]){box(a,k-11,417,22,43,"#362027");oval(a,k,423,8,17,"#ffdfa1");glow(a,warm,k,423,210,230);glow(a,warm,k,537,200,213)}
 a.globalCompositeOperation="destination-out";a.beginPath();a.arc(500,481,286,PI,TAU);a.lineTo(786,680);a.lineTo(214,680);a.fill();
 a.globalCompositeOperation="source-over";a.beginPath();a.arc(500,481,292,PI,TAU);a.strokeStyle="#332127";a.lineWidth=14;a.stroke()
 }
 return s
}
function riderArt(i){
 let s=off(300,520),a=s.getContext("2d"),c=["#292533","#f4eee0","#b0242a"][i],st=grad(a,31,0,265,0,"#160f18","#75666a","#b1a998","#4b4950","#211a22");
 oval(a,150,286,69,155,"#100e12");oval(a,150,399,46,118,grad(a,104,0,196,0,"#181721","#423e44","#26232c","#090811"));
 for(let k of [-1,1]){
 line(a,150,92,150+k*85,120,47,st);line(a,150+k*83,120,150+k*113,191,36,st);line(a,150+k*49,227,150+k*83,342,45,st);oval(a,150+k*77,121,38,35,st);oval(a,150+k*83,341,21,29,"#151015")}
 oval(a,150,156,80,103,st);oval(a,150,47,35,43,st);
 poly(a,c,123,80,204,98,265,247,95,218);
 line(a,146,123,184,194,7,"#ddbc70");line(a,185,123,146,194,7,"#ddbc70");
 for(let k of [-1,1])line(a,150,257,150+52*k,237,8,"#ff2c18");
 return s
}
const road=texture(),skies=[skyline(0),skyline(1)],trees=[blossom(732),blossom(421),blossom(161)],shops=[shop(false),shop(true)],gates=[archArt(false),archArt(true)],bikes=[riderArt(0),riderArt(1),riderArt(2)];
let W=0,H=0,F=0,ox=0,hz=0,eye=0,focus=0,scene=off(1,1),a=scene.getContext("2d"),bg=off(1,1),back=bg.getContext("2d"),scale=1;
let pixelBudget=1780000;
function resize(){
 let dpi=min(devicePixelRatio||1,Math.sqrt(pixelBudget/(innerWidth*innerHeight)),2.2);
 W=canvas.width=scene.width=bg.width=Math.round(innerWidth*dpi);
 H=canvas.height=scene.height=bg.height=Math.round(innerHeight*dpi);
 scale=min(W/1300,H/730);
}
resize();window.addEventListener("resize",resize);


// Original high-detail atlases are streamed in over the instant procedural stand-ins.
function bitmap(name){return new Promise((ok,no)=>{let i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src="art/"+name+".jpg"})}
async function alphaArt(name){
 let [rgb,mask]=await Promise.all([bitmap(name+"RGB"),bitmap(name+"A")]);
 const w=rgb.width,h=rgb.height,c=off(w,h),s=c.getContext("2d",{willReadFrequently:true});
 s.drawImage(mask,0,0);let m=s.getImageData(0,0,w,h).data;s.drawImage(rgb,0,0);let d=s.getImageData(0,0,w,h);
 for(let i=0;i<m.length;i+=4)d.data[i+3]=clamp((m[i]-8)*1.07,0,255);
 s.putImageData(d,0,0);return c
}
const artReady=Promise.allSettled([
 bitmap("townRGB").then(img=>shops[0]=img),
 bitmap("shojiRGB").then(img=>shops[1]=img),
 bitmap("hillsRGB").then(img=>{
   skies[0]=img;let c=off(img.width,img.height),g=c.getContext("2d");g.drawImage(img,0,0);let data=g.getImageData(0,0,img.width,img.height),d=data.data;
   for(let i=0;i<d.length;i+=4){let l=d[i]*.26+d[i+1]*.55+d[i+2]*.19;d[i]=l*.18;d[i+1]=l*.29;d[i+2]=l*.44}
   g.putImageData(data,0,0);skies[1]=c
 }),
 alphaArt("sakura").then(img=>{
   for(let i=0;i<3;i++){
    let c=off(570,476),g=c.getContext("2d");g.translate(285,474);g.rotate((i-1)*.11);
    g.drawImage(img,-210,-415,420,415);
    g.globalCompositeOperation="source-atop";
    box(g,-290,-480,580,510,["#6121382f","#310f2243","#91616f2c"][i]);trees[i]=c;
   }
 }),
 alphaArt("castle").then(img=>gates[0]=img),
 alphaArt("bikes").then(img=>{
  for(let [i,x,X] of [[0,0,254],[1,256,522],[2,504,768]]){
   let c=off(X-x,512),g=c.getContext("2d");g.drawImage(img,-x,0);
   g.globalCompositeOperation="destination-out";
   if(i===1)poly(g,"black",X-x,0,247,0,247,194,266,216);
   if(i===2)poly(g,"black",0,175,24,211,18,318,0,327);
   bikes[i]=c;
   // Distinct liveries for six entrants, preserving specular detail and red tail lamps.
   let q=off(c.width,c.height),r=q.getContext("2d");r.drawImage(c,0,0);
   let im=r.getImageData(0,0,c.width,c.height),d=im.data;
   for(let j=0;j<d.length;j+=4){
    let v=j/(c.width*4);
    if(v>298||!d[j+3]||(v>196&&v<235&&d[j]>150&&d[j+1]<80))continue;
    let l=d[j]*.36+d[j+1]*.52+d[j+2]*.12;
    const shade=i===0?[.7,1.35,1.92]:i===1?[1.21,.91,.58]:[.91,.76,1.49];
    const amount=clamp((287-v)/61)*.84;
    d[j]=mix(d[j],l*shade[0],amount);d[j+1]=mix(d[j+1],l*shade[1],amount);d[j+2]=mix(d[j+2],l*shade[2],amount)
   }
   r.putImageData(im,0,0);bikes[i+3]=q;
  }
 })
]);
let posX=new Float32Array(171),heading=new Float32Array(171),baseD=0,camX=0;
function roadX(z){
 let t=clamp(z,0,168),q=t|0;return mix(posX[q],posX[q+1],t-q)
}
function project(z,x=0,y=0){
 let f=F/max(.32,z);return [ox+(x+roadX(z)-camX)*f,hz+(eye-y)*f,f]
}
function camera(){
 const phone=W/H<1.05,attract=mode==="title";
 focus=attract?5.8:(phone?5.7:4.9)+speed*.012+nitro*.29;
 F=min(H*(attract?1.09:1.10),W*(phone?1.52:1.19))*(1-nitro*.061);
 baseD=distance-focus;camX=lateral-(phone?.047:.16)*velX+(attract?(phone?.2:1.35)+.27*sin(simTime*.4):0);
 hz=H*(phone?.42:.423)+H*(.0025*speed/30*sin(wind*.62)+.006*shake*sin(simTime*61));
 eye=(H*(phone?.768:.894)-hz)*focus/F;ox=W*.5+F*(shake*.012*sin(simTime*67)-bank*(phone?.018:.065));
 let v=0,x=0;
 for(let i=0;i<171;i++){posX[i]=x;heading[i]=v;v+=.0122*curve(baseD+i);x+=v}
}
function sky(){
 const zoom=max(W/1790,H*.00116),sW=2440*zoom,sH=910*zoom,displace=(205+bank*78+camX*6+cos(distance*TAU/trackLen)*112)*zoom;
 let y=hz-sH*.798;
 box(back,0,0,W,H,"#69525b");
 for(let i=0;i<(rain>.001?2:1);i++){
  back.globalAlpha=i?rain:1;for(let x=(W-sW)/2-displace;x<W;x+=sW-1)back.drawImage(skies[i],x,y,sW,sH)
 }
 back.globalAlpha=1;glow(back,warm,ox+roadX(90)*F/90,hz-.01*H,.64*W,.32*H,.22*(1-rain))
}
function plaza(loc){const v=mod(loc,trackLen);if(v>534&&v<725)return 6.9*sin(PI*(v-534)/191)**2;if(v>802&&v<928)return 4*sin(PI*(v-802)/126)**2;return 0}
function faces(t,z,Z,side,japan,idx){
 const rw=8.5,ht=7.6+(idx%4)*.81,tx=shops[japan?1:0];
 let near=project(z,side*(rw+plaza(z+baseD))),far=project(Z,side*(rw+plaza(Z+baseD)));
 if((near[0]<0&&far[0]<0)||(near[0]>W&&far[0]>W))return;
 let x1=near[0],x2=far[0],num=min(72,max(1,Math.ceil(abs(x1-x2)/max(5,H*.007))));
 let s=tx.width;
 let lane=side<0?0:2;
 let u0=mod((baseD+z+lane*4)/20+.0001,1),du=(Z-z)/20;
 for(let i=0;i<num;i++){
  let u=i/num,v=(i+1)/num;
  let x=mix(x1,x2,u),X=mix(x1,x2,v),y=mix(near[1],far[1],u),Y=mix(near[1],far[1],v);
  if(min(x,X)>W||max(x,X)<0)continue;
  let k=mix(near[2],far[2],(u+v)*.5),t0=(1/(1/z*(1-u)+1/Z*u)-z)/(Z-z),t1=(1/(1/z*(1-v)+1/Z*v)-z)/(Z-z);
  let sx=mod(u0+du*t0,1)*s,sw=min((t1-t0)*du*s+.5,s-sx);
  if(sw>.001){let dx=X-x;
    const high=ht*(1+(side<0?.095:-.04)*sin(idx*3.58))
    const r=Math.sign(dx),pitch=clamp((Y-y)/(abs(dx)+.0001),-2,2);
    const roof=clamp((Y-y)*(1-high/eye)/(abs(dx)+.0001),-2,2);
    t.setTransform(r,pitch,0,1,x,y);
    t.drawImage(tx,sx,tx.height*.27,sw,tx.height*.73,-.65,-k*ht*.73,abs(dx)+1.26,k*ht*.73+2);
    const eaves=y-(y-hz)/eye*high;
    t.setTransform(r,roof,0,1,x,eaves-1);
    t.drawImage(tx,sx,0,sw,tx.height*.35,-.6,0,abs(dx)+1.24,k*(high-ht*.66)+3)
  }
 }
 t.setTransform(1,0,0,1,0,0);
 let lx=side*7.3,L=project(z,lx+side*plaza(z+baseD)),R=project(Z,lx+side*plaza(Z+baseD));
 poly(t,"#312528",...near.slice(0,2),...far.slice(0,2),R[0],R[1],L[0],L[1]);
 line(t,L[0],L[1],R[0],R[1],max(.7,L[2]*.07),"#b18a72");
 let fog=clamp(z/185,0,.74);
 poly(t,"rgba(32,17,21,"+(.24+.07*rain+.1*rand(idx+side))+")",x1,near[1],x1,near[1]-ht*near[2],x2,far[1]-ht*far[2],x2,far[1]);
 if(fog>.08)poly(t,"rgba(194,147,129,"+(fog*.7)+")",x1,near[1],x1,near[1]-ht*near[2],x2,far[1]-ht*far[2],x2,far[1])
}
function street(){
 let maxZ=140,atFront=[];
 for(let j=0;j<42;j++){
  let id=Math.floor((baseD+maxZ)/4)-j,start=id*4-baseD,end=start+4;
  if(end<=.9)break;
  start=max(.96,start);let loc=mod(id*4,trackLen),japan=loc>182&&loc<508;
  for(let q of [-1,1])faces(back,start,end,q,japan,mod(Math.floor(id/4),8));
  for(let m of arches){
   let z=mod(m-baseD,trackLen);
   if(z>start&&z<=end){
    let [x,y,k]=project(z),tr=torii.includes(m),w=k*(tr?23.5:40.5),h=w*(tr?.57:.49);
    back.globalAlpha=clamp(1-(z-49)/165);back.drawImage(gates[tr?1:0],x-w/2,y-h*.98,w,h);back.globalAlpha=1;
    for(let side of [-1,1]){
      let u=x+side*(tr?.245:.212)*w;
      glow(back,warm,u,y-h*(tr?.58:.20),k*3.3,k*3,.96);
      glow(back,warm,u,y-k*.15,k*4,k*1.55,.48)
    }
   }
  }
  if(start<1.3)continue;
  for(let side of [-1,1]){
   const [x,y,k]=project(start,side*(7.37+plaza(start+baseD))),rng=rand(id*side+4);
   if(x<-k*5||x>W+k*5)continue;
   if(loc>573&&loc<696&&mod(id,3)===0){
      const u=x-side*k*.53;
      line(back,x,y,x,y-4.4*k,.085*k,"#332121");
      line(back,x,y-4.35*k,u,y-4.35*k,.062*k,"#856441");
      let g=side<0?"#771827":"#243148";
      poly(back,g,u-.33*k,y-4.3*k,u+.33*k,y-4.3*k,u+.33*k,y-2.41*k,u,y-2.13*k,u-.33*k,y-2.41*k);
      poly(back,"#dbb977",u,y-4*k,u+.14*k,y-3.4*k,u,y-2.86*k,u-.14*k,y-3.4*k);
     }
   const tree=(mod(id,8)===(side>0?4:5)||loc===24)&&!(loc>533&&loc<701);
   if(tree){
    let h=k*(6.75+2.4*rng),w=h*(1.05+rand(id)*.27);
    const drawTree=()=>{
     back.save();back.translate(x,y);back.scale(side,1);back.drawImage(trees[~~(rng*3)],-w*.5,-h,w,h);back.restore();oval(back,x,y,k*.58,k*.105,"#271a1b")
    };
    if(start<37&&!arches.some(m=>{let t=mod(m-baseD,trackLen);return t>1.35&&t<start}))atFront.push(drawTree);else drawTree()
   }else if(id%2===0){
    const u=x-side*k*.32,Y=y-k*(japan?3.4:2.7);
    line(back,x,y,x,Y,k*.072,"#221719");line(back,x,Y,u,Y,k*.09,"#19131a");
    if(japan){
     oval(back,u,Y+.23*k,.21*k,.28*k,"#f33625");glow(back,red,u,Y+.23*k,k*1.34,k*1.25,.85)
    }else{
     box(back,u-k*.10,Y+.01*k,k*.2,k*.35,"#ffe59d");line(back,u-k*.12,Y+k*.35,u+k*.12,Y+k*.35,k*.056,"#382025")
    }
    glow(back,warm,u,Y+k*.2,k*1.5,k*1.9,.88)
   }
  }
 }
 for(const tree of atFront)tree()
}
function ground(){
 // Puddle reflection and perspective-correct row mapping of individual wet cobbles.
 let pos=hz|0;
 box(a,0,pos,W,H-pos,grad(a,0,pos,0,H,"#956f63","#373343","#261f28"));
 let s=max(1,Math.ceil(H/(pixelBudget<770000?330:535))),u=64;
 a.globalAlpha=.78;
 for(let y=pos+1;y<H;y+=s){
   let z=eye*F/(y-hz),k=F/z,rip=(sin(z*7+wind*7)+cos(z*11+wind*11))*max(1,W*.0019),src=clamp(hz-(y-hz)*.69+rip,0,H-2);
   a.drawImage(bg,0,src,W,2,rip,y,W,s+1)
 }
 a.globalAlpha=1;
 for(let y=pos+max(1,~~(F*eye/137));y<H;y+=s){
  let z=eye*F/(y-hz),k=F/z,size=k*7,sy=mod(-(baseD+z)*1024/7,1024),x=mod(ox+(roadX(z)-camX)*k,size)-size;
  if(size<15)continue;
  let sh=clamp(146*z*s/max(1,y-hz),1,90);
  for(;x<W;x+=size)a.drawImage(road,0,sy,1024,min(1024-sy,sh),x,y,size+.5,s)
 }
 box(a,0,hz,W,H-hz,grad(a,0,hz,0,H,"rgba(159,128,115,.26)","rgba(14,15,27,.08)","rgba(20,15,23,.49)"));
 for(let i=0;i<9;i++){
  let z=mod(i*8-baseD,72)+.5,k=F/z,p=mod(z+baseD,trackLen);
  for(let sign of [-1,1]){
    let [x,y]=project(z,sign*(6.86+plaza(z+baseD)));glow(a,p>177&&p<516?red:warm,x,y+k*.27,k*1.19,k*1.9,.44)
  }
 }
 for(let m of gateList){
  let z=mod(m-baseD,trackLen);if(z<2||z>80)continue;
  for(let side of [-1,1]){let [x,y,k]=project(z,side*5.94);glow(a,warm,x,y+.7*k,k*3.3,k*1.64,.63);glow(a,sun,x,y+.46*k,1.6*k,.26*k,.63)}
 }
 let c=mod(-baseD,trackLen);
 if(c>1&&c<65)for(let i=-14;i<14;i++)for(let j=0;j<2;j++){
  let p=project(c+.44*j,i*.5),q=project(c+.44*j+.44,i*.5),v=project(c+.44*j+.44,i*.5+.5),w=project(c+.44*j,i*.5+.5);
  poly(a,(i+j)%2?"rgba(241,215,172,.56)":"rgba(20,16,24,.63)",p[0],p[1],q[0],q[1],v[0],v[1],w[0],w[1])
 }
}
function rider(x,z,id,tilt,speed,isPlayer){
 if(z<1.15||z>115)return;
 let [X,Y,k]=project(z,x),h=k*(isPlayer?1.86:1.81),w=h*.72;
 if(X<-w||X>W+w)return;
 const n=[0,1,2,0,2,1][id],sprite=(id>=3&&bikes[n+3])||bikes[n],hot=isPlayer&&brake;
 let heel=Y+.008*h*sin(21*simTime+id)*clamp(speed/29);
 glow(a,shade,X,Y-h*.032,w*1.07,h*.18,.91);
 oval(a,X,Y-h*.026,w*.25,h*.037,"rgba(12,7,12,.72)");
 glow(a,red,X,Y,w*.38,h*.38,hot?.71:.32);
 if(speed>10)for(let i=0;i<8;i++){
  const q=mod(rand(i+id*148)+simTime*3.1,1),sg=i%2?1:-1;
  glow(a,sun,X+sg*w*(.1+q*.21),Y+h*(q*.12-.07),h*.16*q,h*.08*q,q*.14)
 }
 a.save();a.translate(X,heel);a.rotate(tilt*.44);
 // Motion is tied to speed; upper cape and helmet move independently of the tire contact.
 let offX=[.565,.456,.457][n];
 a.globalAlpha=clamp(1-(z-8)/161,.38,1);
 if(id>=3)a.scale(-1,1);
 if(speed<2||z>22)a.drawImage(sprite,-w*offX,-h,w,h*1.006);
 else{
  // Flex the upper silhouette in the wind, leaving contact patch fixed.
  const slices=16;
  for(let q=0;q<slices;q++){
   const nudge=(.014*w*sin(simTime*13+q*.68+id*2.7)+tilt*w*.112*(id>=3?-1:1))*clamp(1-q/10)*clamp(speed*.045);
   a.drawImage(sprite,0,q*sprite.height/slices,sprite.width,sprite.height/slices,-w*offX+nudge,q*h*1.006/slices-h,w,h*1.006/slices+.62)
  }
 }
 a.globalAlpha=1;
 if(isPlayer&&nitro>.03){
  glow(a,cold,w*.24,-h*.266,h*.23,h*.41,nitro);glow(a,cold,-w*.26,-h*.266,h*.23,h*.41,nitro)
 }
 glow(a,red,0,-h*.568,.245*h,.1*h,hot?.92:.54);glow(a,red,0,-h*.572,.4*h,.033*h,hot?.84:.33);
 a.restore();
 if(isPlayer&&speed>16&&abs(tilt)>.58)for(let i=0;i<8;i++){
   const v=mod(simTime*2.56+rand(i),1),u=X-tilt*h*(.25+v*.21),rt=Y-.09*h+v*h*.085;
   line(a,u,rt,u+v*.043*h,rt+v*.03*h,max(1,h*.005),"rgba(255,206,120,"+(.75*(1-v))+")")
 }
}
function renderWorld(){
 camera();sky();street();a.drawImage(bg,0,0);
 
 // Trace the road itself before rendering any mirror fragments. Gate and wall bases remain opaque.
 a.save();a.beginPath();
 let left=-W*5,right=W*5,roadPts=[];
 for(let z=1;z<=140;z++){
   const b=7.28+plaza(z+baseD);const [x,y,k]=project(z,-b);left=max(left,x);right=min(right,x+b*2*k);
   if(right<left)break;
   a.lineTo(left,y);roadPts.push([right,y])
 }
 for(let i=roadPts.length-1;i>=0;i--)a.lineTo(...roadPts[i]);
 a.closePath();a.clip();ground();a.restore();
 if(nitro>.02){
   a.save();a.globalAlpha=nitro*.13;
   a.beginPath();a.rect(0,0,W,H);a.ellipse(W/2,H*.63,W*.27,H*.56,0,0,TAU,true);a.clip('evenodd');
   for(let i=1;i<=2;i++)a.drawImage(scene,-W*.004*i,-H*.0035*i,W*(1+.008*i),H*(1+.008*i));
   a.restore()
 }
 let sorted=[{z:distance,x:lateral,i:0,speed,lean},...rivals].sort((b,c)=>c.z-b.z);
 for(let b of sorted)rider(b.x,b.z-baseD,b.i,b.lean,b.speed,b.i===0);
 ctx.save();ctx.translate(W/2,H/2);ctx.rotate(-lean*.032);ctx.scale(1.016+abs(lean)*.047,1.016+abs(lean)*.047);ctx.drawImage(scene,-W/2,-H/2);ctx.restore();
 
 if(rain>.01)box(ctx,0,0,W,H,"rgba(7,23,53,"+(.4*rain)+")");
 for(let i=0;i<46;i++){
  let p=mod(rand(754+i)+simTime*.053+wind*.007,1),x=(rand(i)*1.3-.15)*W+sin(simTime+i)*.036*W+(i%2?.12:-.12)*W*p,y=H*p*.85,r=H*(.0015+p*.003)*(.45+rand(i+78));
  oval(ctx,x,y,r,max(.26,r*abs(cos(i+simTime*4))),"rgba(255,188,188,"+(p*.54)+")")
 }
 if(rain>.03)for(let i=0;i<340;i++){
  let x=mod(rand(i)*W+simTime*H*.25,W),y=mod(rand(i+128)*H+simTime*H*(1.6+rand(i+58)),H),s=(.008+rand(i+13)*.035)*H;
  line(ctx,x,y,x+(x/W-.3)*s,y+s,.84,"rgba(185,216,240,"+(.28*rain)+")")
 }
 const f=ctx.createRadialGradient(W*.5,H*.47,H*.19,W*.5,H*.47,Math.hypot(W,H)*.55);
 f.addColorStop(0,"rgba(14,9,18,0)");f.addColorStop(1,hurt>.1?"rgba(154,40,15,.52)":"rgba(12,7,15,.6)");box(ctx,0,0,W,H,f)
}
