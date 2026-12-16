// Procedural field recording. The game and capture feed this same Web Audio graph.
export function soundRig(ctx,offline=false){
 const out=ctx.createGain();out.gain.value=.68;out.connect(ctx.destination);
 const dry=ctx.createGain();dry.gain.value=.80;dry.connect(out);
 const echo=ctx.createGain();echo.gain.value=.36;
 const delay=ctx.createDelay();delay.delayTime.value=.121;
 const damp=ctx.createBiquadFilter();damp.type='lowpass';damp.frequency.value=3080;
 echo.connect(delay);delay.connect(damp);damp.connect(out);damp.connect(echo);
 const hiss=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate);
 let seed=24;
 for(let c=0;c<2;c++){const chan=hiss.getChannelData(c);for(let i=0;i<chan.length;i++)chan[i]=2*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-1;}
 const route=(node,p,amount)=>{
  let pan=ctx.createStereoPanner();pan.pan.value=p;node.connect(pan);pan.connect(dry);if(amount>0){const send=ctx.createGain();send.gain.value=amount;pan.connect(send);send.connect(echo);}
 };
 const bank=ctx.createGain();bank.gain.value=1;bank.connect(dry);
 function bed(f,q,v,rate,base,offset,kind){
  const src=ctx.createBufferSource(),filt=ctx.createBiquadFilter(),g=ctx.createGain(),w=ctx.createOscillator(),a=ctx.createGain();
  src.buffer=hiss;src.loop=true;src.playbackRate.value=base;filt.type=kind;filt.frequency.value=f;filt.Q.value=q;
  src.connect(filt);filt.connect(g);g.connect(bank);g.gain.value=v;w.frequency.value=rate;a.gain.value=v*.42;w.connect(a);a.connect(g.gain);
  src.start(0,offset);w.start(0);
 }
 bed(295,1.6,.24,.165,.74,.22,'lowpass');bed(1260,6,.056,.299,1.03,1.61,'bandpass');bed(4100,2.6,.013,.68,1.05,2.78,'highpass');
 const noise=(at,len,vol,freq,Q,pan=0,attack=.004,dec=.06)=>{
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();
  src.buffer=hiss;filter.type='bandpass';filter.Q.value=Q;filter.frequency.value=freq;
  src.connect(filter);filter.connect(g);route(g,pan,.62);
  g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(vol,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+len);
  src.start(at,(at*3.1)%3.2);src.stop(at+len+.025);
 };
 function note(at,len,vol,hz,end,pan=0,shape='sine',attack=.008){
  const src=ctx.createOscillator(),g=ctx.createGain();
  src.type=shape;src.frequency.setValueAtTime(hz,at);src.frequency.exponentialRampToValueAtTime(end,at+len);src.connect(g);route(g,pan,.78);
  g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(vol,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+len);src.start(at);src.stop(at+len+.02);
 }
 const now=t=>offline?t:ctx.currentTime;
 let lastBreath=-1,nextPing=.54,foot=0;
 return {
  step(t,strength,pan,up){
    const at=now(t);
    if(t>lastBreath+2.75){
     lastBreath=t;noise(at,1.5,.065,1610,3,-.12,.46);
     noise(at+1.06,.97,.09,886,2,.16,.29);noise(at+1.13,.82,.032,3800,2,.1,.14);
    }
    if(t>=nextPing && strength>.15){nextPing=t+1.72-1.43*strength;
      note(at,.216,.007+.026*strength,861+strength*180,861+strength*180,pan);
      noise(at,.13,.034,4480,3,pan);
    }
  },
  foot(t,running,onStair){
    const a=now(t),p=foot++%2?-.25:.25,v=running?1.16:1;
    note(a,.21,.176*v,onStair?195:118,47,p);
    noise(a,.22,.58*v,211,1.05,p);noise(a+.011,.26,.27,1375,1.1,p);noise(a+.062,.28,.126,3416,2.87,p);
    if(onStair)note(a,.264,.061,367,179,-p,'triangle');
    if(foot%4===1){noise(a+.12,.19,.15,3900,2.66,p);note(a+.11,.164,.061,1953,946,p);}
  },
  probe(t){
    const a=now(t);noise(a,.46,.35,1154,2,.1);
    note(a,.4,.072,224,1329,.0,'triangle');note(a+.075,.37,.039,930,3380,.23);
  },
  lock(t,i){
   const a=now(t);noise(a,.39,.25,2825,4,-.35);noise(a+.06,.26,.4,165,1,.35);
   for(let j=0;j<3;j++){const f=[388,517,776,1035,1294][j+i];note(a+.13*j,.79,.078,f,f*.996,j*.35-.35,'triangle');}
   if(i===2)for(let j=0;j<4;j++)note(a+.61+j*.23,1.38,.115,[387,518,581,776][j],[387,518,581,776][j],.14,'sine',.127);
  },
  gain(t,v){const a=now(t);out.gain.cancelScheduledValues(a);out.gain.setTargetAtTime(v?.68:0,a,.027);if(!offline&&v&&ctx.state==='suspended')ctx.resume()?.catch(()=>{});},
  context:ctx
 };
}
