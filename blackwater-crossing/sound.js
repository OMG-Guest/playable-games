// Original procedural Web Audio. The same graph runs live and in the offline proof.
const lerp=(a,b,k)=>a+(b-a)*k;
export function seeded(seed){
  let n=seed>>>0;
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
export class StormSound{
  constructor(ctx,seed=92173,offset=ctx.currentTime+.05){
    this.ctx=ctx;this.origin=offset;this.seed=seed;this.r=seeded(seed);this.events=[];
    this.master=ctx.createGain();this.master.gain.value=.73;
    this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=10300;this.filter.Q.value=.30;
    this.limiter=ctx.createDynamicsCompressor();
    this.limiter.threshold.value=-15;this.limiter.knee.value=18;this.limiter.ratio.value=4.0;this.limiter.attack.value=.02;this.limiter.release.value=.44;
    this.filter.connect(this.limiter);this.limiter.connect(this.master);this.master.connect(ctx.destination);
    this.white=this.noise(6.15,seed-441);
    this.wind=this.layer('lowpass',510,.42,.29,0.15,0,-.18);
    this.rain=this.layer('highpass',2300,.34,.22,.77,0,.24);
    this.water=this.layer('bandpass',426,.44,.10,1.66,0,-.38);
    this.low=this.layer('lowpass',215,.39,.14,2.5,0,.12);
    this.room=this.layer('bandpass',1280,.65,.055,1.92,1.05,.49);
    this.stopList=[];
  }
  noise(seconds,seed){
    const sr=this.ctx.sampleRate,n=Math.ceil(sr*seconds),b=this.ctx.createBuffer(2,n,sr);
    for(let j=0;j<2;j++){
      const r=seeded(seed+734*j),a=b.getChannelData(j);
      for(let i=0;i<a.length;i++)a[i]=r()*2-1;
    }
    return b;
  }
  at(t){return this.origin+Math.max(0,t);}
  layer(kind,f,q,gain,offset,start,pan=0){
    const x=this.ctx,src=x.createBufferSource(),filt=x.createBiquadFilter(),g=x.createGain();
    src.buffer=this.white;src.loop=true;filt.type=kind;filt.frequency.value=f;filt.Q.value=q;
    g.gain.value=gain;src.connect(filt);filt.connect(g);
    const panNode=x.createStereoPanner?.();
    if(panNode){panNode.pan.value=pan;g.connect(panNode);panNode.connect(this.filter);}else g.connect(this.filter);
    src.start(this.at(start),offset);return {src,filt,g};
  }
  setMute(on,t=0){
    this.master.gain.setTargetAtTime(on?0:.73,Math.max(this.ctx.currentTime,this.at(t)),.045);
  }
  setState(t,wind,wave,under,slosh){
    const a=this.at(t);
    this.filter.frequency.setTargetAtTime(lerp(10300,390,under),a,.17);
    this.wind.g.gain.setTargetAtTime(.25+wind*.35,a,.23);
    this.wind.filt.frequency.setTargetAtTime(360+wind*450,a,.40);
    this.rain.g.gain.setTargetAtTime((.16+wind*.16)*(1-.70*under),a,.18);
    this.water.g.gain.setTargetAtTime(.086+.24*wave+.25*slosh+.12*under,a,.20);
    this.low.g.gain.setTargetAtTime(.10+wave*.11+under*.17,a,.27);
    this.room.g.gain.setTargetAtTime(.035+wind*.065+.14*under,a,.18);
  }
  noiseHit(t,kind,f,q,volume,attack,decay,pan=0,rate=1){
    const x=this.ctx,a=this.at(t),src=x.createBufferSource(),filt=x.createBiquadFilter(),g=x.createGain();
    src.buffer=this.white;src.playbackRate.value=rate;filt.type=kind;filt.frequency.value=f;filt.Q.value=q;
    src.connect(filt);filt.connect(g);
    const ps=x.createStereoPanner?.();
    if(ps){ps.pan.value=pan;g.connect(ps);ps.connect(this.filter);}else g.connect(this.filter);
    g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(volume,a+attack);
    g.gain.exponentialRampToValueAtTime(.0001,a+attack+decay);
    src.start(a,this.r()*.63);src.stop(a+attack+decay+.035);
    this.stopList.push(src);return {filt,g};
  }
  knock(t,amount=.4,pan=0){
    this.events.push({name:'wood',time:t});
    this.noiseHit(t,'bandpass',515+amount*570,4.3,.34*amount,.008,.26,pan,.77);
    this.noiseHit(t+.022,'lowpass',265,.85,.29*amount,.019,.5,-pan*.32,.62);
  }
  paddle(t,side){
    this.events.push({name:'paddle',time:t,side});
    this.noiseHit(t,'bandpass',1150,1.1,.29,.035,.44,side*.58,1.08);
    this.noiseHit(t+.045,'lowpass',470,.53,.23,.084,.57,side*.46,.90);
  }
  thunder(t,distance,pan){
    const delay=.46+distance*.103,a=t+delay;
    this.events.push({name:'thunder',time:a,flash:t,delay});
    const k=1/(1+distance*.054);
    const chip=this.noiseHit(a,'lowpass',780-14*distance,.79,1.39*k,.075,2.45,pan*.77,.81);
    chip.filt.frequency.exponentialRampToValueAtTime(163,this.at(a+1.45));
    this.noiseHit(a+.098,'bandpass',84,.74,1.75*k,.11,3.17,pan*.50,.71);
    this.noiseHit(a+.72,'lowpass',272,.84,.84*k,.45,3.04,-pan*.38,.72);
    this.noiseHit(a+1.55,'bandpass',111,.61,.79*k,.37,3.00,pan*.27,.73);
  }
  splash(t,pan){
    this.events.push({name:'splash',time:t});
    this.noiseHit(t,'lowpass',960,.52,1.03,.026,1.20,pan*.4,1.03);
    this.noiseHit(t+.045,'bandpass',2150,1.1,.77,.015,.99,pan*.58,1.14);
    this.noiseHit(t+.107,'bandpass',283,.82,.85,.10,1.41,pan*.26,.79);
    this.noiseHit(t+.34,'lowpass',415,.55,.43,.19,1.41,-pan*.16,.89);
  }
  surface(t){
    this.events.push({name:'surface',time:t});
    this.noiseHit(t,'bandpass',775,.55,.60,.095,1.11,.18,1.17);
    this.noiseHit(t+.06,'highpass',1850,.64,.38,.023,.81,-.28,.97);
  }
  dispose(){
    const t=this.ctx.currentTime;this.master.gain.setTargetAtTime(0,t,.12);
    for(const x of [this.wind,this.rain,this.water,this.low,this.room])try{x.src.stop(t+.7);}catch{}
    for(const n of this.stopList)try{n.stop(t+.7);}catch{}
  }
}
