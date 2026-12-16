"use strict";
const canvas=document.getElementById("race"), ctx=canvas.getContext("2d",{alpha:false});
const PI=Math.PI, TAU=2*PI, sin=Math.sin,cos=Math.cos, max=Math.max,min=Math.min,abs=Math.abs;
const clamp=(a,b=0,c=1)=>max(b,min(a,c)),mod=(a,b)=>(a%b+b)%b,mix=(a,b,t)=>a+(b-a)*t,rand=i=>mod(sin(i*137.3+5.8)*18041.735,1);
const trackLen=1080, roadW=6.8, gateList=[46,167,538,732,972],torii=[219,281,339,429,486],laps=2;
const arches=[...gateList,...torii].sort((a,b)=>a-b);
const bends=[[63,147,1.0],[216,310,1],[321,402,-.72],[427,500,.86],[553,692,1],[750,831,-.91],[847,955,1.1],[985,1041,.61]];
function curve(z){z=mod(z,trackLen);for(let [s,e,k] of bends)if(z>s&&z<e)return k*sin(PI*(z-s)/(e-s));return 0}
const colors=["#a4dbe3","#f3dcac","#ff8556","#a3c8ff","#ffc874","#ffc9cc"];
const names=["YOU","SOL","ROOK","FROST","VALE","EMBER"];
let mode="title",lateral=0,velX=0,speed=0,clock=0,simTime=0,distance=0,boost=1,boosting=false,brake=false,lean=0,shake=0,hurt=0,draft=0,rivals=[],rank=5,modeTime=0,best=0,showNote="",noteTime=0,lap=1,lastLap=0,lapTime=0,gear=1,muted=false,rain=0,bank=0,wind=0;
let riderId=0,palette=0,wasBoost=false,courseName="",nitro=0;
let keys=new Set(),touches=new Map(),zones=[],isTouch=matchMedia("(pointer:coarse)").matches;
let eventQueue=[],audioCtx=null,audioBus=null,engine=null,engine2=null,windNode=null,engineGain=null;
try{best=+localStorage.getItem("crownfall-gp.best")||0}catch{}
function reset(){
 lateral=velX=speed=clock=distance=lean=shake=hurt=draft=modeTime=noteTime=rain=bank=wind=nitro=0;
 boost=1;boosting=brake=wasBoost=false;rank=5;lap=1;lastLap=0;showNote="";gear=1;
 rivals=[[-2.2,2.4],[2.18,.2],[.05,7.8],[-3.2,10.7],[3.2,-1.7]].map(([x,z],i)=>({x,z,i:i+1,speed:0,lean:0,cooldown:0,target:x,side:0}));
}
reset();
const pressed=(...codes)=>codes.some(c=>keys.has(c)||[...touches.values()].includes(c));
function message(s,t=1.1){showNote=s;noteTime=t}
function sound(){
 if(!window.AudioContext&&!window.webkitAudioContext)return;
 if(audioCtx){audioCtx.resume().catch(()=>{});return}
 try{
 const a=audioCtx=new(window.AudioContext||window.webkitAudioContext)();
 audioBus=a.createGain();audioBus.gain.value=muted?0:.72;audioBus.connect(a.destination);
 const f=a.createBiquadFilter();f.type="lowpass";f.frequency.value=700;engineGain=a.createGain();engineGain.gain.value=.001;f.connect(engineGain);engineGain.connect(audioBus);
 engine=a.createOscillator();engine.type="sawtooth";engine.frequency.value=44;engine.connect(f);engine.start();engine2=a.createOscillator();engine2.type="triangle";engine2.frequency.value=88;engine2.connect(f);engine2.start();
 const b=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=b.getChannelData(0);let v=0;
 for(let i=0;i<d.length;i++){v=(v+(Math.random()-.5)*.4)*.89;d[i]=v}
 const noise=a.createBufferSource();noise.buffer=b;noise.loop=true;windNode=a.createGain();windNode.gain.value=.001;noise.connect(windNode);windNode.connect(audioBus);noise.start();
 }catch{}
}
function tone(freq,duration=.2,type="sine",end=freq,level=.14){
 if(!audioCtx||!audioBus)return;
 const a=audioCtx,t=a.currentTime,o=a.createOscillator(),v=a.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(level,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(v);v.connect(audioBus);o.start();o.stop(t+duration+.02);
}
function mixAudio(){
 if(!audioCtx||!audioBus||!engine)return;
 const t=audioCtx.currentTime,live=mode==="run"||mode==="count";
 audioBus.gain.setTargetAtTime(muted?0:.72,t,.035);
 let rpm=44+speed*1.6+(speed%10)*4.6+sin(simTime*22)*2+nitro*22;
 engine.frequency.setTargetAtTime(rpm,t,.07);engine2.frequency.setTargetAtTime(rpm*2.013,t,.07);
 windNode.gain.setTargetAtTime(live?.015+rain*.07+speed*.003+nitro*.12:0,t,.08);
 engineGain.gain.setTargetAtTime(live?.042+speed*.0017:0,t,.05)
}
function action(code){
 sound();
 if(code==="KeyM"){muted=!muted;mixAudio();return}
 if(code==="KeyR"||code==="start"||(["title","finish"].includes(mode)&&["Enter","Space","ArrowUp","KeyW"].includes(code))){
  reset();mode="count";modeTime=0;tone(455);return
 }
 if(code==="pause"||code==="KeyP"||code==="Escape"||code==="Enter"&&mode==="pause"){
  if(mode==="run"){mode="pause";keys.clear();touches.clear()}
  else if(mode==="pause")mode="run";
  mixAudio()
 }
}
function impact(side,strength){
 velX=side*max(2.6,strength*.6);speed=max(8,speed-strength);hurt=.36;shake=.9;boost=clamp(boost-.085);
 tone(95,.32,"triangle",21,.35);
}
function step(dt){
 if(mode==="pause"||mode==="finish")return;
 simTime+=dt;modeTime+=dt;
 if(mode==="count"){
  if(Math.floor(modeTime/.75)>Math.floor((modeTime-dt)/.75)&&modeTime<2.25)tone(455);
  if(modeTime>=2.25){mode="run";modeTime=0;message("RIDE",.68);tone(900,.38)}
 }
 if(mode!=="run")return;
 clock+=dt;noteTime-=dt;hurt=max(0,hurt-dt);shake=max(0,shake-dt*2.8);
 const k=curve(distance), turn=+pressed("KeyD","ArrowRight")-pressed("KeyA","ArrowLeft"),gas=pressed("KeyW","ArrowUp");
 brake=pressed("KeyS","ArrowDown");const desire=pressed("Space","ShiftLeft");
 if(!desire)wasBoost=false;
 boosting=desire&&boost>0&&!wasBoost&&!brake;
 if(boosting){boost=max(0,boost-dt*.31);if(boost===0)wasBoost=true;if(nitro<.014)tone(80,.57,"sine",570)}
 else boost=clamp(boost+dt*(.025+draft*.16+(abs(k)>.34&&turn*k>0?.04:0)));
 nitro=mix(nitro,+boosting,1-Math.exp(-dt*7));
 let target=brake?11:boosting?45:gas?35:31.7;
 speed=clamp(speed+clamp((target-speed)*1.3,brake?-25:-7,boosting?17:11)*dt,0,46);
 gear=clamp(1+Math.floor(speed/9),1,5);distance+=dt*speed;
 // A little centrifugal slip at the apex. Slower turns allow a tighter line.
 let pull=k*speed*speed*.0037;
 velX=mix(velX,turn*7.65-pull,1-Math.exp(-dt*(brake?8.8:5.7)));
 lateral+=velX*dt;
 lean=mix(lean,clamp(turn*.74+k*.36,-1,1),1-Math.exp(-dt*6));
 bank=mix(bank,k,1-Math.exp(-dt*3.8));wind+=speed*dt;
 let limit=roadW+plaza(distance);if(abs(lateral)>limit-.62){
  let side=-Math.sign(lateral);lateral=-side*(limit-.7);
  if(hurt<=0){impact(side,6.4);message("EDGE  /  −23 KM/H",.62)}else velX=side;
 }
 rank=1;draft=0;
 for(let b of rivals){
  b.cooldown=max(0,b.cooldown-dt);const v=b.z-distance,k2=curve(b.z+7);
  const pace=37.44-b.i*.67-abs(k2)*2.55+1.12*sin(b.z*.024+b.i*2.8)+clamp(-v*.17,-3.2,(b.i<=2?3.8:1.7))+(sin(b.z*.035+b.i*4.4)>.80&&v<5?2.3:0);
  b.speed+=clamp((pace-b.speed)*1.14,-11,15.5-b.i*.74)*dt;
  b.z+=b.speed*dt;const dx=b.x-lateral,dz=b.z-distance;
  let tx=clamp((2.65+plaza(b.z)*.39)*sin(b.z*.013+b.i*2.48)+.9*sin(b.z*.037+b.i*4.5)+k2*1.32,-5,5);
  if(abs(dz)<6&&abs(dx)<1.65)tx=mix(tx,clamp(lateral+Math.sign(dx||1)*2,-5.1,5.1),.85);
  for(let other of rivals)if(b!==other&&abs(other.z-b.z)<3.3&&abs(b.x-other.x)<1.65)tx+=Math.sign(b.x-other.x||1)*1.75;
  const dxdt=clamp((tx-b.x)*.81,-2.9,2.9);b.x=clamp(b.x+dxdt*dt,-5.7,5.7);b.lean=mix(b.lean,clamp(k2*.79+dxdt*.17,-1,1),1-Math.exp(-dt*5));
  if(abs(dz)<1.44&&abs(dx)<.91&&hurt<=0&&b.cooldown<=0){let sign=Math.sign(dx||1);impact(-sign,4.5);b.x+=sign*.4;b.cooldown=.74;message("CONTACT",.43)}
  if(dz>1.7&&dz<15)draft=max(draft,(1-clamp(abs(dx)/1.6))*(1-clamp((dz-5)/11)));
  if(dz>0)rank++;
 }
 if(distance>=trackLen*lap){
  lapTime=clock-lastLap;lastLap=clock;lap++;
  if(lap>laps){
   lap=laps;mode="finish";modeTime=0;keys.clear();touches.clear();tone(330,.7);tone(660,1.4);tone(495,1);
   if(!best||clock<best){best=clock;try{localStorage.setItem("crownfall-gp.best",best)}catch{}}
  }else{message("FINAL LAP",1.5);tone(770,.42);tone(1155,.67)}
 }
 rain=mix(rain,lap===2?1:0,1-Math.exp(-dt*.55));
}
window.addEventListener("keydown",e=>{
 if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","Enter","Escape","ShiftLeft","KeyW","KeyA","KeyS","KeyD","KeyP","KeyR","KeyM"].includes(e.code)){
  e.preventDefault();if(!e.repeat)action(e.code);keys.add(e.code)
 }
});
window.addEventListener("keyup",e=>keys.delete(e.code));
function pointer(e,first){
 const x=e.clientX*canvas.width/innerWidth,y=e.clientY*canvas.height/innerHeight;
 if(e.pointerType==="touch")isTouch=true;
 const z=zones.find(r=>x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3]);
 if(first){try{canvas.setPointerCapture(e.pointerId)}catch{}}
 if(!z){touches.delete(e.pointerId);if(first&&mode==="title")action("start");return}
 if(first)action(z[4]);if(!["pause","start","KeyM","KeyR"].includes(z[4]))touches.set(e.pointerId,z[4])
}
canvas.addEventListener("pointerdown",e=>pointer(e,true));canvas.addEventListener("pointermove",e=>{if(e.buttons)pointer(e,false)});
for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,e=>touches.delete(e.pointerId));
window.addEventListener("blur",()=>{touches.clear();keys.clear();if(mode==="run"){mode="pause";mixAudio()}});
