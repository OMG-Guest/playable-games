import * as T from './vendor/three.module.js';
import {Weather,seaAt,clamp,mix} from './weather.js';
import {canoe,Paddler} from './objects.js';
import {StormSound,seeded} from './sound.js';

const label={
 ready:'Open water',crossing:'Open water',tipping:'Broadside',falling:'Overboard',surface:'In the water',afloat:'Above water'
};
const cues=[
 [2.15,-11,39,5,89],
 [5.42,11,47,8,541],
 [8.58,-19,56,10,747],
 [11.35,9.5,36,3,377],
 [15.73,-14,58,9,472],
 [20.85,17,52,8,618],
 [27.33,-7,40,5,251]
];
const smooth=(x)=>{const a=clamp(x,0,1);return a*a*(3-2*a);};
const ease=(dt,k)=>1-Math.exp(-dt*k);
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export function bootStorm(dom=document,opts={}){
 const win=dom.defaultView||window,F=id=>dom.getElementById(id),canvas=F('sea'),wash=F('wash');
 const media=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 let soften=!!media?.matches,muted=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.06,530);
 scene.fog=new T.FogExp2(new T.Color(0x56676e),.0091);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!opts.capture});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
 renderer.setClearColor(0x304956);
 const hemi=new T.HemisphereLight(0xa1bcce,0x564e49,1.41);scene.add(hemi);
 const base=new T.DirectionalLight(0xa8bdca,1.57);base.position.set(-3,9,-7);scene.add(base);
 const gleam=new T.DirectionalLight(0x799baa,.40);gleam.position.set(4,2,4);scene.add(gleam);
 const flash=new T.DirectionalLight(0xc6deff,0);flash.position.set(6,9,18);scene.add(flash);
 const boat=canoe(dom),human=new Paddler(),storm=new Weather(scene,win.innerWidth<650?.75:1);
 scene.add(boat);boat.add(human.root);
 let s='ready',t=0,idle=0,viewW=0,viewH=0,inputLeft=false,inputRight=false,bracing=false;
 const inputSources={left:new Set(),right:new Set(),brace:new Set()},activePointers=new Map();
 let audio=null,context=null,cueIndex=0,nextCreak=1.03,strokeAge=0,cameraTarget=new T.Vector3(),cameraReady=false;
 let stress=0,bonus=0,surfHelp=0,yaw=-.15,drift=0,advance=0,bias=0,lean=0,fellAt=-1,hitAt=-1,surfaceAt=-1,impactDone=false;
 let bx=0,bz=0,by=0,roll=0,pitch=0,tiltAt=-1,side=1,fallSpeed=new T.Vector3(),fallPos=new T.Vector3(),begun=false,gesture=false;
 let nextDrop=0,frame=0,paddleCount=0,lastInput=0,waveT=10.4,heldFor=0;
 const rand=seeded(1997107),tmp=new T.Vector3(),camP=new T.Vector3(),camAim=new T.Vector3();
 const hints={crossing:'',tipping:'A steep wave off the beam',falling:'Overboard',surface:'Hold Space or Surface to come up',afloat:''};
 const events=[];
 const emit=(kind,detail={})=>events.push({kind,time:t,...detail});
 const ui=()=>{
   dom.body.dataset.stage=s;
   dom.body.classList.toggle('soft',soften);
   F('start').hidden=s!=='ready';
   F('live').hidden=s==='ready'||s==='afloat';
   F('end').hidden=s!=='afloat';
   F('muter').textContent=muted?'Sound off':'Sound on';F('muter').setAttribute('aria-pressed',String(muted));
   F('flash').textContent=soften?'Soft flashes on':'Soft flashes off';F('flash').setAttribute('aria-pressed',String(soften));
   const phase=F('phase-text');if(phase.textContent!==label[s])phase.textContent=label[s];
   const prompt=hints[s]||(s==='crossing'&&t<3.7?'Paddle to change your heading':s==='crossing'&&t>6.75?'Steep waves ahead. Brace.':'');
   const instruction=F('instruction');if(instruction.textContent!==prompt)instruction.textContent=prompt;
   const b=F('brace');const title=s==='surface'?'Surface':'Brace';
   if(b.textContent!==title)b.textContent=title;
   b.setAttribute('aria-pressed',String(bracing));
   F('left').setAttribute('aria-pressed',String(inputLeft));F('right').setAttribute('aria-pressed',String(inputRight));
   F('keyboard').textContent=s==='surface'?'Hold Space to surface':'A / D or ← / → to paddle · Hold Space to brace';
 };
 function refreshControls(){
   inputLeft=!!inputSources.left.size;inputRight=!!inputSources.right.size;bracing=!!inputSources.brace.size;
 }
 function clearControls(){
   for(const q of Object.values(inputSources))q.clear();
   const previous=[...activePointers];activePointers.clear();
   for(const [el,id] of previous)if(el.hasPointerCapture?.(id))el.releasePointerCapture?.(id);
   refreshControls();
 }
 function hold(control,source,on){
   const held=inputSources[control],first=!held.size;
   if(on)held.add(source);else held.delete(source);
   refreshControls();
   if(on&&first&&control!=='brace')paddle(control==='left'?-1:1);
   ui();
 }
 function change(x){s=x;if(x==='afloat')clearControls();emit(x);ui();}
 function resize(){
   const w=Math.max(1,Math.round(canvas.clientWidth||win.innerWidth||960)),h=Math.max(1,Math.round(canvas.clientHeight||win.innerHeight||540));
   if(w!==viewW||h!==viewH){
     viewW=w;viewH=h;
     renderer.setPixelRatio(opts.capture?1:Math.min(win.devicePixelRatio||1,w<650?1.17:1.60));
     renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=camera.aspect<.83?66:52;camera.updateProjectionMatrix();
   }
 }
 function getSound(){
  try{
   if(opts.audioFactory)return opts.audioFactory();
   if(!context){
    const C=win.AudioContext||win.webkitAudioContext;
    if(!C)return null;
    context=new C();
   }
   context.resume?.().catch(()=>{});
   return context;
  }catch(err){opts.onError?.(err);return null;}
 }
 function launch(){
  if(s!=='ready'&&s!=='afloat')return;
  audio?.dispose();audio=null;
  const c=getSound();
  if(c){try{audio=new StormSound(c,92173);audio.setMute(muted);opts.onAudio?.(audio);}
       catch(err){optionsError(err);}}
  if(!audio&&typeof opts.audioFactory==='function')opts.onError?.(Error("Offline audio could not start"));
  t=0;cueIndex=0;nextCreak=1.03;stress=0;bonus=0;surfHelp=0;yaw=-.15;drift=0;advance=0;bias=0;lean=0;
  fellAt=-1;hitAt=-1;surfaceAt=-1;impactDone=false;tiltAt=-1;side=1;begun=true;nextDrop=.04;frame=0;paddleCount=0;
  clearControls();strokeAge=0;lastInput=-9;heldFor=0;waveT=10.4;events.length=0;
  boat.add(human.root);human.root.position.set(0,.365,.26);human.root.rotation.set(0,-.03,0);
  storm.reset();cameraReady=false;change('crossing');canvas.focus?.({preventScroll:true});
 }
 function optionsError(err){opts.onError?.(err);if(!opts.capture&&console?.warn)console.warn('Storm audio is unavailable',err?.message);}
 function paddle(sign){
   if(s!=='crossing'&&s!=='tipping')return;
   if(t-lastInput<.19)return;
   lastInput=t;paddleCount++;audio?.paddle(t,sign);
   storm.emit(bx+sign*.85,seaAt(bx,bz,t,waveT)+.12,bz-.48,20,.59);
   yaw+=sign*.091;bias=clamp(bias+.065*sign,-.30,.30);bonus=clamp(bonus+.13,0,2.36);
   strokeAge=.60;emit('stroke',{side:sign});
 }
 function toggleMute(){
   muted=!muted;audio?.setMute(muted,t);ui();emit('mute',{muted});
 }
 F('enter').addEventListener('click',launch);F('replay').addEventListener('click',launch);
 F('muter').addEventListener('click',toggleMute);F('flash').addEventListener('click',()=>{soften=!soften;storm.soft=soften;ui();emit('soft',{value:soften});});
 const keyMap={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'brace'};
 const key=(e,on)=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.code==='KeyM'&&on&&!e.repeat){toggleMute();return;}
   if(s==='ready'||s==='afloat')return;
   const source='key:'+e.code;
   if(!on){
     for(const [name,held] of Object.entries(inputSources))if(held.has(source)){e.preventDefault();hold(name,source,false);}
     return;
   }
   const act=e.code==='Space'||e.code==='Enter',btn=e.target?.closest?.('button');
   const name=act&&btn?Object.hasOwn(inputSources,btn.id)?btn.id:null:keyMap[e.code];
   if(!name)return; // Keep native keyboard activation of sound and flash settings.
   e.preventDefault();if(!e.repeat)hold(name,source,true);
 };
 win.addEventListener('keydown',e=>key(e,true));win.addEventListener('keyup',e=>key(e,false));
 win.addEventListener('blur',()=>{clearControls();ui();});
 for(const id of ['left','brace','right']){
  const el=F(id);
  el.addEventListener('pointerdown',e=>{
   if(activePointers.has(el)||s==='ready'||s==='afloat')return;
   const ptr=e.pointerId??0;activePointers.set(el,ptr);e.preventDefault();
   if(e.pointerId!==undefined)el.setPointerCapture?.(ptr);
   hold(id,'pointer:'+ptr,true);
  });
  for(const n of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,e=>{
   const ptr=e.pointerId??0;
   if(activePointers.get(el)!==ptr)return;activePointers.delete(el);
   hold(id,'pointer:'+ptr,false);
  });
 }
 function addLightning(time){
   if(s==='ready')return;
   while(cueIndex<cues.length&&time>=cues[cueIndex][0]){
     const [at,x,z,d,sd]=cues[cueIndex++];storm.bolt(at,x,z,sd,soften);audio?.thunder(at,d,clamp(x/30,-.75,.75));emit('lightning',{at,x,z,soften});
   }
 }
 function launchFall(){
   fellAt=t;boat.updateMatrixWorld(true);human.root.getWorldPosition(fallPos);
   fallSpeed.set(side*(2.21+heldFor*.18),.58+Math.abs(roll)*.70,1.04+advance*.20);
   const safeY=Math.max(seaAt(fallPos.x,fallPos.z,t,waveT)+.54,fallPos.y);
   fallPos.y=safeY;scene.add(human.root);human.root.position.copy(fallPos);
   audio?.knock(t,.87,side*.55);emit('fall',{x:fallPos.x,y:fallPos.y,z:fallPos.z,side});change('falling');
 }
 function touchWater(){
  hitAt=t;impactDone=true;
  const water=seaAt(fallPos.x,fallPos.z,t,waveT);
  storm.splash(t,fallPos.x,water,fallPos.z);audio?.splash(t,side*.55);
  emit('water',{x:fallPos.x,y:water,z:fallPos.z});change('surface');
 }
 function physics(dt){
  idle+=dt;if(s!=='ready')t+=dt;
  const clock=s==='ready'?idle*.82+1.8:t;
  const crossing=s==='crossing'||s==='tipping';
  const steer=(inputRight?1:0)-(inputLeft?1:0);
  const br=bracing&&crossing?1:0;
  const gust=clamp(.31+.36*(.5+.5*Math.sin(clock*.62-1.40))+.16*Math.sin(clock*1.7)+.34*smooth((clock-5.6)/4.7),.19,1.0);
  if(crossing){
   if(br){heldFor+=dt;bonus=clamp(bonus+dt*.38,0,2.36);}
   if(steer&&t-lastInput>.57)paddle(steer);
   const goal=steer*.21+Math.sin(t*.57)*.074;
   yaw+=angle(goal,yaw)*ease(dt,.94);
   drift+=dt*(steer*.23+.17*Math.sin(t*.61));drift=clamp(drift,-2.6,2.6);
   advance+=dt*(.46+.11*gust+(steer?.19:0));
   lean=mix(lean,steer*.25+.044*Math.sin(t*2.1),ease(dt,3.5));strokeAge=Math.max(0,strokeAge-dt);
   // The large crest travels under the beam as the broadside roll peaks.
   if(s==='crossing')waveT=10.32+bonus+(advance+.17*drift+.26)/5.4;
   const threat=smooth((t-6.55)/(4.19+bonus));
   stress=mix(stress,clamp(threat*.89+.19*gust-.14*br,0,1),ease(dt,2.4));
   if(s==='crossing'&&t>9.92+bonus){
      side=yaw+lean+bias>-.12?1:-1;tiltAt=t;change('tipping');
   }
  }
  const swell=seaAt(drift,advance,clock,waveT),rise=seaAt(drift,advance+1.72,clock,waveT)-seaAt(drift,advance-1.72,clock,waveT);
  const lr=seaAt(drift+.65,advance,clock,waveT)-seaAt(drift-.65,advance,clock,waveT);
  const tip=s==='tipping'?smooth((t-tiltAt)/.54):0;
  by=mix(by,swell-.071+(tip?-.082*tip:0),ease(dt,9.0));
  bx=mix(bx,drift+.115*Math.sin(clock*1.12),ease(dt,5.0));bz=mix(bz,advance+.20*Math.sin(clock*.70),ease(dt,4.2));
  pitch=mix(pitch,clamp(-Math.atan2(rise,3.44)*.89,-.29,.29)+.062*Math.sin(clock*1.76),ease(dt,5.7));
  const rollSea=clamp(Math.atan2(lr,1.3)*.96+Math.sin(clock*2.15)*(.079+.14*gust),-.58,.58);
  const goalRoll=(rollSea*(1-.40*br)+lean*.37)*(1-tip*.84)-side*tip*1.11;
  roll=mix(roll,goalRoll,ease(dt,tip?9.0:5.1));
  boat.position.set(bx,by,bz);boat.rotation.set(pitch,yaw,roll,'YXZ');
  const seated=crossing||s==='ready';
  if(seated){
   const k=(s==='tipping'?tip*.60:0);
   human.root.position.set(k*side+lean*.038,.351+.11*tip,.26+.12*strokeAge);
   human.root.rotation.set(0,-.03+steer*.11,-side*tip*.34);
   human.pose(clock,s,steer,br);
   if(s==='tipping'&&t-tiltAt>.563)launchFall();
  }
  if(s==='falling'){
   fallSpeed.y-=9.81*dt;fallPos.addScaledVector(fallSpeed,dt);
   const age=t-fellAt, water=seaAt(fallPos.x,fallPos.z,t,waveT);
   human.root.position.copy(fallPos);human.root.rotation.set(-.52*age, yaw+age*.56,-side*(.36+age*2.27));
   human.pose(t,'falling',0,0,.55);
   if((age>.23&&fallPos.y<water+.15)||age>1.03)touchWater();
  }
  let under=0;
  if(s==='surface'||s==='afloat'){
   const age=t-hitAt;
   if(bracing&&s==='surface')surfHelp+=dt;
   if(surfaceAt<0 && (surfHelp>.48&&age>.99||age>2.81)){
      surfaceAt=t;audio?.surface(t);emit('break-surface');
   }
   const recovery=surfaceAt>=0?smooth((t-surfaceAt)/.86):0;
   under=(1-recovery)*smooth(age/.20);
   const wt=seaAt(fallPos.x,fallPos.z,t,waveT), dip=Math.sin(Math.PI*clamp(age/.91,0,1));
   fallPos.x+=dt*side*.12;fallPos.z+=dt*.20;
   fallPos.y=mix(fallPos.y,wt-.52-.47*dip+.52*recovery,ease(dt,8.2));
   human.root.position.copy(fallPos);
   human.root.rotation.set(mix(-.74,-.38,recovery),yaw+side*.16,-side*.61*(1-recovery));
   human.pose(t,'surface',0,0,mix(.76,.40,recovery));
   if(s==='surface'&&surfaceAt>=0&&t-surfaceAt>1.03){
     F('end-text').textContent=surfHelp>.48?'You found the surface. The canoe is still close.':'You surfaced beside the canoe. The storm keeps moving.';
     change('afloat');
   }
  }
  if(crossing&&t>nextDrop){
   nextDrop=t+.12+rand()*.19;
   if(Math.abs(roll)>.16||gust>.61){
    const spread=rand()*.64-.32,q=Math.cos(yaw),r=Math.sin(yaw);
    const px=bx+q*(Math.sign(roll||.1)*.61)+spread*r;
    const pz=bz-.64*q-r*(Math.sign(roll||.1)*.61);
    storm.emit(px,seaAt(px,pz,t,waveT)+.02,pz,3+Math.floor(gust*10),.42+.32*gust);
   }
  }
  if(crossing&&t>=nextCreak){nextCreak=t+.82+rand()*1.54;audio?.knock(t,.20+.36*gust+Math.abs(roll)*.31,-.39+rand()*.65);}
  if(audio&&frame%4===0)audio.setState(t,gust,Math.min(1,Math.abs(swell)*.52+Math.abs(roll)*.81),under,strokeAge*.91);
  addLightning(t);
  const tall=viewW<viewH;
  if(s==='surface'||s==='afloat'){
    const r=surfaceAt<0?0:smooth((t-surfaceAt)/.81),o=s==='afloat'?.58:.20;
    if(tall){
      // Portrait needs a centered swimmer rather than the wider shoulder shot.
      const fx=mix(fallPos.x,boat.position.x,.16*r),wx=fx+side*.29,wz=fallPos.z-3.79-.20*r;
      camP.set(wx,seaAt(wx,wz,clock,waveT)+mix(-.20,.94,r),wz);
      camAim.set(fx,fallPos.y+.37+r*.19,fallPos.z+.94+.42*r);
    }else{
      const wx=fallPos.x+side*(1.32-1.73*r)+o,wz=fallPos.z-2.28-r*.36;
      camP.set(wx,seaAt(wx,wz,clock,waveT)+mix(-.26,.85,r),wz);
      camAim.set(mix(fallPos.x,boat.position.x,.42*r),fallPos.y+.43+r*.14,fallPos.z+1.56+.58*r);
    }
  }else if(s==='falling'){
    const i=smooth((t-fellAt)/.75);
    if(tall){
      const ax=mix(bx,fallPos.x,.61+.27*i),az=mix(bz,fallPos.z,.58+.18*i),wx=ax-side*.21,wz=az-5.80+.93*i;
      camP.set(wx,Math.max(seaAt(wx,wz,clock,waveT)+.68,mix(by+1.37,fallPos.y+.82,.42+.51*i)),wz);
      camAim.set(ax,mix(by+.65,fallPos.y+.33,.56+.42*i),az+.53);
    }else{
      camP.set(mix(bx+2.37,fallPos.x+side*.89,i),mix(by+1.27,fallPos.y+.50,i),mix(bz-4.66,fallPos.z-3.65,i));
      camAim.set(mix(bx-.11,fallPos.x,i),mix(by+.62,fallPos.y+.28,i),mix(bz+.83,fallPos.z+.18,i));
    }
  }else{
    const anticipate=tall&&s==='tipping'?tip:0,xx=bx+(tall?1.15:2.65)+.12*Math.sin(clock*.5)-anticipate*.70;
    const zz=bz-(tall?5.77:4.73)+.13*Math.sin(clock*.83)-anticipate*.28;
    const ww=seaAt(xx,zz,clock,waveT);
    camP.set(xx,Math.max(ww+.56,by+(s==='ready'?1.73:1.48))+Math.sin(clock*1.41)*.09,zz);
    camAim.set(bx+(s==='ready'?-.52:-.08)+side*anticipate*.60,by+.67+tip*.065,bz+.92);
  }
  if(!cameraReady){camera.position.copy(camP);cameraTarget.copy(camAim);cameraReady=true;}
  const portraitAction=tall&&(s==='falling'||s==='surface');
  camera.position.lerp(camP,ease(dt,portraitAction?11.3:s==='falling'?5.1:2.9));
  cameraTarget.lerp(camAim,ease(dt,portraitAction?16.8:tall&&s==='tipping'?7.2:3.85));
  // Keep the portrait view at the waterline; the paddler still passes beneath it.
  if(tall&&(s==='surface'||s==='afloat')){
    const water=seaAt(camera.position.x,camera.position.z,clock,waveT);
    camera.position.y=Math.max(camera.position.y,water+.16);
  }
  camera.lookAt(cameraTarget);
  wash.style.opacity=String((under*.85).toFixed(2));
  const light=storm.step(clock,dt,camera,bx,bz,yaw,waveT,gust);
  flash.intensity=light*5.6;flash.position.copy(storm.boltP);hemi.intensity=1.39+light*.88;
  frame++;if(frame%4===0)ui();
 }
 function step(dt=1/60,draw=true){
   resize();
   let left=clamp(dt,0,.12);
   while(left>1e-8){const a=Math.min(left,1/60);physics(a);left-=a;}
   if(draw)renderer.render(scene,camera);
   return state();
 }
 function state(){
   return {stage:s,time:+t.toFixed(4),boat:{x:+bx.toFixed(3),y:+by.toFixed(3),z:+bz.toFixed(3),roll:+roll.toFixed(3)},
     actor:{x:+human.root.position.x.toFixed(3),y:+human.root.position.y.toFixed(3),z:+human.root.position.z.toFixed(3),onboard:human.root.parent===boat},
     soft:soften,muted,brace:bracing,paddles:paddleCount,bonus:+bonus.toFixed(4),fellAt,hitAt,surfaceAt,impactDone,light:storm.f.value,events:events.slice()};
 }
 let last=null,raf=0;
 function loop(now){
   const dt=last===null?1/60:clamp((now-last)/1000,.001,.049);last=now;step(dt);
   raf=win.requestAnimationFrame(loop);
 }
 ui();step(1/60);
 if(opts.animate!==false)raf=win.requestAnimationFrame(loop);
 return {step,state,renderer,scene,camera,dispose(){if(raf)win.cancelAnimationFrame(raf);audio?.dispose();renderer.dispose();}};
}
