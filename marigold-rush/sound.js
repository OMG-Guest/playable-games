/* Marigold Rush • procedural Web Audio. No tracks from reference. */
(function(root) {
  function Soundtrack() {
    let ctx, master, duck, motor, motor2, air, rumble, tone, beat=0, n=0, muted=false, lastBell=0;
    const hz=i=>220*Math.pow(2,i/12);
    function line(f=200,t=0,d=.2,a=.12,k='sine',end=0,p=0,det=0) {
      if (!ctx||!duck||muted) return;
      let s=ctx.createOscillator(),v=ctx.createGain(),tm=ctx.currentTime+t;
      s.type=k; s.frequency.value=f; s.detune.value=det;
      s.frequency.setValueAtTime(f,tm);
      if(end>0)s.frequency.exponentialRampToValueAtTime(end,tm+d*.85);
      v.gain.setValueAtTime(.00001,tm); v.gain.linearRampToValueAtTime(a,tm+.009);
      v.gain.exponentialRampToValueAtTime(.00001,tm+d);
      s.connect(v);
      if(ctx.createStereoPanner && p) {let pan=ctx.createStereoPanner();pan.pan.value=p;v.connect(pan);pan.connect(duck)}else v.connect(duck);
      s.start(tm);s.stop(tm+d+.01);
    }
    function shhh(f=1100,t=0,d=.1,a=.05) {
      if (!ctx||!duck||muted) return;
      const s=ctx.createBufferSource(),v=ctx.createGain(),tm=ctx.currentTime+t,b=ctx.createBiquadFilter();
      b.type='bandpass';b.frequency.value=f;b.Q.value=.8;s.buffer=rumble;s.loop=true;
      v.gain.setValueAtTime(.00001,tm);v.gain.linearRampToValueAtTime(a,tm+.007);v.gain.exponentialRampToValueAtTime(.00001,tm+d);
      s.connect(b);b.connect(v);v.connect(duck);s.start(tm,Math.random());s.stop(tm+d+.01);
    }
    function arm() {
      try {
        if(!ctx) {
          const AC=window.AudioContext||window.webkitAudioContext;
          if(!AC)return;
          ctx=new AC(); master=ctx.createGain();master.gain.value=muted?0:.68;
          duck=ctx.createDynamicsCompressor();duck.threshold.value=-16;duck.ratio.value=4;
          duck.connect(master);master.connect(ctx.destination);
          rumble=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
          let d=rumble.getChannelData(0),q=0;
          for(let i=0;i<d.length;i++){q=.59*q+.41*(2*Math.random()-1);d[i]=q}
          function bed(wave,f,g) {
            let o=wave==='wind'?ctx.createBufferSource():ctx.createOscillator(),v=ctx.createGain(),low=ctx.createBiquadFilter();
            low.type='lowpass';low.frequency.value=wave==='wind'?1300:310;low.Q.value=.3;
            if (wave==='wind'){o.buffer=rumble;o.loop=true}else{o.type=wave;o.frequency.value=f;}
            v.gain.value=g;o.connect(low);low.connect(v);v.connect(duck);o.start();return {o,v,low};
          }
          air=bed('wind',0,.04);motor=bed('sawtooth',40,0);motor2=bed('triangle',80,0);
        }
        if(ctx.state!=='running')ctx.resume()?.catch(()=>{});
      } catch(e){console.warn('Audio not available:',e?.message)}
    }
    const riff=[0,3,7,10,12,10,7,5,3,7,10,14,15,14,12,10,7,5,3,0,-2,0,3,5,7,10,12,7,10,7,5,3];
    function ambient(dt,act,speed,playing) {
      if(!ctx||!air)return;
      const now=ctx.currentTime;
      if(!playing||muted){
        for(let x of [motor,motor2,air])x.v.gain.setTargetAtTime(0,now,.08);return;
      }
      const rev=act===0||act===4;
      motor.v.gain.setTargetAtTime(rev?.065:0,now,.07);
      motor2.v.gain.setTargetAtTime(rev?.075:0,now,.08);
      motor.o.frequency.setTargetAtTime(31+speed*3.3+Math.sin(now*33),now,.025);
      motor2.o.frequency.setTargetAtTime(63+speed*6.75+Math.sin(now*25),now,.024);
      air.v.gain.setTargetAtTime(.05+Math.min(.19,speed*.009),now,.12);
      air.low.frequency.setTargetAtTime(390+speed*91,now,.1);
      if(now>=beat){
        let b=n%16,i=riff[(n+(act===3?8:0))%32]+(act===1?2:0);
        if(b%2===0||b===5||b===13){
          line(hz(i+12),0,.32,.104,'triangle',hz(i+11.91),-.38);
          line(hz(i+19),.008,.135,.037,'sine',hz(i+19.08),.25);
          line(hz(i+12),.16,.28,.016,'triangle',0,.46);
        }
        if(b%4===0||b===7||b===13){line(153,0,.35,.24,'sine',58);shhh(340,0,.18,.22)}
        if(b===2||b===5||b===10||b===14){line(295,0,.18,.097,'triangle',185);shhh(2400,.008,.145,.17)}
        if(b%2)shhh(6300,0,.075,.1);
        if(b%8===0){line(hz(-12),0,.62,.09,'triangle');line(hz(-5),.15,.48,.055,'sine')}
        if(act===1&&b%2===0){line(104,0,.25,.24,'sine',41);shhh(520,0,.28,.35)}
        if(act===5&&b%2===0)shhh(2100,0,.07,.22);
        if(act===0&&b%4===1){shhh(1210,0,.15,.27);shhh(1710,.09,.1,.18)}
        n++;beat=now+(act===2?.172:.135);
      }
    }
    function effect(kind,p=0){
      if(!ctx||muted)return;
      if(kind==='stamp'){[0,7,12].forEach((i,j)=>line(hz(19+i),j*.047,.38,.125,'sine',0,p))}
      if(kind==='bump'){line(200,0,.28,.33,'triangle',39);shhh(710,0,.35,.55);shhh(1200,.04,.23,.18)}
      if(kind==='horn'&&ctx.currentTime-lastBell>1.4){lastBell=ctx.currentTime;for(let f of [311,391])line(f,0,.4,.051,'square',f*.98,p)}
      if(kind==='station'){for(let f of [235,352,465])line(f,0,1.3,.084,'triangle',f*1.04,.63);shhh(1550,.4,.87,.22)}
      if(kind==='snip'){shhh(5600,0,.16,.64);shhh(3910,.088,.18,.47)}
      if(kind==='win'){[0,3,7,10,12,15,19,24].forEach((i,j)=>line(hz(i),j*.085,.56,.19,'triangle'));shhh(2400,.3,1,.26)}
      if(kind==='go'){line(330,0,.47,.12,'triangle',659);line(659,.15,.53,.095,'sine')}
      if(kind==='enter'){line(135,0,.17,.25,'square',41);shhh(360,0,.28,.52)}
    }
    return {arm,ambient,effect,mute(b){muted=b;if(master)master.gain.setTargetAtTime(b?0:.68,ctx.currentTime,.028)}};
  }
  root.Soundtrack=Soundtrack;
})(globalThis);

