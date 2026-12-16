/* Marigold Rush • fixed-perspective street renderer.
   Road and railway surfaces use perspective-correct texture spans. Roadside
   objects are sorted world-space billboards, with footfall and tilt warps. */
(function(root){
 const {sat,clamp,mix,frac,rand,ease,drawTools}=MR, PI=Math.PI, sin=Math.sin, cos=Math.cos;
 function makeScene(c,A){
   const {circle,fill,shape,segment,pill,label,grad,glow,gram,shadow}=drawTools(c);
   let W,H,hh,floor,C,Y,R,D,s,T,t,turn,skew,F,scale,roadHalf;
   const qX=(u,k)=>C+u*k*R-(s.x*(s.act===4?.89:.42)+turn*.04)*R*k;
   const qY=k=>Y+(floor-Y)*k;
   const depth=z=>F/(F+z);
   function plate(){
     // Layered skyline vanishing point and travelling sunlit asphalt.
     const img=[A.mum,A.jai,A.del,A.del,A.del,A.var][s.act];
     let vp=[.56,.516,.55,.55,.55,.505][s.act], yvp=[.65,.684,.6,.6,.6,.644][s.act];
     const prog=sat(s.pos/s.length);
     let width=Math.max(W*1.43,H*.99)*(1+(s.act===1?.78*prog+1.13*ease(s.event/.87):.125*prog)),h=width*img.height/img.width;
     const top=Y-yvp*h,dh=Math.max(H-Y+1,h*.49),bottom=Y+dh;
     c.drawImage(img,0,0,img.width,img.height*yvp,C-vp*width,top,width,h*yvp+1);
     if(top>0)c.drawImage(img,0,0,img.width,4,C-vp*width,0,width,top+1);
     c.drawImage(img,0,img.height*yvp,img.width,img.height*(1-yvp),C-vp*width,Y-.5,width,dh+1);
     // A lane opens up in dust toward the horizon.
     const road=A.street,rw=road.width,rh=road.height;
     c.imageSmoothingQuality='low';
     fill(0,bottom-1,W,Math.max(0,H-bottom+3),'#9a7867');
     let start=Y+H*.015;
     for(let y=start,step=3;y<H+6;y+=step){
       let k=(y-Y)/(floor-Y), z=F/k-F, dz=(F/(k+step/(floor-Y))-F)-z;
       let sx=C-R*(s.x*(s.act===4?.89:.42)+turn*.04)*k;
       let half=Math.min(1.8*R*k,W*.83);
       const sy=frac((D+z)*-.225)*rh;
       c.globalAlpha=ease((k-.035)*4.9)*.91;
       const len=Math.max(1,Math.min(rh-sy,-dz*.225*rh));
       c.drawImage(road,0,sy,rw,len,sx-half,y,half*2,step+1);
     }
     c.globalAlpha=1;c.imageSmoothingQuality="medium";
     fill(0,Y,W,H-Y,grad(0,Y,0,H-Y,'rgba(255,191,132,0)','rgba(109,65,45,.14)','rgba(46,25,20,.38)'));
     // Painted edges, patched lane seams and broken shadows.
     for(let i=0;i<12;i++){
       const z=i*6-D%6;if(z< -3.0)continue;
       const a=depth(z),b=depth(z+2.8);
       for(const lane of [-1.03,1.03]){
         shape([qX(lane,a),qY(a),qX(lane,b),qY(b),qX(lane+.016,b),qY(b),qX(lane+.016,a),qY(a)],'#eadac45e');
       }
       if(i%2===0)for(let j=0;j<3;j++){
         let w=(j===0?.014:.004)*a*R;
         segment(qX(-1.6,a),qY(a)-a*H*.03+j*6,qX(1.6,a),qY(a)+a*H*.087+j*6,w,'#321c1c24');
       }
     }
     for(let i=0;i<110;i++){let z=(rand(i+3)*70+70-D%70)%70-2,k=depth(z);
       const x=qX((rand(i*8)>.5?1:-1)*(.85+rand(i+43)*.47),k),y=qY(k),r=(1.2+rand(i+36)*3)*k;
       fill(x,y,r*2,r,i%3===0?'#e8cba2a0':'#5e413790');
     }
     // Parallax from catenary, fluttering pennants and poles.
     for(let i=4;i>=0;i--){
       const z=i*16-D%16;if(z<1)continue;
       const k=depth(z),a=qX(-1.36,k),b=qX(1.4,k),y=qY(k)-1.08*H*k;
       if(s.act!==0){
         c.beginPath();c.moveTo(a,y);c.quadraticCurveTo((a+b)/2,y+.15*H*k,b,y);c.strokeStyle='#3a2b23b3';c.lineWidth=.9;c.stroke();
         for(let j=0;j<17;j++){
           let f=j/17,x=a+f*(b-a),sy=y+f*(1-f)*.30*H*k,dx=(b-a)/22,dy=.05*H*k;
           shape([x,sy,x+dx,sy+(1-2*f)*dy/3,x+dx*(.45+sin(t*4+7*j)*.26),sy+dy],['#b93f25','#f0b544','#205256','#e9dfbd'][j%4]);
         }
       }else segment(a,y,b,y,.003*H*k,'#2a251db3');
       for(const u of [-1.36,1.4])segment(qX(u,k),qY(k),qX(u,k),y-H*.12*k,.011*H*k,'#4d3a29');
     }
   }
   function coach(){
     let train=A.train,ra=1.18;
     const p=qX(ra,1)-C;if(p<10)return;
     let dist=s.event?mix(1,0,ease(s.event/.8)):1;
     // The last carriage stops with the open doorway beside the rider.
     let off=(s.pos-s.length)*.41-F*(1/.74-1);
     const sx=C+p*depth(90);c.imageSmoothingQuality="low";
     for(let x=sx;x<W+4;x+=3){
       const k=(x-C)/p, z=F/k-F,w=F*(1/k-1/(k+3/p));
       const ty=Y+(floor-Y)*k;
       let u=frac((z+off)/13.1+.5), sw=Math.min(.99999-u,Math.max(.001,w/13.1));
       if(sw>0)c.drawImage(train,u*train.width,0,sw*train.width,train.height,x,ty-.94*H*k,4,.94*H*k);
     }
     c.imageSmoothingQuality="medium";const g=grad(sx,0,W-sx,0,'rgba(253,209,168,.55)','rgba(23,16,24,.1)','rgba(13,9,19,.16)');
     shape([sx,qY(depth(90)),sx,qY(depth(90))-.94*H*depth(90),W,0,W,qY((W-C)/p)],g);
   }
   function sprite(n,x,y,h,flip=false,levitate=0){
     let img=A[n];if(!img)return;
     let w=img.width/img.height*h;
     if(x<-w||x>W+w||y<0||h<=0)return;
     shadow(x,y-.035*h,w*.83,h*.09,.72);
     c.save();c.translate(x,y);if(flip)c.scale(-1,1);
     c.drawImage(img,-w/2,-h-levitate,w,h);c.restore();
   }
   function market(){
     for(let j=7;j>=0;j--){
       let z=j*9-D%9+2;if(z<-2)continue;
       let k=depth(z),n=Math.floor(D/9)+j;
       for(let b of [-1,1]){
         if(s.act===0&&b===1)continue;
         let fac=rand(n+b*4),name=fac<.31?'crowd':fac<.53?'stall':fac<.72?'cart':fac<.85?'sack':'rear';
         let height={crowd:.40,stall:.58,cart:.50,sack:.25,rear:.41}[name]*k*H;
         let x=qX(b*(1.42+fac*.15),k);
         c.globalAlpha=.85+.15*sat(k*4);sprite(name,x,qY(k),height,b===1&&name!=='rear');
       }
     }
     c.globalAlpha=1;
   }
   function glint(x,y,r){
     c.save();c.globalCompositeOperation='lighter';glow(x,y,r*3.25,'rgba(255,158,41,.44)');c.restore();
     circle(x,y,r*1.03,'#6d3009cb','#ffe19a',Math.max(1,.08*r));
     gram(x,y,.88*r,t*1.4);circle(x-r*.24,y-r*.24,.16*r,'#fff596');
   }
   function actors(){
     const objects=s.objects.filter(o=>!o.hit&&o.z-s.pos>-3&&o.z-s.pos<97).sort((a,b)=>b.z-a.z);
     for(const o of objects){
       const z=o.z-s.pos,k=depth(z),x=qX(o.x,k),y=qY(k);
       if(o.kind==='flower'){const r=Math.min(.070*H*k,.105*W);c.globalAlpha=ease((z+1.38)/1.48);shadow(x,y-2,r*1.6,r*.38);glint(x,y-.18*H*k+sin(t*3+o.x*9)*r*.17,r);c.globalAlpha=1;}
       else if(o.kind==='tuk')sprite('tuk',x,y,.50*k*H);
       else {let h=({bus:.59,front:.37,rear:.36,sack:.205,cart:.39})[o.kind];
         sprite(o.kind,x,y,h*k*H,o.flip,k*sin(t*5+o.z)*.9);
       }
     }
   }
   function avatar(){
     if(s.act===4){cockpit();return}
     let mode=s.act, x=qX(s.x,1),y=floor;
     let h=[.405,.465,0,.43,.38,.476][mode]*H;
     let p=['bike','elephant','','walk','rear','cycle'][mode],img=A[p],w=h*img.width/img.height;
     let bob=Math.abs(sin(D*(mode===3?1.87:1.33)));
     let tick=sin(D*(mode===3?1.87:1.33));
     let lean=turn*(mode===1?.057:.145)+(mode===5?.035*sin(D)+s.sway*.24:mode===1?.024*tick:0);
     let e=ease(s.event/.91);
     if(mode===0&&s.event>0){
  c.save();c.translate(x,y);c.rotate(-.16);shadow(0,0,w*.94,h*.12);
  c.drawImage(img,img.width*.293,img.height*.49,img.width*.42,img.height*.51,-w*.21,-h*.51,w*.42,h*.51);
  for(const b of [-1,1]){
    segment(b*w*.18,-h*.41,b*w*.20,-h*.215,.044*w,'#29231e');
    segment(b*w*.195,-h*.41,b*w*.21,-h*.215,.012*w,'#d5af79');
  }
  segment(.23*w,-h*.33,.304*w,-h*.161,.119*w,'#5f4637');
  segment(.24*w,-h*.33,.32*w,-h*.167,.047*w,'#aa9275');
  circle(.306*w,-h*.16,.06*w,'#1d1a19','#b99364',.014*w);
  pill(-w*.27,-h*.56,w*.54,h*.112,h*.046,'#37251a','#935823',2);
  // A tank, swept bars and mirrors above the parked bike.
  pill(-w*.21,-h*.641,w*.42,h*.117,h*.052,grad(-w*.21,0,w*.42,0,'#6d3912','#db9e51','#9a5b1c'),'#37251a',1.5);
  for(const b of [-1,1]){
    segment(.07*b*w,-.604*h,.19*b*w,-.65*h,w*.032,'#241e1a');
    segment(.19*b*w,-.65*h,.355*b*w,-.64*h,w*.042,'#211d18');
    segment(.19*b*w,-.65*h,.24*b*w,-.688*h,w*.014,'#4e4535');
    circle(.245*b*w,-.70*h,.044*w,'#b8aa92','#4d4131',1.4);
  }
  c.restore();
  x=mix(x,qX(1.18,.74),e);h*=1-.16*e;y=mix(y,qY(.74)-H*.153,e)-Math.sin(Math.PI*e)*H*.035;p='walk';img=A[p];w=h*img.width/img.height;c.globalAlpha=1-ease((e-.64)/.35);}
     if(mode===3&&s.event>0){let k=depth(2.6);x=mix(x,qX(.52,k)-.083*H,e);y=mix(y,qY(k)-.042*H,e);h*=1-.31*e;w=h*img.width/img.height;c.globalAlpha=1-ease((e-.48)/.51);}
     c.save();
     if(mode===1||mode===5||mode===0){
       for(let j=0;j<13;j++){
          let u=frac(t*1.34+rand(j)),dx=(.22+u*.44)*w*(j%2?1:-1);
          glow(x+dx,y+.03*h+u*h*.21-sin(j*32)*.045*h,(.08+.24*u)*h,'rgba(255,206,148,'+(.28*(1-u))+')');
       }
     }
     shadow(x+.11*w,y-.022*h,w*.98,h*.105,.79);
     c.translate(x,y);c.rotate(lean);
     let hop=mode===3||mode===1?bob*h*.016:sin(D*3.7)*h*.003+sin(t*3)*.65;
     c.translate(0,-hop);
     if(mode===1||mode===3||mode===5){
       const start=mode===5?.688:.61;
       c.drawImage(img,0,0,img.width,img.height*start,-w/2,-h,w,h*start+.55);
       for(let i=0;i<2;i++){
         const hn=(1-start)*h;
         let du=(i===0?1:-1)*tick;
         let step=mode===5?du*.04:du*.10;
         c.save();c.translate(w*(i-1)*.5,-hn);
         c.transform(1,0,step*(mode===5?.19:.43),1,0,0);
         c.drawImage(img,img.width*.5*i,img.height*start,img.width*.5,img.height*(1-start),-.5,0,w*.5+1,hn*(1+step));
         c.restore();
       }
     }else c.drawImage(img,-w/2,-h,w,h);
     if(mode===5){
       // Loose cargo gently lags the handlebars.
       c.save();c.translate(-w*.137,-h*.615);c.rotate(-.085+.029*sin(D*1.69)+s.sway*.39);
       c.drawImage(A.sack,-w*.515,-w*.923,w*1.032,w*.947);
       for(let b of [-1,1]){
         segment(w*.36*b,-w*.573,w*.242*b,-w*.025,.027*w,'#64452b');
         segment(w*.36*b,-w*.573,w*.242*b,-w*.025,.013*w,'#e4ba79');
       }
       c.restore();
     }
     if(mode===1){c.globalCompositeOperation='lighter';let red=sin(t*17)>.0;glow(w*.02,-h*.155-h*.7,.078*h,red?'#fc2146':'#204dff');}
     if(mode===0&&!s.event){c.globalCompositeOperation='lighter';glow(0,-.367*h,.072*h,s.brake?'#ff3019':'#ff2f1f92')}
     c.restore();c.globalAlpha=1;
   }
   function cockpit(){
     const w=W,h=H,x=W*.5+turn*10,y=sin(D*2)*1.9;
     c.save();c.translate(0,y);
     fill(0,0,w,h*.089,grad(0,0,0,h*.1,'#160e09','#402713','#1a100a'));
     for(const b of [0,1]){
       c.save();if(b){c.translate(w,0);c.scale(-1,1)}
       shape([0,0,.07*w,.091*h,.115*w,.717*h,.02*w,.92*h,0,.83*h],'#1a1714');
       shape([.018*w,0,.055*w,.083*h,.098*w,.68*h,.056*w,.7*h],grad(0,0,0,h,'#582407','#dc9414','#f4b333','#67411d'));
       segment(w*.076,h*.28,w*.13,h*.69,h*.009,'#39332d');c.restore();
     }
     shape([0,.045*h,w,.045*h,w,.16*h,.84*w,.12*h,.18*w,.12*h,0,.16*h],grad(0,h*.05,0,h*.1,'#7c4e16','#e8a711','#d08a16','#53351b'));
     for(let j=0;j<11;j++)circle(w*(.07+j*.086),h*.086,1.5,'#342a20');
     c.save();c.globalCompositeOperation='overlay';c.globalAlpha=.46;
     for(let u=0;u<w;u+=.45*h)c.drawImage(A.rear,42,26,115,15,u,0,.45*h,h*.099);
     c.restore();segment(.09*w,.125*h,.91*w,.125*h,3,'#45321b');
     segment(x,.08*h,x,.155*h,h*.007,'#201711');
     pill(x-.057*h,.142*h,.114*h,.058*h,6,grad(0,.14*h,0,h*.06,'#8fb7c0','#e9d9c2','#826156'),'#1a1511',5);
     c.save();pill(x-.057*h,.142*h,.114*h,.058*h,6,null);c.clip();c.drawImage(A.del,165,70,345,280,x-.057*h,.142*h,.114*h,.058*h);c.fillStyle='#abcac34c';c.fillRect(x-.057*h,.142*h,.114*h,.058*h);c.restore();
     let tx=x-.13*h;segment(tx,.119*h,tx+.011*h*sin(t*3),.213*h,2,'#392517');gram(tx+.011*h*sin(t*3),.226*h,.017*h,t*.45);
     shape([0,.72*h,w*.18,.675*h,w*.82,.675*h,w,.72*h,w,h+8,0,h+8],grad(0,.67*h,0,.29*h,'#151411','#0d4639','#0c281e','#100f0e'));
     c.save();c.globalAlpha=.15;c.globalCompositeOperation='overlay';c.drawImage(A.road,0,.725*h,w,.32*h);c.drawImage(A.road,0,0,w,.11*h);c.restore();
     for(let j=0;j<31;j++){let u=rand(j+4);segment(u*w,.715*h+rand(j)*h*.29,u*w+rand(j+52)*21,.716*h+rand(j)*h*.29,.7,'#e1c08642')}
     c.save();
     shape([0,.674*h,.18*w,.63*h,.82*w,.63*h,w,.674*h,w,.753*h,.83*w,.718*h,.17*w,.718*h,0,.753*h],grad(0,.625*h,0,.126*h,'#36190e','#f4b843','#a36a10','#412b15'),'#372413',3);
     c.clip();c.globalCompositeOperation='overlay';c.globalAlpha=.67;c.drawImage(A.tuk,52,29,239,14,0,.628*h,w,.12*h);c.restore();
     for(let m=0;m<7;m++)circle(w*(.19+m*.1),h*.657,h*.0031,'#473328','#e5b268',1);
     segment(.18*w,.71*h,.87*w,.71*h,3,'#c99b50');
     segment(.18*w,.66*h,.66*w,.56*h,h*.01,'#1d1916');
     segment(.38*w,.63*h,.69*w,.57*h,h*.014,'#161715');
     circle(x,h*.78,h*.073,'#292722','#928472',4);
     circle(x,h*.78,h*.062,'#edddb3','#0b120c',2);
     for(let i=0;i<13;i++){
        const a=2.6+i*4.22/12;
        segment(x+cos(a)*h*.048,h*.78+sin(a)*h*.048,x+cos(a)*h*.058,h*.78+sin(a)*h*.058,2,'#2a2521')
     }
     const n=2.6+s.speed*.187;
     segment(x,h*.78,x+cos(n)*h*.045,h*.78+sin(n)*h*.045,3,'#c13318');circle(x,h*.78,4,'#221d14');
     label('KM/H',x,.815*h,h*.013,'#302314','center');
     c.save();c.translate(x,.846*h);c.rotate(turn*.052);
     segment(-.255*h,0,.216*h,0,h*.023,'#171514');segment(-.249*h,-h*.008,.216*h,-h*.008,h*.004,'#8b7055');
     for(const b of [-1,1]){
       pill((b>0?.131:-.25)*h,-.017*h,.117*h,.04*h,.018*h,grad(0,-h*.023,0,h*.047,'#31261d','#806a50','#282320'));
       for(let i=0;i<11;i++)segment(b*(.15+i*.008)*h,-.014*h,b*(.15+i*.008)*h,.015*h,.002*h,'#30241a');
     }
     c.restore();c.save();c.globalAlpha=.23;c.globalCompositeOperation='overlay';c.drawImage(A.road,0,.81*h,w,.22*h);c.restore();
     for(let b of [-1,1]){const u=x+b*h*.105;circle(u,.761*h,8,'#101816','#726b55',2);circle(u,.761*h,4,b<0?'#e9ab2e':'#4bad77');}c.restore();
     driver(x,h,w);
   }
   function driver(x,h,w){
     // Passenger's point of view. A separate torso, flexed arm and dark leather seat.
     const cx=x+Math.min(w*.195,h*.138)+sin(D*.97)*h*.006;
     const top=h*(.447+sin(D*2)*.004),ww=h*.411;
     c.save();
     c.translate(cx,top);c.rotate(.04+turn*.086);
     // Darken the driver on a separate matte so the windscreen stays transparent.
     if(!A.driver){
        const v=document.createElement('canvas');v.width=245;v.height=612;
        const ctx=v.getContext('2d');ctx.drawImage(A.walk,0,0,245,612);
        ctx.globalCompositeOperation='source-atop';ctx.fillStyle='#321d184f';ctx.fillRect(0,0,245,612);
        A.driver=v;
     }
     c.scale(ww/245,ww/245);c.translate(-122.5,0);
     // Shoulder and back follow the turn. The original upper arm remains attached.
     c.save();shape([4,0,244,0,244,302,62,302,70,216,56,224,30,221,28,207,4,144],null);
     c.clip();c.drawImage(A.driver,0,0);c.restore();
     // Bend the shaded forearm at its elbow to reach the handle.
     const angle=.04+turn*.086, steer=turn*.052;
     const dx=x-cx-.173*h*cos(steer), dy=.837*h-top-.173*h*sin(steer);
     const xx=(dx*cos(angle)+dy*sin(angle))*245/ww+74.5;
     const yy=(dy*cos(angle)-dx*sin(angle))*245/ww-213;
     const reach=clamp(Math.hypot(xx,yy)/119,.62,1.12);
     c.save();c.translate(48,213);c.rotate(Math.atan2(-xx,yy)-Math.atan2(15,119*reach));
     c.scale(1,reach);c.translate(-48,-213);
     shape([26,206,61,204,61,305,50,363,8,363,8,284],null);c.clip();
     c.drawImage(A.driver,0,0);c.restore();
     c.restore();
     const sy=.905*h,sw=Math.min(h*.655,w*.808),sx=x-sw*.355;
     c.save();
     pill(sx,sy,sw,h*.191,h*.041,grad(0,sy,0,h*.148,'#79543f','#432516','#25140d','#311f19'),'#150b09',4);c.clip();
     c.globalAlpha=.49;c.globalCompositeOperation='overlay';c.drawImage(A.rear,26,23,153,22,sx,sy,sw,.121*h);
     c.restore();segment(sx+h*.045,sy+.023*h,sx+sw-.045*h,sy+.023*h,1,'#bf936869');
   }
   function shop(){
     const wide=W/H>.82, img=s.event?A.after:A.before;
     const zoom=1+.022*sin(t*.8)+.016*sin(t*1.7);
     let h=Math.max(H,W*.76)*zoom,w=h*img.width/img.height;
     if(w<W){
       c.drawImage(A.del,0,0,W,H);fill(0,0,W,H,'#271411ca');
       let r=(W-w)/2;fill(r-100,0,104,H,grad(r-100,0,104,0,'#20131000','#1c100a'));fill(r+w,0,100,H,grad(r+w,0,100,0,'#1c100a','#20131000'));
     }
     let x=(W-w)/2;if(W/h<.75){x-=w*.03}
     c.drawImage(img,x,-(h-H)*.29,w,h);
     if(s.event){
       for(let j=0;j<60;j++){
         let a=rand(j)*6.28,r=s.event*(rand(j+19)*.4+.14)*H;
         fill(x+.75*w+cos(a)*r,h*.34-(h-H)*.29+sin(a)*r+s.event*s.event*H*.24,5,7,['#c6ff24','#e21061','#faab28'][j%3]);
       }
     }
   }
   return function draw(width,height,state){
     W=width;H=height;s=state;t=s.time;D=s.pos;turn=s.lean;
     F=s.act===4?4.3:5.6;floor=H*(s.act===4?.91:.82);
     Y=H*(s.act===4?.325:(W/H<.85?.306:.368))+H*(sin(D*1.4)*.0017);
     R=Math.min(W*.439,H*.65);C=W*.5-R*(s.x*.11+turn*.065);T=t;
     c.save();c.lineJoin='round';c.lineCap='round';fill(0,0,W,H,'#a77e66');
     if(s.act===2)shop();
     else{
       plate();market();if(s.act===0)coach();actors();avatar();
       for(let j=0;j<48;j++){
         const u=frac(rand(j*4+19)+t*(.034+rand(j)*.063));
         let x=rand(j*39+52)*W+sin(t*1.3+j)*.035*H;
         circle(x,H*(.25+.75*u),.32+u*1.6,'#ffe3a190')
       }
       glow(W*.14,H*.15,H*.42,'#ffce7327');
     }
     fill(0,0,W,H,grad(0,0,0,H,'#22100e5c','#231b1300','#231b1300','#24120700','#170d0a5c'));
     if(s.bump>.27)fill(0,0,W,H,'rgba(235,73,29,'+(s.bump-.27)*.44+')');
     c.restore();
   }
 }
 MR.makeScene=makeScene;
})(globalThis);

