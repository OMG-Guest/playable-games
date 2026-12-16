// Shared art, drawing and framing helpers
(function(root) {
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,x)=>a+(b-a)*x,sat=x=>clamp(x,0,1),ease=x=>{x=sat(x);return x*x*(3-2*x)},frac=x=>x-Math.floor(x),rand=i=>frac(Math.sin(i*127.1+311.7)*43758.5453);
 function drawTools(c){
 const fill=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
 function circle(x,y,r,f,stroke,l=1){if(!(r>0))return;c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(f){c.fillStyle=f;c.fill()}if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke()}}
 function segment(x1,y1,x2,y2,w,f){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=f;c.lineWidth=w;c.stroke()}
 function shape(p,f,s,w=1){c.beginPath();for(let i=0;i<p.length;i+=2)c[i?'lineTo':'moveTo'](p[i],p[i+1]);c.closePath();if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
 function pill(x,y,w,h,r,f,b,th=1){c.beginPath();r=Math.min(r,h/2,w/2);c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();if(f){c.fillStyle=f;c.fill()}if(b){c.lineWidth=th;c.strokeStyle=b;c.stroke()}}
 function label(t,x,y,size,color='#fff5da',align='left',style='700',family='Arial, sans-serif',max=9999){c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.font=style+' '+size+'px '+family;c.fillText(t,x,y,max)}
 function grad(x,y,w,h,...colors){const f=c.createLinearGradient(x,y,x+w,y+h);colors.forEach((k,i)=>f.addColorStop(i/(colors.length-1),k));return f}
 function glow(x,y,r,g){if(!(r>0))return;const f=c.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,g);f.addColorStop(1,'rgba(255,155,37,0)');fill(x-r,y-r,r*2,r*2,f)}
 function gram(x,y,r,t=0){c.save();c.translate(x,y);c.rotate(t);c.scale(r,r);
   for(let j=0;j<3;j++){for(let i=0;i<10-j*2;i++){c.rotate(6.283/(10-j*2));circle(.64-j*.19,0,.31-j*.036,['#ec6811','#ffb417','#f47a08'][j],'#ffcb48',.04)}c.rotate(.3)}
   circle(0,0,.19,'#ffe77f');c.restore()}
 function shadow(x,y,w,h,opacity=.68){c.save();c.translate(x,y);c.scale(w,h);const f=c.createRadialGradient(0,0,.08,0,0,1);f.addColorStop(0,'rgba(23,7,3,'+opacity+')');f.addColorStop(.59,'rgba(27,11,7,'+opacity*.65+')');f.addColorStop(1,'rgba(29,12,5,0)');fill(-1,-1,2,2,f);c.restore()}
 return {circle,fill,shape,segment,pill,label,grad,glow,gram,shadow};
 }
 const papers='mum jai del var before after road train bike elephant cycle walk front bus cart sack stall crowd tuk rear'.split(' ');
 async function readArt(load){
   const A={};await Promise.all(papers.map(async k=>{A[k]=await load('art/'+k+'.webp')}));
   return A;
 }
 root.MR={sat,clamp,mix,frac,rand,ease,readArt,drawTools};
})(globalThis);

