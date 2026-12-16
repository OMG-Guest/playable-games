/* Marigold Rush • four cities, six challenges, one delivery */
(async function(){
 const {drawTools,makeScene,readArt,sat,clamp,mix,ease,rand}=MR;
 const cv=document.querySelector('canvas'),c=cv.getContext('2d',{alpha:false});
 const $=id=>document.getElementById(id);
 const ink=drawTools(c),{fill,shape,circle,pill,label,segment,gram,grad,glow}=ink;
 const img=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error('Missing '+src));i.src=src});
 const A=await readArt(img);
 // Alpha testing for painterly billboard mattes. Preserve the rider's weathered ivory shirt.
 for(const k of ['bike','elephant','cycle','walk','rear','tuk']){
    let src=A[k],m=document.createElement('canvas');m.width=src.width;m.height=src.height;
    let g=m.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0);
    const v=g.getImageData(0,0,m.width,m.height),d=v.data;
    for(let i=0;i<d.length;i+=4){
       let bright=Math.min(d[i],d[i+1],d[i+2]),a=sat((d[i+3]-213)/25);
       d[i+3]=255*sat((225-bright)/35)*Math.max(a,sat((229-bright)/20)*.92);
    }
    g.putImageData(v,0,0);A[k]=m;
 }
 // Feather the physical road into market edges once instead of compositing per scan line.
 {
   const src=A.road,m=document.createElement('canvas');
   m.width=src.width;m.height=src.height;
   const g=m.getContext('2d'),mask=g.createLinearGradient(0,0,m.width,0);
   for(const [p,a] of [[0,0],[.07,.25],[.18,.86],[.24,1],[.76,1],[.82,.86],[.93,.25],[1,0]])mask.addColorStop(p,'rgba(0,0,0,'+a+')');
   g.drawImage(src,0,0);g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,m.width,m.height);
   A.street=m;
 }
 const scene=makeScene(c,A),audio=new Soundtrack();
 const stages=[
   ['Mumbai','Catch the local','Motorcycle',185,12.8],
   ['Jaipur','Cross the pink gate','Elephant',139,9.7],
   ['Delhi','Street barber','Makeover',1,0],
   ['Delhi','Walk to the auto','On foot',21,3.3],
   ['Delhi','Thread the bazaar','Auto-rickshaw',143,12.1],
   ['Varanasi','Deliver the parcels','Cargo cycle',149,10.9]
 ];
 let W,H,L,ui=[],held=new Set(),pointer=null,last=0,lastPlayer=null,sound=true,best=0;
 const gold='#ffc239',cream='#fff2d7',night='#211716',crimson='#9d3018',serif='Georgia, "Times New Roman", serif';
 const s={phase:'welcome',score:0,time:0,lives:3,elapsed:0,clearCount:0,seed:41};
 const stateRef = s;
 try{best=Number(localStorage.getItem('marigoldBest')||0)}catch{}
 function size(){
   let ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(2150000/(innerWidth*innerHeight)));
   W=innerWidth;H=innerHeight;L=Math.min(W,H);
   cv.width=Math.round(W*ratio);cv.height=Math.round(H*ratio);
   c.setTransform(cv.width/W,0,0,cv.height/H,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
 }
 size();addEventListener('resize',size);
 function show(txt,ttl=1.1){s.note=txt;s.noteT=ttl;$('ann').textContent=txt}
 function stage(i,retry=false){
    if(!retry){s.entryScore=s.score;s.entryTime=s.elapsed}
    else{s.score=s.entryScore;s.elapsed=s.entryTime}
    Object.assign(s,{act:i,pos:0,x:0,lean:0,sway:0,bump:0,marks:0,stepTime:0,barber:0,lives:3,
      inv:0,event:0,length:stages[i][3],speed:stages[i][4],target:null,brake:false,objects:[],note:'',noteT:0,
      goal:false,swirl:0,prompt:false,hitCue:0});
    held.clear();pointer=null;
    if(i===2)return;
    if(i===3){s.x=-.52;s.objects.push({kind:'tuk',z:23.6,x:.52},{kind:'bus',z:39,x:-.57});return}
    // At most one obstacle per row. Alternate clear lanes and introduce curves to the route.
    const paths=[
      [0,-1,0,1,0,-1,0,1,0,1],
      [0,1,0,-1,0,1,0,-1,0,1],
      [],[],[0,-1,0,1,0,-1,0,1,0,0],[0,1,0,-1,0,1,0,-1,0,0]
    ];
    const load=i===0?['rear','cart','front','sack']:i===1?['sack','cart','rear','sack']:['front','bus','rear','cart'];
    for(let j=0;j<10;j++){
       let lane=paths[i][j],z=s.length*(.078+j*.086);
       if(j%2===0||j===9)s.objects.push({kind:'flower',x:(j%2===0&&j<8?paths[i][j+1]:lane)*.64,z});
       if(j%2===1&&j<9){
         const n=load[(j-1)/2];s.objects.push({kind:n,x:lane===0?-.63:(j===7?-lane*.66:0),z:z+1,flip:j%3===0});
       }
    }
 }
 function start(i=0){
   if(s.phase==='paused'){pause();return}
   audio.arm();audio.effect('go');
   s.phase='run';s.score=0;s.elapsed=0;s.clearCount=0;s.startAt=i;
   stage(i);$('pause').hidden=false;$('ann').textContent=stages[i][1];
 }
 stage(0);
 function lose(){
   audio.effect('bump');s.bump=.64;s.inv=1.15;s.lives--;s.speed*=.45;s.score=Math.max(0,s.score-40);
   show('Cargo shaken',.8);
   if(s.lives<=0){s.phase='retry';$('pause').hidden=true}
 }
 function trigger(){
   if(s.phase!=='run'||s.event)return;
   if(s.act===2){
     let dist=Math.abs(needle()-.52);
     if(dist<.145){
       audio.effect('snip');audio.effect('stamp');s.barber++;s.score+=150;s.hitCue=.22;
       if(s.barber>=3){s.event=.001;s.score+=200;audio.effect('win')}
       else show(s.barber===1?'Trim!':'Shape!',.46)
     }else {audio.effect('snip');show('Wait for gold',.55)}
     return;
   }
   if(s.prompt){s.event=.001;audio.effect(s.act===0?'station':'enter');s.score+=180;return}
   if(s.act!==3){s.brake=true;}
 }
 const needle=()=>.5+.43*Math.sin(s.stepTime*(2.5+.37*s.barber)+s.barber*1.4);
 function pause(){
   if(!['run','paused'].includes(s.phase))return;
   s.phase=s.phase==='paused'?'run':'paused';s.brake=false;s.target=null;held.clear();pointer=null;
   if(s.phase==='run')audio.arm()
 }
 function fresh(){
    if(s.phase==='retry'){s.phase='run';stage(s.act,true);$('pause').hidden=false;audio.arm()}
    else start()
 }
 function home(){s.phase='welcome';s.score=0;s.elapsed=0;s.clearCount=0;stage(0);$('pause').hidden=true}
 function transition(){
   s.clearCount++;
   if(s.act===5){
     s.phase='done';audio.effect('win');$('pause').hidden=true;
     s.score+=Math.max(0,Math.ceil((100-s.elapsed)*11));best=Math.max(best,s.score);
     try{localStorage.setItem('marigoldBest',String(best))}catch{}
   }else{stage(s.act+1);audio.effect('go');$('ann').textContent=stages[s.act][1]}
 }
 function sim(d){
   if(s.phase==='paused')return;
   s.time+=d;
   if(s.phase!=='run')return;
   s.elapsed+=d;s.stepTime+=d;s.noteT-=d;s.inv-=d;s.hitCue-=d;s.bump=Math.max(0,s.bump-d);
   if(s.event){s.event+=d;
      if(s.event>(s.act===2?1.95:s.act===0||s.act===3?1.23:.87))transition();return}
   if(s.act===2)return;
   let input=(held.has('KeyD')||held.has('ArrowRight')?1:0)-(held.has('KeyA')||held.has('ArrowLeft')?1:0);
   if(s.target!==null)input=clamp((s.target-s.x)*8,-1,1);
   let p=clamp(s.x+input*d*(s.act===1?1.4:1.86),-.88,.88);
   s.lean=mix(s.lean,(p-s.x)/(d*1.79),1-Math.exp(-d*8));
   s.x=p;s.sway=mix(s.sway,-s.lean*.32,1-Math.exp(-d*3.9));
   let throttle=s.brake||held.has('KeyS')||held.has('ArrowDown')?.52:held.has('KeyW')||held.has('ArrowUp')?1.26:1;
   s.speed=mix(s.speed,stages[s.act][4]*throttle,1-Math.exp(-d*3.4));
   s.pos=Math.min(s.length,s.pos+s.speed*d);
   for(const o of s.objects){
     if(o.hit||o.kind==='tuk')continue;
     let r=o.z-s.pos;
     if(o.kind!=='flower'&&r<9&&!o.horned&&['bus','front'].includes(o.kind)){o.horned=true;audio.effect('horn',o.x)}
     if(r<.46&&r>-.65){
       let dist=Math.abs(o.x-s.x);
       if(o.kind==='flower'){
          if(dist<.32){o.hit=true;s.marks++;s.score+=100;audio.effect('stamp',o.x);show('+100',.51)}
       }else if(dist<(o.kind==='bus'?.32:.28)&&s.inv<=0){o.hit=true;lose();if(s.phase!=='run')return}
     }
   }
   if(s.pos>=s.length){
     if(s.act===0||s.act===3){
       s.speed=0;let aligned=s.x>(s.act===0?.31:.12)&&s.x<=.88;
       
       s.prompt=aligned;
     }else{s.event=.001;s.score+=s.lives*60;audio.effect('stamp')}
   }
 }
 const bBox=(x,y,w,h,fn)=>ui.push({x,y,w,h,fn});
 function chip(txt,x,y,w,h,fn,bright=true){
   c.save();c.shadowBlur=13;c.shadowColor='#1207005a';c.shadowOffsetY=3;
   pill(x,y,w,h,h/2,bright?gold:'#2a1815e8',bright?'#ffeebd':'#fff4d277',1.2);c.restore();
   label(txt,x+w*.5,y+h*.51,clamp(h*.35,14,20),bright?night:cream,'center','800','Arial, sans-serif',w-16);bBox(x,y,w,h,fn)
 }
 function hud(){
   const compact=W<520,sh=H<450,margin=16,dim=clamp(L/390,.87,1.32);
   const cw=Math.min(251,W-122),active=s.act!==2&&s.act!==3;
   const mask=grad(0,0,0,113,'#180d08ad','#180d0800');
   fill(0,0,W,113,mask);
   pill(margin,14,cw,55,14,'#211615dd','#f7e5c742');
   label(stages[s.act][1],margin+12,31,compact?15:17,cream,'left','800','Arial, sans-serif',cw-21);
   if(active){
     gram(margin+23,53,8);label(s.marks+'/6',margin+38,54,14,gold);
     for(let i=0;i<3;i++)pill(margin+82+i*15,50,10,7,3,i<s.lives?'#dbed91':'#6a5244');
   }else label(s.act===2?'Style '+s.barber+'/3':'Meet the driver',margin+12,53,14,gold);
   label(s.score.toLocaleString('en-US'),margin+cw-12,54,14,cream,'right');
   const nW=(W-2*margin)/6;
   for(let i=0;i<6;i++){
     fill(margin+i*nW,78,nW-4,3,'#2d1816a0');
     const portion=i<s.act?1:i>s.act?0:(s.act===2?s.barber/3:s.pos/s.length);
     if(portion>0)fill(margin+i*nW,78,(nW-4)*portion,3,gold);
   }
   let place=stages[s.act][0];
   c.save();c.shadowBlur=6;c.shadowColor='#170e0d';c.shadowOffsetY=2;
   label(place,W-margin,H-45,clamp(L*.061,23,40),cream,'right','italic 800',serif);
   label('I N D I A',W-margin,H-20,12,gold,'right','800');c.restore();
   if(s.act!==2){
      let r=clamp(L*.089,31,57),xx=margin+r,yy=H-margin-r;
      c.save();circle(xx,yy,r,'#eadab9','#261713',4);c.clip();c.translate(xx,yy);c.rotate(.24*Math.sin((s.pos+4)*.013));
      let phase=(s.pos*1.3)%(r*.65);
      for(let i=-2;i<=2;i++)for(let j=-3;j<=2;j++)fill(r*.62*i+r*.067,r*.65*j+phase,r*.46,r*.49,['#99816b','#796957','#a49278'][(i+j+9)%3]);
      segment(-s.x*7,-r*1.1,-s.x*7,r*1.1,8,'#432d20');segment(-s.x*7,-r*1.1,-s.x*7,r*1.1,4,'#f6b124');
      shape([0,-9,-7,7,0,4,7,7],'#fff8db','#1b2430',2);c.restore();
      circle(xx,yy-r,9,'#211716');label('N',xx,yy-r,10,cream,'center');
      if(s.act!==3&&!sh)label(Math.round(s.speed*3.6)+' km/h',xx,yy-r-20,13,cream,'center');
   }
   let cx=W*.5,base=H-(sh?48:77);
   if(s.act===2){
      if(s.event){label('MAGENTA!',cx,H*.74,clamp(L*.069,25,44),gold,'center','900',serif)}
      else{
        const rw=Math.min(W*.79,434),x=cx-rw*.5,y=H*.676;
        pill(x-6,y-31,rw+12,57,15,'#180c09df');label('Tap when the needle hits gold',cx,y-14,15,cream,'center','700','Arial, sans-serif',rw-9);
        pill(x,y,rw,12,6,'#785341');pill(x+rw*.375,y,.29*rw,12,5,gold);circle(x+needle()*rw,y+6,10,cream,night,2);
        chip(s.noteT>0?s.note:'Trim  ·  Space',cx-82,y+36,164,46,trigger)
      }
   }else if(s.prompt&&!s.event)chip(s.act===3?'Get in':'Board train',cx-73,base-32,146,48,trigger);
   else if(s.pos>=s.length&&!s.event){
      pill(cx-94,H*.62-21,188,42,21,'#211716f2');
      label('Steer right',cx,H*.62,16,gold,'center');
   }else if(s.noteT>0||s.event){
      c.save();c.shadowColor=night;c.shadowBlur=8;
      label(s.event?'Leg clear':s.note,cx,H*.238,clamp(L*.051,18,35),gold,'center','900',serif);c.restore();
   }else if(s.stepTime<3.5&&s.act===0&&!sh){
      pill(cx-110,H-(compact?149:63),220,41,22,'#150e0ad9');
      label('Drag or A / D to steer',cx,H-(compact?128:42),15,cream,'center')
   }
 }
 function draw(){
   ui.length=0;
   scene(W,H,s);
   let mx=W*.5,r=clamp(L*.12,41,79);
   if(s.phase==='welcome'){
     const wide=W/H>1.19,sz=clamp(Math.min(L*.145,H*.115),34,95),lx=wide?W*.066:W*.068,ty=H*(wide?.265:.185);
     if(wide)fill(0,0,W,H,grad(0,0,W*.8,0,'#160c0aee','#170b0666','#1d101000'));
     else fill(0,0,W,H,grad(0,0,0,H,'#1c0a03e3','#180b064b','#24130700','#160800e3'));
     c.save();c.translate(lx,ty);c.rotate(-.055);
     c.shadowBlur=8;c.shadowColor='#1508079c';c.shadowOffsetY=3;
     label('THE STREET RELAY',3,-sz*.84,clamp(sz*.22,13,17),gold,'left','800');
     label('Marigold',0,0,sz,cream,'left','italic 900',serif,W*.78);
     label('Rush',sz*.22,sz*.86,sz*1.12,gold,'left','italic 900',serif);
     gram(sz*2.99,sz*.85,sz*.32,s.time*.33);
     c.restore();
     let left=wide?lx:mx-Math.min(W*.81,312)*.5,pw=wide?Math.min(W*.33,313):Math.min(W*.81,312),h=clamp(H*.068,43,58);
     let y=H-(wide?H*.2:h+45);
     c.save();c.shadowBlur=6;c.shadowColor='#140801';c.shadowOffsetY=1;
     const caption=wide?'Collect marigolds. Dodge traffic.':'Collect marigolds. Dodge traffic.';
     label(caption,left+pw*.5,y-26,16,cream,'center','800','Arial, sans-serif',pw+20);c.restore();
     chip('Start relay',left,y,pw,h,()=>start());
     if(H>365)label('Four cities  /  Six legs',left+pw*.5,y+h+20,14,cream,'center');
   }else if(s.phase==='run')hud();
   else{
      fill(0,0,W,H,'#180c08ab');
      const mode=s.phase,done=mode==='done',pauseOn=mode==='paused';
      let yy=H*.42,pw=Math.min(275,W*.73);
      gram(mx,yy-90,25,s.time*.24);
      label(done?'Delivered!':pauseOn?'Paused':'Cargo dropped',mx,yy-23,clamp(L*.094,30,68),cream,'center','italic 800',serif,W*.91);
      label(done?s.score+' pts   /   '+s.elapsed.toFixed(1)+' s   /   Best '+best:stages[s.act][0]+'   /   '+stages[s.act][2],mx,yy+31,17,gold,'center','700','Arial, sans-serif',W*.86);
      chip(done?'Play again':pauseOn?'Resume':'Retry this leg',mx-pw/2,yy+60,pw,46,pauseOn?pause:fresh);
      chip('Title screen',mx-pw/2,yy+118,pw,42,home,false);
   }
 }
 function click(e){
   audio.arm();const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;
   const hit=ui.find(u=>x>=u.x&&y>=u.y&&x<=u.x+u.w&&y<=u.y+u.h);
   if(hit){hit.fn();return}
   if(s.phase==='run'){
     if(s.act===2){trigger();return}
     pointer={id:e.pointerId,x,start:s.x};cv.setPointerCapture?.(e.pointerId);
     s.target=clamp(s.x+(x/W-.5)*.5,-.88,.88);
   }
 }
 cv.addEventListener('pointerdown',click);
 cv.addEventListener('pointermove',e=>{if(pointer?.id===e.pointerId&&s.phase==='run')s.target=clamp(pointer.start+(e.clientX-pointer.x)/(Math.min(W,H*.92)*.34),-.875,.875)});
 const up=e=>{audio.arm();if(pointer?.id===e.pointerId){s.target=null;pointer=null}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 $('sound').addEventListener('click',()=>{sound=!sound;audio.arm();audio.mute(!sound);$('sound').setAttribute('aria-pressed',String(sound))});
 $('pause').addEventListener('click',pause);
 addEventListener('keydown',e=>{
    if(!['Space','Enter','KeyE','KeyA','KeyD','KeyS','KeyW','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape','KeyR','KeyP'].includes(e.code))return;
    if(e.target?.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter'))return;
    e.preventDefault();if(e.repeat)return;
    audio.arm();held.add(e.code);
    if(e.code==='Escape'||e.code==='KeyP'){pause();return}
    if(e.code==='KeyR'&&s.phase!=='welcome'){if(s.phase==='run'){stage(s.act,true)}else fresh();return}
    if(['Enter','Space','KeyE'].includes(e.code)){
      if(s.phase==='paused')pause();else if(s.phase==='run')trigger();else fresh();
    }
 });
 addEventListener('keyup',e=>{held.delete(e.code);if(e.code==='Space'||e.code==='KeyE'||e.code==='Enter')s.brake=false});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&s.phase==='run'){pause();audio.ambient(0,s.act,0,false)}last=0});
 const tick=ts=>{let d=last?clamp((ts-last)/1e3,.0001,.06):.016;last=ts;
    sim(d);audio.ambient(d,s.act,s.speed,s.phase==='run');draw();requestAnimationFrame(tick)};
 $('load').hidden=true;requestAnimationFrame(tick)
})().catch(err=>{console.error(err);document.getElementById('load').textContent='The street could not load. Refresh to retry.'});

