"use strict";
const ivory="#fff2d8",gold="#fbd18b",sea="#8de7ee";
function txt(t,x,y,size,color=ivory,align="left",bold=false,face="Georgia, 'Times New Roman', serif",spacing=0){
 ctx.save();ctx.fillStyle=color;ctx.shadowColor="#100b0d";ctx.shadowBlur=color==="#281911"?0:4;ctx.shadowOffsetY=color==="#281911"?0:1.1;
 ctx.font=(bold?"bold ":"")+size+"px "+face;ctx.textAlign=align;ctx.textBaseline="middle";
 if("letterSpacing" in ctx)ctx.letterSpacing=spacing+"px";
 ctx.fillText(t,x,y);ctx.restore()
}
const sans="Arial, sans-serif";
function stamp(t){let s=Math.floor(t),ms=Math.floor((t-s)*100);return String(~~(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")+"."+String(ms).padStart(2,"0")}
function crest(x,y,k){
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 poly(ctx,gold,-25,-10,-10,0,0,-16,10,0,25,-10,17,12,-17,12);box(ctx,-17,15,34,2,gold);
 poly(ctx,"#642623",0,-3,3,4,0,9,-3,4);ctx.restore()
}
function frame(x,y,w,h,active=false){
 ctx.save();ctx.translate(x,y);let cut=min(12*scale,h*.14);
 let f=active?grad(ctx,0,0,0,h,"#ffe4ad","#e1a359"):grad(ctx,0,0,0,h,"rgba(44,30,29,.68)","rgba(8,7,13,.77)");
 poly(ctx,f,cut,0,w-cut,0,w,cut,w,h-cut,w-cut,h,cut,h,0,h-cut,0,cut);ctx.lineWidth=max(1.1,scale);ctx.strokeStyle=active?"#ffe3ae":"#ffe3ae8c";ctx.stroke();ctx.restore()
}
function button(label,x,y,w,h,code,on=false,caption=false){
 frame(x-w/2,y-h/2,w,h,on);zones.push([x-w/2,y-h/2,w,h,code]);
 const c=on?"#281911":ivory;
 if(label==="left"||label==="right"){
  let s=label==="right"?1:-1;line(ctx,x-s*h*.09,y-h*.19,x+s*h*.1,y,h*.045,c);line(ctx,x+s*h*.1,y,x-s*h*.09,y+h*.19,h*.045,c)
 }else if(label==="pause"){for(let i of [-1,1])box(ctx,x+h*.08*i-h*.029,y-h*.155,h*.06,h*.31,c)}
 else if(label==="sound"){
  poly(ctx,c,x-.20*h,y-.075*h,x-.105*h,y-.075*h,x+.02*h,y-.17*h,x+.02*h,y+.17*h,x-.105*h,y+.075*h,x-.2*h,y+.075*h);
  if(muted){line(ctx,x+.074*h,y-.08*h,x+.2*h,y+.08*h,h*.036,c);line(ctx,x+.074*h,y+.08*h,x+.2*h,y-.08*h,h*.036,c)}
  else for(let i=1;i<=2;i++){ctx.lineWidth=.03*h;ctx.beginPath();ctx.arc(x,y,(.09*i+.038)*h,-.77,.77);ctx.strokeStyle=c;ctx.stroke()}
 }else txt(label,x,y+h*.016,min(w/(label.length*.8+1),h*(caption?.34:.285)),c,"center",true,sans,h*.026)
}
function startScreen(){
 let tall=W/H<1.13,k=min(W/1100,H/705),x=tall?W*.5:W*.225,y=tall?H*.17:H*.516,l=tall?min(W/510,H/690):k;
 if(tall)box(ctx,0,0,W,H,grad(ctx,0,0,0,H,"#090911cc","#100c1700","#0d071400","#09061188"));
 else box(ctx,0,0,W*.63,H,grad(ctx,0,0,W*.6,0,"#100b12eb","#1c1117a3","#1c111700"));
 crest(x,y-l*100,l*.96);for(let i of [-1,1])line(ctx,x+i*l*37,y-l*99,x+i*l*122,y-l*99,l*.8,"#eccb9499");
 txt("CROWNFALL",x,y-40*l,57*l,ivory,"center",true,"Georgia, 'Times New Roman', serif",l*2);
 txt("G R A N D    P R I X",x,y+5*l,16*l,gold,"center",true,sans,l*2.1);
 let u=tall?H*.789:y+78*l;
 txt("6 RIDERS     /     2 LAPS     /     2.16 KM",x,u-7*l,13*l,ivory,"center",true,sans,1.15*l);
 button("START RACE",x,u+60*l,246*l,55*l,"start",true,true);
 txt(isTouch?"Auto throttle   ·   steer, brake and boost":"A / D   steer     W   gas     S   brake     Space   boost",x,u+124*l,15*l,"#efe4d5","center",false,sans,.18*l);
 if(best)txt("RECORD    "+stamp(best),x,u+157*l,14*l,gold,"center",true,sans,1*l);
 let s=max(46*k,min(W,H)*.086);button("sound",W-1.04*s,1.03*s,s,s,"KeyM");
}
function route(x,y,d){
 let skew=clock*.1;const pt=(v)=>[x+sin(v*TAU)*(d*.38+sin(v*TAU*3)*d*.075),y-cos(v*TAU)*d*.38+cos(v*TAU*4)*d*.044];
 ctx.save();for(let c of [0,1]){ctx.beginPath();for(let i=0;i<=96;i++){let [u,v]=pt(i/96);ctx.lineTo(u,v)}ctx.strokeStyle=c?"#dac199cf":"#110e14a8";ctx.lineWidth=(c?.015:.045)*d;ctx.stroke()}
 for(let b of rivals){let p=pt(b.z/trackLen);oval(ctx,p[0],p[1],d*.021,d*.021,colors[b.i])}
 let [u,v]=pt(distance/trackLen);glow(ctx,warm,u,v,d*.14);oval(ctx,u,v,d*.036,d*.036,ivory);ctx.restore()
}
function hud(){
 let mobile=W/H<1.16,k=mobile?min(W/610,H/710):min(W/1150,H/615),m=28*k;
 let y=m+15*k,rr=isTouch?54*k:48*k,x=W-m-rr*.5;
 box(ctx,0,0,W,120*k,grad(ctx,0,0,0,120*k,"#0c0813b0","#100c1300"));
 box(ctx,0,H-135*k,W,135*k,grad(ctx,0,H-135*k,0,H,"#130e1300","#09090dad"));
 txt(rank,m,y,40*k,ivory,"left",true);txt("/ 6",m+27*k,y+3*k,19*k,gold);
 line(ctx,m+70*k,y-12*k,m+70*k,y+12*k,k,"#c6986c");
 txt("LAP  "+lap+" / 2",m+86*k,y+2*k,16*k,ivory,"left",true,sans,k*.7);
 button("pause",x,y+4*k,rr,rr,"pause");button("sound",x-rr*1.22,y+4*k,rr,rr,"KeyM");
 txt(stamp(clock),x-rr*2.03,y+5*k,20*k,ivory,"right");
 let b=bends.find(v=>v[1]>mod(distance,trackLen))||bends[0],delta=b[0]-mod(distance,trackLen);
 if(delta< -165)delta+=trackLen;
 if(delta<112){let by=mobile?y+66*k:y+4*k,bx=W/2,dir=b[2]>0?1:-1;
  let c=delta<18?gold:ivory,d=24*k;
  ctx.save();ctx.translate(bx-33*k,by);ctx.scale(dir,1);ctx.lineWidth=3*k;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(-.34*d,.52*d);ctx.quadraticCurveTo(-.34*d,-.25*d,.08*d,-.25*d);ctx.lineTo(.41*d,-.25*d);ctx.stroke();poly(ctx,c,.23*d,-.56*d,.6*d,-.25*d,.23*d,.06*d);ctx.restore();
  txt(delta>0?(Math.ceil(delta/5)*5)+" M":dir===1?"RIGHT":"LEFT",bx+16*k,by,16*k,c,"center",true,sans,1.12*k)
 }
 if(noteTime>0)txt(showNote,W*.5,H*.227,k*22,gold,"center",true,sans,2.4*k);
 const touch=isTouch||mobile;
 let bottom=H-(touch?145:49)*k;
 if(!touch)route(89*k,H-88*k,137*k);
 if(mobile)bottom=H-170*k;
 const dx=W-m,br=mobile?W*.245:W*.5,bw=mobile?W*.33:180*k;
 txt(Math.round(speed*3.6),dx-90*k,bottom,45*k,ivory,"right");
 txt("KM/H",dx-76*k,bottom+3*k,12*k,ivory,"left",true,sans,k);
 txt(["","I","II","III","IV","V"][gear],dx,bottom-2*k,22*k,gold,"right");
 line(ctx,dx-182*k,bottom+29*k,dx,bottom+29*k,k*1.5,"#f0ddbb88");
 line(ctx,dx-182*k,bottom+29*k,dx-182*k+speed*4*k,bottom+29*k,k*2,gold);
 let z=nitro>.22?sea:gold;
 txt(draft>.25?"SLIPSTREAM":boosting?"SURGE":"BOOST",br,bottom,12.5*k,z,"center",true,sans,2*k);
 box(ctx,br-bw/2,bottom+18*k,bw,4*k,"#fff0d049");box(ctx,br-bw/2,bottom+18*k,boost*bw,4*k,z);
 if(touch){
   let S=min(W*.158,max(75*k,.106*H),H*.155),pad=min(22*k,(W-S*5.4)/6),Y=H-pad-S*.55;
   button("left",pad+S*.5,Y,S,S,"KeyA",pressed("KeyA"));button("right",pad*1.5+S*1.5,Y,S,S,"KeyD",pressed("KeyD"));
   button("BRAKE",W-pad*2-S*2.73,Y,S*1.09,S,"KeyS",brake);
   button("GAS",W-pad*1.5-S*1.64,Y,S,S,"KeyW",pressed("KeyW"));button("BOOST",W-pad-S*.55,Y,S*1.1,S,"Space",boosting);
 }
 if(mode==="count"){let v=3-~~(modeTime/.75);txt(v,W/2,H*.34,89*k,gold,"center",true)}
}
function overlay(){
 const k=min(W/510,H/570),x=W*.5,y=H*.5;
 box(ctx,0,0,W,H,"rgba(14,9,16,.71)");crest(x,y-172*k,k);
 let f=mode==="finish";txt(f?(rank===1?"VICTORY":"FINISH  ·  "+rank+" / 6"):"PAUSED",x,y-98*k,55*k,ivory,"center",true);
 if(f){txt(stamp(clock),x,y-33*k,36*k,gold,"center");txt("PERSONAL BEST    "+stamp(best),x,y+10*k,14*k,ivory,"center",false,sans,1.2*k)}
 else {txt("Follow a rider closely to refill boost.",x,y-20*k,18*k,ivory,"center");txt("Steer into bends, brake before the apex.",x,y+12*k,16*k,gold,"center")}
 button(f?"RACE AGAIN":"RESUME",x,y+87*k,237*k,54*k,f?"start":"pause",true,true);
 if(!f)button("RESTART",x,y+157*k,237*k,49*k,"KeyR")
}
function paint(){
 zones.length=0;ctx.setTransform(1,0,0,1,0,0);renderWorld();
 if(mode==="title")startScreen();else if(mode==="run"||mode==="count")hud();else overlay()
}
let past=0,acc=0,lastPaint=0,slowFrames=0;
function frameLoop(ts){
 let elapsed=past?clamp((ts-past)/1000,0,.16):0;past=ts;acc+=elapsed;
 if(mode==="run"){
   slowFrames=clamp(slowFrames+(elapsed>.044?1:-.7),0,50);
   if(slowFrames>35&&pixelBudget>750000&&W*H>740000){pixelBudget=max(705000,W*H*.75);resize();slowFrames=0}
 }
 while(acc>=1/120){step(1/120);acc-=1/120}
 if((mode==="run"||mode==="count")||ts-lastPaint>(mode==="title"?48:110)){paint();lastPaint=ts}
 mixAudio();requestAnimationFrame(frameLoop)
}
requestAnimationFrame(frameLoop);
