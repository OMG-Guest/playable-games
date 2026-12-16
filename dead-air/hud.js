const pad=n=>('0'+Math.floor(n)).slice(-2);
export const timer=t=>pad(t/60)+':'+pad(t%60);
export function overlay(canvas){
 const ctx=canvas.getContext('2d');
 let w=0,h=0,scale=1;
 function size(W,H,D){
  w=W;h=H;scale=D;canvas.width=Math.round(w*D);canvas.height=Math.round(h*D);ctx.setTransform(D,0,0,D,0,0);
 }
 const ice='#f7f5ef',highlight='#ffdb9a',soft='#c9eae1';
 function paint(s,phone,stamp){
   ctx.clearRect(0,0,w,h);
   const wall=w<570;const gap=wall?19:28;let y=wall?32:39;
   const mono='ui-monospace,Menlo,monospace';
   function label(str,x,Y,fg=ice,align='left',S=13,box=false){
    ctx.save();ctx.font='600 '+S+'px '+mono;
    if(box){
     const m=ctx.measureText(str).width;
     ctx.fillStyle='rgba(10,14,16,.61)';
     ctx.fillRect(x-(align==='center'?m*.5:0)-10,Y-S-5,m+20,S+15);
    }
    ctx.fillStyle=fg;ctx.textAlign=align;ctx.shadowColor='#000';ctx.shadowBlur=5;ctx.shadowOffsetY=1;ctx.fillText(str,x,Y);ctx.restore();
   }
   if(s.mode==='done'){label('3 / 3   SIGNALS SAVED   '+timer(s.finish),w/2,wall?42:50,soft,'center',14,true);return;}if(s.mode!=='play')return;
   ctx.fillStyle='#0b101590';ctx.fillRect(gap-9,y-17,wall?151:178,48);
   ctx.beginPath();ctx.arc(gap+4,y-5,3.6,0,6.29);ctx.fillStyle=(s.time%.98)>.75?'#ffb084':'#e15548';ctx.fill();
   label('REC  '+timer(s.time)+' · 03',gap+15,y,ice,'left',wall?12:13);
   const obj=s.marker;
   const count=(s.next||0);
   label('SIGNALS   '+count+' / 3',gap,y+20,soft,'left',wall?12:13);
   if(!obj)return;
   const cy=wall?103:(h<470?38:50);
   const d=Math.hypot(obj.x-s.x,obj.z-s.z),tx=wall?w*.5:Math.max(258,w*.5);
   const text=obj.ready?'In range':obj.goal+'  '+Math.max(1,Math.round(d))+' m';
   ctx.font='600 13px '+mono;const width=ctx.measureText(text).width;
   const cx=tx-width*.5-12;
   ctx.fillStyle='#0a0d11a6';ctx.fillRect(cx-19,cy-20,width+54,33);
   ctx.save();ctx.translate(cx-2,cy-4);ctx.rotate(obj.delta);
   ctx.fillStyle=obj.ready?soft:highlight;ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,6);ctx.lineTo(0,3);ctx.lineTo(-6,6);ctx.closePath();ctx.fill();ctx.restore();
   label(text,cx+14,cy,ice,'left',13);
   const x=w/2,Y=h*.5;
   ctx.shadowBlur=5;ctx.shadowColor='#000';
   ctx.beginPath();ctx.arc(x,Y,2.15,0,6.29);ctx.fillStyle=obj.ready?highlight:ice;ctx.fill();
   if(s.scan>0||obj.ready){ctx.strokeStyle=highlight;ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(x,Y,19,-Math.PI/2,-Math.PI/2+6.283*(s.scan>0?1-s.scan/.72:1));ctx.stroke();}
   if(s.remaining>0||obj.ready){label(s.remaining>0?s.feedback:phone?'Tap Record':'Press E to record',x,Math.round(h*.61),highlight,'center',14,true);}
   ctx.shadowBlur=0;
 }
 return {paint,size};
}
