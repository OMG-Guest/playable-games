import {eye} from './eye.js';
import {nav,simulate,ping,initial,wrap,clamp} from './route.js';
import {soundRig} from './sound.js';
import {overlay,timer} from './hud.js';
export async function boot(opts={}){
 const by=id=>document.getElementById(id),canvas=by('sensor'),pad=by('pad'),knob=by('knob');
 const phone=matchMedia('(pointer:coarse)').matches||innerWidth<=720;
 const c=await eye(canvas,opts.load);
 const hud=overlay(by('osd'));
 const size=()=>{const scale=Math.min(devicePixelRatio||1,phone?1.52:2);c.size(innerWidth,innerHeight,scale);hud.size(innerWidth,innerHeight,scale)};
 size();window.addEventListener('resize',size);
 let state=initial(),music=true,fx=null,now=0,drag=null,stick=null,ax=0,az=0;
 const key=new Set();
 const val=k=>key.has(k)?1:0;
 function muteIcon(){by('audio').setAttribute('aria-label',music?'Mute sound':'Enable sound');by('audio').setAttribute('aria-pressed',String(music));by('waves').setAttribute('d',music?'M15.5 8a6 6 0 0 1 0 8 M18 5.5a9 9 0 0 1 0 13':'M16 9l6 6M16 15l6-6');}
 function clear(){key.clear();ax=az=0;stick=drag=null;knob.style.transform='none';}
 function ui(){
  const s=state.mode,play=s==='play';
  by('game').dataset.mode=s;by('busy').hidden=true;by('panel').hidden=play;by('buttons').hidden=!play;by('tune').hidden=!play;
  by('reset').hidden=s!=='pause';by('guide').hidden=s==='done';muteIcon();clear();
  if(s==='pause'){by('eyebrow').textContent='RECORDING PAUSED';by('title').textContent='On hold';by('brief').textContent='Follow the gold needle. Listen for faster tones, then use Scan near a radio to save its signal.';by('start').textContent='Resume';}
  if(s==='done'){
   by('eyebrow').textContent='TRANSMISSION SAVED   /   03';by('title').textContent='On air';
   const elapsed=timer(state.finish);
   let best;
   try{best=Math.min(+localStorage.getItem('dead-air-best')||Infinity,state.finish);localStorage.setItem('dead-air-best',String(best));}catch{}
   by('brief').textContent='All three signals recovered in '+elapsed+'.'+(best?' Best time: '+timer(best)+'.':'');by('start').textContent='Play again';
  }
 }
 function unlock(){
  if(!fx){
   try{const context=opts.audioFactory?opts.audioFactory():new (window.AudioContext||window.webkitAudioContext)();fx=soundRig(context,Boolean(opts.offline));}catch(e){by('audio').hidden=true;console.warn('No sound output',e);return;}
  }
  fx.gain(state.time,music);
 }
 function begin(restart=false){
  if(restart||state.mode!=='pause')state=initial();
  state.mode='play';state.marker=nav(state);now=0;unlock();ui();canvas.focus({preventScroll:true});
 }
 function pause(){if(state.mode!=='play')return;state.mode='pause';fx?.gain(state.time,false);ui();}
 function scan(){if(state.mode!=='play')return;ping(state,fx);by('spoken').textContent=state.feedback;}
 by('start').onclick=()=>begin();by('reset').onclick=()=>begin(true);by('pause').onclick=pause;by('audio').onclick=()=>{music=!music;unlock();muteIcon();};
 by('tune').onclick=scan;window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 window.addEventListener('keydown',e=>{
   if(e.code==='Escape'){if(state.mode==='pause')begin();else pause();return;}
   if(state.mode!=='play'){if(e.code==='Enter'&&!e.repeat){e.preventDefault();begin();}return;}
   if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyE','KeyF','ShiftLeft','ShiftRight','KeyI','KeyK'].includes(e.code)){
    if((e.code==='Space'||e.code==='KeyE')&&!e.repeat)scan();
    if(e.code==='KeyF'&&!e.repeat)state.lamp=!state.lamp;
    key.add(e.code);e.preventDefault();
   }
 });
 window.addEventListener('keyup',e=>key.delete(e.code));
 function joy(e){
  const r=pad.getBoundingClientRect(),radius=r.width*.36;
  let x=(e.clientX-r.left-r.width*.5)/radius,y=(e.clientY-r.top-r.height*.5)/radius;
  const scale=Math.max(1,Math.hypot(x,y));x/=scale;y/=scale;ax=Math.abs(x)<.085?0:x;az=Math.abs(y)<.085?0:-y;
  knob.style.transform='translate('+x*radius+'px,'+y*radius+'px)';
 }
 pad.addEventListener('pointerdown',e=>{if(stick!=null)return;stick=e.pointerId;pad.setPointerCapture(stick);joy(e);});
 pad.addEventListener('pointermove',e=>{if(e.pointerId===stick)joy(e);});
 canvas.addEventListener('pointerdown',e=>{
  if(state.mode!=='play'||drag||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,n:0};canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,gain=(e.pointerType==='touch'?3.55:2.85)/Math.max(300,Math.min(innerWidth,innerHeight));
  drag.x=e.clientX;drag.y=e.clientY;drag.n+=Math.abs(dx)+Math.abs(dy);state.yaw=wrap(state.yaw+dx*gain);state.pitch=clamp(state.pitch-dy*gain*.76,-1.18,1.34);
 });
 function lift(e){
  if(stick===e.pointerId){stick=null;ax=az=0;knob.style.transform='none';}
  if(drag?.id===e.pointerId){if(drag.n<7&&e.type==='pointerup')scan();drag=null;}
 }
 for(const ev of ['pointerup','pointercancel','lostpointercapture']){pad.addEventListener(ev,lift);canvas.addEventListener(ev,lift);}
 function advance(dt,render=true){
   const before=state.mode,old=state.next;
   const input={x:ax+val('KeyD')-val('KeyA'),z:az+val('KeyW')+val('ArrowUp')-val('KeyS')-val('ArrowDown'),turn:val('ArrowRight')-val('ArrowLeft'),pitch:val('KeyI')-val('KeyK'),fast:key.has('ShiftLeft')||key.has('ShiftRight')};
   simulate(state,dt,input,fx);
   if(before!==state.mode)ui();
   if(old!==state.next)by('spoken').textContent=state.feedback;
   const rec=state.marker?.ready;
   if(by('tune').classList.contains('ready')!==!!rec){by('tune').classList.toggle('ready',!!rec);by('tune').textContent=rec?'Record':'Scan';}
   if(render){c.draw(state);hud.paint(state,phone);}
   return state;
 }
 function frame(ts){
  const dt=now?Math.min(.075,(ts-now)*.001):.016;now=ts;
  if(state.mode==='play'||state.mode==='intro'||state.mode==='done'&&state.time<state.finish+1.64)advance(dt);requestAnimationFrame(frame);
 }
 ui();advance(0);if(opts.animate!==false)requestAnimationFrame(frame);
 return {advance,getState:()=>state,renderer:c.renderer,fx:()=>fx};
}
