import {signals} from './building.js';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
export function walkable(x,z,h){
 const box=(l,r,t,b)=>x>=l&&x<=r&&z>=t&&z<=b;
 if(h<.30){
  if(box(-1.24,1.28,-16.41,2.45)||box(-4.6,1.28,-17.60,-16.025)){
   if(box(.06,1.49,-17.74,-16.51))return null;return 0;
  }
  if(box(1.245,2.18,-3.772,-2.828)||box(1.25,2.18,-10.019,-9.081))return 0;
  if(box(1.995,6.02,-6.22,-.657)||box(1.995,6.02,-12.54,-6.93)){
   if(box(3.80,5.23,-4.12,-2.94)||box(3.84,5.31,-11,-9.8))return null;
   return 0;
  }
 }
 if(h>3.34&&box(-4.63,1.29,-17.60,-16.086)){
  if(box(-4.49,-3.03,-17.03,-15.94))return null;
  return 3.64;
 }
 if(Math.abs(h-1.82)<.3 && box(-4.60,-1.01,-22.97,-21.2))return 1.82;
 if(box(-4.60,-3.173,-21.22,-17.59))return 1.82*(-z-17.59)/3.62;
 if(box(-2.34,-.988,-21.22,-17.59))return 1.82+1.82*(z+21.21)/3.62;
 return null;
}
export function initial(){return {x:-.06,y:0,z:.37,yaw:.013,pitch:-.056,roll:0,step:0,pace:0,ping:0,time:0,next:0,locks:[0,0,0],lamp:true,scan:0,feedback:'',remaining:0,finish:0,pause:false,mode:'intro',range:.16,marker:null,meters:0,stepped:0,heading:0,lastFoot:0};}
export function nav(state){
 const s=state,t=signals[s.next];if(!t)return null;
 const dist=Math.hypot(t.x-s.x,t.z-s.z,t.y-s.y-1.15);
 let [x,z]=[t.x,t.z],goal=t.area;
 if(s.next===0 && s.x<1.67){
  if(Math.abs(s.z+3.3)>.61){x=.66;z=-3.3;goal='First door';}
 }else if(s.next>0&&s.x>1.58){
  x=.62;z=s.z<-6.5?-9.55:-3.3;goal='Hallway';
 }else if(s.next===0&&s.x>1.62&&s.z<-6.5){x=.67;z=-9.55;goal='Hallway';}
 // Route around either table, even if an archive was taken from behind.
 if(goal==='Hallway'&&s.x>=3.72){
   const back=s.z<-6.5, edge=back?5.31:5.23, near=back?-9.8:-2.94, far=back?-11:-4.12;
   const viaNear=s.z>(near+far)/2;
   const corner=viaNear?near+.23:far-.23;
   if(s.x>edge&&s.z>far-.065&&s.z<near+.065){x=edge+.28;z=corner;}
   else{x=3.35;z=corner;}
 }
 if(goal==='Hallway'&&s.x>1.58&&s.x<3.72&&Math.abs(z-s.z)>.48){x=2.38;}
 if(s.y>0 && s.next!==2){
  if(s.y>3.59&&s.z>-17.6&&(s.x< -2.29||s.x> -1.06)){x=-1.72;z=-17.32;goal='Downstairs';}
  else if(s.y>1.83||s.x> -2.36&&s.z> -21.2){x=-1.72;z=-22.04;goal='Downstairs';}
  else if(s.z<-21.18&&s.x>-3.14){x=-3.93;z=-22.04;goal='Lower flight';}
  else{x=-3.82;z=-16.84;goal='Downstairs';}
 }else if(s.next===2&&s.x<1.58&&s.y<3.61){
  if(s.z>-16.21){x=-.76;z=-16.75;goal='Stairwell';}
  else if(s.z>-17.59&&s.x>-3.17){x=-3.95;z=-16.81;goal='Left stairs';}
  else if(s.y<1.8||s.x<-3.17&&s.z>-21.2){x=-3.92;z=-22.04;goal='Climb';}
  else if(s.z<-21.18&&s.x<-2.34){x=-1.64;z=-22.06;goal='Turn across';}
  else{x=-1.64;z=-17.014;goal='Upper flight';}
 }
 if(s.y===0&&s.z<-16.10&&s.x<-1.55&&s.next!==2){x=-.52;z=-16.55;goal='Hallway';}
 if(s.next===2&&s.y>=3.61&&s.z<-17.4){x=-1.8;z=-17.14;goal='Upper landing';}
 const delta=wrap(Math.atan2(x-s.x,-(z-s.z))-s.yaw);
 const ready=dist<1.92&&Math.abs(s.y-(s.next===2?3.64:0))<.25;
 return {goal,dist,delta,ready,x,z,angle:wrap(Math.atan2(t.x-s.x,-(t.z-s.z))-s.yaw)};
}
export function simulate(s,dt,input,fx){
 if(s.mode!=='play'){if(s.mode==='intro'||s.mode==='done')s.time+=dt;if(s.mode==='done')s.ping=Math.max(0,s.ping-dt*1.6);return;}
 s.time+=dt;s.remaining-=dt;
 s.ping=Math.max(0,s.ping-dt*1.61);
 const turn=input.turn,pitch=input.pitch;
 s.yaw=wrap(s.yaw+turn*dt*2.04);s.pitch=clamp(s.pitch+pitch*dt*1.26,-1.18,1.34);
 const speed=(input.fast?3.95:2.32)*Math.min(1,1/Math.max(.01,Math.hypot(input.x,input.z)));
 const dx=(input.x*Math.cos(s.yaw)+input.z*Math.sin(s.yaw))*speed*dt;
 const dz=(input.x*Math.sin(s.yaw)-input.z*Math.cos(s.yaw))*speed*dt;
 const lastX=s.x,lastZ=s.z;
 const parts=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.039);
 for(let k=0;k<parts;k++){
  const xNext=s.x+dx/parts,zNext=s.z+dz/parts;
  let y=walkable(xNext,s.z,s.y);
  if(y!==null&&Math.abs(y-s.y)<.194){s.x=xNext;s.y=y;}
  y=walkable(s.x,zNext,s.y);
  if(y!==null&&Math.abs(y-s.y)<.194){s.z=zNext;s.y=y;}
 }
 const d=Math.hypot(s.x-lastX,s.z-lastZ);
 s.meters+=d;s.step+=d*8.5;
 s.pace+=(Math.min(1,d/Math.max(.001,dt*2.3))-s.pace)*Math.min(1,dt*9);
 s.roll+=(-.021*input.x-.013*input.turn-s.roll)*Math.min(1,dt*5);
 if(s.meters>s.lastFoot+(input.fast?.90:.72)){
  s.lastFoot=s.meters;s.stepped++;fx?.foot(s.time,input.fast,s.y>.1&&s.y<3.61);
 }
 const n=nav(s);
 if(n){
  s.marker=n;s.range=clamp(1-n.dist/11,.05,1);
  fx?.step(s.time,s.range,s.y>.04?0:Math.sin(n.angle),s.y>.1);
 }
 if(s.scan>0){
  s.scan=Math.max(0,s.scan-dt);
  if(s.scan===0){
   if(n.ready){
    let i=s.next;fx?.lock(s.time,i);s.locks[i]=1;s.feedback=signals[i].line;s.remaining=2.28;s.next++;s.marker=nav(s);s.ping=.51;
    if(s.next===3){s.mode='done';s.finish=s.time;}
   }else{s.feedback='Signal lost. Stay near the receiver.';s.remaining=1.93;}
  }
 }
}
export function ping(s,fx){
 if(s.mode!=='play'||s.scan>0||s.ping>.77)return;
 const m=nav(s);fx?.probe(s.time);s.ping=1;
 if(m.ready){s.scan=.72;s.feedback='Recording…';s.remaining=.72;}
 else{s.feedback=m.goal+'  /  '+Math.round(m.dist)+' m';s.remaining=1.56;}
}
