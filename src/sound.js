// Web Audio percussion and voice, with embedded stereo tracks for the interface and map.
const SOUND_LEVEL=Object.freeze({full:.5,quiet:.2,off:0});
function normalizeSound(value){return typeof value==='string'&&Object.hasOwn(SOUND_LEVEL,value)?value:'full';}
// Fork-only sound bank choice: the ported 3.6 recorded cues (default) or the synthesized 3.5.1 set.
const SOUND_STYLES=Object.freeze(['3.6','3.5.1']);
function normalizeSoundStyle(value){return value==='3.5.1'?'3.5.1':'3.6';}
const SFX_NOISE=new WeakMap(),SFX_CURVE=new WeakMap();
// @fork relay-sound
// Each launch plays one cut once. Never decode the other one or retain either PCM buffer.
const relaySources=new WeakMap();
function relayScore(encoded){
  return async(ac,out,t,v,{elapsed=()=>0}={})=>{
    try{
      const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
      const buffer=await ac.decodeAudioData(bytes.buffer);
      // A skipped bus stays cancelled even when decoding finishes during the fade.
      if(ac.state!=='running'||relaySources.get(out)===null)return;
      const when=Math.max(t,ac.currentTime),offset=Math.max(when-t,elapsed());
      if(offset>=buffer.duration)return;
      const source=ac.createBufferSource();source.buffer=buffer;source.connect(out);
      relaySources.set(out,source);
      source.onended=()=>{if(relaySources.get(out)===source)relaySources.delete(out);};
      source.start(when,offset);
    }catch{/* A missing decoder must never block the opening or spin on a rejected promise. */}
  };
}
// @endfork
// One second of white noise per context, from a fixed seed so a rendered sound is the same every time.
function sfxNoise(ac){
  let buffer=SFX_NOISE.get(ac);if(buffer)return buffer;
  buffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const data=buffer.getChannelData(0);let s=0x2545F491;
  for(let i=0;i<data.length;i++){s^=s<<13;s^=s>>>17;s^=s<<5;data[i]=((s>>>0)/4294967296)*2-1;}
  SFX_NOISE.set(ac,buffer);return buffer;
}
// A stepped transfer curve: a few output levels only, the grit of a cheap DAC.
function sfxCurve(ac){
  let curve=SFX_CURVE.get(ac);if(curve)return curve;
  curve=new Float32Array(1024);for(let i=0;i<curve.length;i++){const x=i/(curve.length-1)*2-1;curve[i]=Math.round(x*5)/5;}
  SFX_CURVE.set(ac,curve);return curve;
}
function sfxEnvelope(ac,t,peak,attack,decay){
  const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+attack+decay);return g;
}
function sfxTone(ac,out,t,{type='square',f0,f1=f0,glide,dur,gain=.2,attack=.002,crush=false}){
  const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);
  if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+(glide??dur));
  const g=sfxEnvelope(ac,t,gain,attack,dur);let head=o;
  if(crush){const w=ac.createWaveShaper();w.curve=sfxCurve(ac);o.connect(w);head=w;}
  head.connect(g);g.connect(out);o.start(t);o.stop(t+attack+dur+.05);
}
function sfxHiss(ac,out,t,{dur,gain=.2,type='bandpass',f0=2000,f1=f0,q=.8,attack=.002,offset=0}){
  const s=ac.createBufferSource();s.buffer=sfxNoise(ac);s.loop=true;
  const f=ac.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);if(f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+attack+dur);
  const g=sfxEnvelope(ac,t,gain,attack,dur);s.connect(f);f.connect(g);g.connect(out);s.start(t,offset%.9);s.stop(t+attack+dur+.05);
}
// A held tone that swells, sits and fades: the hum under the solid zone colour.
function sfxDrone(ac,out,t,{f,dur,gain,cutoff}){
  const g=ac.createGain(),lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=cutoff;lp.Q.value=2;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.3);g.gain.setValueAtTime(gain,t+Math.max(.3,dur-.7));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  for(const [type,ratio] of [['sawtooth',1],['sawtooth',1.011],['square',.5]]){const o=ac.createOscillator();o.type=type;o.frequency.value=f*ratio;o.connect(lp);o.start(t);o.stop(t+dur+.05);}
  lp.connect(g);g.connect(out);
}
// A sung /di/. Keep the vowel resonances in place when the note changes.
// Only the pitch and the air in the attack differ between the four voices.
const SFX_VOICES=new WeakMap(),SFX_ROOMS=new WeakMap();
function sfxVoiceBuffer(ac,hz){
  let voices=SFX_VOICES.get(ac);
  if(!voices)SFX_VOICES.set(ac,voices=new Map());
  if(voices.has(hz))return voices.get(hz);
  const rate=24000,n=rate*.3,buffer=ac.createBuffer(1,n,rate);
  const noise=sfxNoise(ac).getChannelData(0),voice=buffer.getChannelData(0),dry=new Float32Array(n);
  let phase=0;
  for(let i=0;i<n;i++){
    const t=i/rate,air=noise[(i+hz*13)%noise.length];
    const attack=Math.min(1,Math.max(0,(t-.009)/.019));
    const bend=-.04*Math.exp(-t*82)-.012*Math.sin(31*t-2)+.003*air;
    phase+=hz/rate*(1+bend);
    const p=phase%1;
    const pulse=p<.45?Math.sin(Math.PI*p/.45):p<.61?-2.8*Math.sin(Math.PI*(p-.45)/.16):0;
    dry[i]=attack*pulse+air*(.54+2.6*Math.exp(-Math.abs(t-.01)*130));
    voice[i]=(.08+.92*attack)*(Math.sin(2*Math.PI*p)+.044*Math.sin(4*Math.PI*p));
  }
  // The tongue releases into a narrow vowel. Update the resonators once per millisecond.
  for(const [start,end,width,level] of [[2150,2670,210,.38],[3300,3070,185,.16],[4350,4170,290,.33],[7400,6400,1750,.36]]){
    const r=Math.exp(-Math.PI*width/rate),gain=level*(1-r);
    let a=0,b=0,c=0;
    for(let i=0;i<n;i++){
      if(i%24===0){
        const x=Math.min(1,i/(rate*.06));
        const f=start+(end-start)*x*x*(3-2*x);
        c=2*r*Math.cos(2*Math.PI*f/rate);
      }
      const y=c*a-r*r*b+gain*dry[i];voice[i]+=y-b;b=a;a=y;
    }
  }
  for(let i=0;i<n;i++)voice[i]*=.55*Math.min(1,i/100,(n-i)/960);
  voices.set(hz,buffer);return buffer;
}
// A short stereo tail per bus, so skipping the opening fades the reflections too.
function sfxRoom(ac,out){
  if(SFX_ROOMS.has(out))return SFX_ROOMS.get(out);
  const noise=sfxNoise(ac).getChannelData(0),n=Math.floor(ac.sampleRate*.5);
  const impulse=ac.createBuffer(2,n,ac.sampleRate),room=ac.createConvolver();
  for(let ch=0;ch<2;ch++){
    const data=impulse.getChannelData(ch);
    const scale=1.52/Math.sqrt(n);
    for(let i=0;i<n;i++)data[i]=noise[ch*n+i]*Math.min(1,i/(n*.06))*Math.exp(-5*i/n)*scale;
  }
  room.normalize=false;room.buffer=impulse;room.connect(out);SFX_ROOMS.set(out,room);return room;
}
function sfxDi(ac,out,t,hz,dur,gain){
  const source=ac.createBufferSource(),g=ac.createGain();
  source.buffer=sfxVoiceBuffer(ac,hz);
  g.gain.setValueAtTime(gain,t);g.gain.linearRampToValueAtTime(gain*.76,t+dur*.72);g.gain.linearRampToValueAtTime(0,t+dur);
  source.connect(g);g.connect(out);g.connect(sfxRoom(ac,out));source.start(t);source.stop(t+dur);
}
// F sits under both dyads. The timing also drives the three accents on the opening mark.
function sfxReply(ac,o,t){
  const [a,b,c]=ZONE_BEATS.map(offset=>t+offset);
  sfxDi(ac,o,a,466,.285,.36);sfxDi(ac,o,a+.004,349,.285,.19);
  sfxDi(ac,o,b,440,.28,.3);sfxDi(ac,o,b+.004,349,.28,.13);
  sfxDi(ac,o,c,294,.225,.26);
}
// Three inharmonic modes struck together give the menu its metallic snap.
function sfxCatch(ac,o,t,v,gain){
  for(const [f,k] of [[1240,1],[3090,.64],[4750,.4]])sfxTone(ac,o,t,{type:'sine',f0:f*(1+.07*v),dur:.074,gain:gain*k});
  sfxHiss(ac,o,t,{f0:5300,f1:2400,dur:.052,gain:gain*3,offset:v});
}
// One stereo buffer per context. Each cut is followed by 50 ms of silence in interface.ogg.
const SFX_INTERFACE=new WeakMap();
function sfxInterface(ac){
  let clips=SFX_INTERFACE.get(ac);
  if(!clips){
    const data=Uint8Array.from(atob('__INTERFACE_OGG__'),ch=>ch.charCodeAt(0));
    clips={buffer:null};
    clips.ready=ac.decodeAudioData(data.buffer).then(buffer=>{clips.buffer=buffer;}).catch(()=>{});
    SFX_INTERFACE.set(ac,clips);
  }
  return clips;
}
function sfxClip(offset,duration,variants=1){
  return async(ac,o,t,v)=>{
    const clips=sfxInterface(ac);
    // Schedule before the synchronous layout work that follows a click or a contract swap.
    if(!clips.buffer)await clips.ready;
    if(!clips.buffer||ac.state==='closed')return;
    const cut=Math.min(variants-1,Math.max(0,Math.floor(v*variants)));
    const source=ac.createBufferSource();source.buffer=clips.buffer;source.connect(o);
    source.start(Math.max(t,ac.currentTime),offset+cut*(duration+.05),duration);
  };
}
const SFX={
  // A burst of static snaps into focus before the first vowel.
  logo(ac,o,t,v){
    sfxHiss(ac,o,t,{type:'lowpass',f0:260,f1:3400,attack:.13,dur:.78,gain:.38,offset:v});
    for(let i=0;i<7;i++)sfxHiss(ac,o,t+i*.041,{f0:5300-i*530,f1:1200,q:2.8,attack:.006,dur:.21,gain:.33,offset:v+i*.08});
    for(const f of [1312,1778])sfxTone(ac,o,t+.07,{type:'sine',f0:f,dur:1.22,gain:.023,attack:.08});
  },
  signature:sfxReply,
  async entry(ac,o,t,v,{offset=0,entryCache={}}={}){
    // Skipping re-scores this same intro at a new offset, often before decode has finished.
    // Share the pending decode, not the source, bus, clock or gain used by each playback.
    let buffer;
    try{
      if(!entryCache.ready){
        const data=Uint8Array.from(atob('__ZONE_ENTRY_OGG__'),ch=>ch.charCodeAt(0));
        entryCache.ready=ac.decodeAudioData(data.buffer).catch(()=>{delete entryCache.ready;});
      }
      buffer=await entryCache.ready;
    }catch{return;}
    if(!buffer||relaySources.get(o)===null)return;
    const when=Math.max(ac.currentTime,t),start=offset+when-t;
    if(ac.state==='closed'||start>=buffer.duration)return;
    const source=ac.createBufferSource(),fade=ac.createGain();
    fade.gain.setValueAtTime(0,when);fade.gain.linearRampToValueAtTime(.5,when+.025);
    source.buffer=buffer;source.connect(fade);fade.connect(o);source.start(when,start);
    sfxInterface(ac);
  },
  // @fork relay-sound
  'relay-b5':relayScore('__RELAY_B5_OGG__'),
  'relay-b3':relayScore('__RELAY_B3_OGG__'),
  // @endfork
  tick:sfxClip(0,.1),blip:sfxClip(.15,.15,3),
  open:sfxClip(.75,.4),back:sfxClip(1.2,.25),switch:sfxClip(1.5,.8),
  lock:sfxClip(2.35,.55),send:sfxClip(2.95,.45),alert:sfxClip(3.45,.65),
  pick:sfxClip(4.15,.3),link:sfxClip(4.5,1.55),seal:sfxClip(6.1,.65),release:sfxClip(6.8,.75),
  done:sfxReply,
  thud(ac,o,t,v){
    sfxTone(ac,o,t,{type:'sine',f0:146,f1:38,glide:.09,dur:.52,gain:.61,attack:.003});
    sfxTone(ac,o,t,{type:'triangle',f0:259,f1:65,glide:.074,dur:.34,gain:.16,crush:true});
    sfxHiss(ac,o,t,{dur:.29,gain:.48,type:'lowpass',f0:2600,f1:240,offset:v});
  },
  boom(ac,o,t,v){
    sfxTone(ac,o,t,{type:'sine',f0:74,f1:32,glide:.68,dur:1.65,gain:.55,attack:.02});
    sfxHiss(ac,o,t,{dur:1.4,gain:.44,type:'lowpass',f0:1400,f1:120,attack:.045});
    sfxHiss(ac,o,t+.04,{dur:.62,gain:.24,f0:5400,f1:910,q:3,attack:.09,offset:v});
    sfxTone(ac,o,t+.015,{type:'triangle',f0:146,f1:58,dur:1.2,gain:.14,attack:.012});
  },
  scan(ac,o,t,v){
    for(let i=0;i<11;i++)sfxHiss(ac,o,t+i*.028+i*i*.002,{f0:900+((i*7)%11)*420,f1:400,q:4,dur:.18,gain:.31,offset:v+i*.043});
    sfxHiss(ac,o,t,{type:'lowpass',f0:1650,f1:170,attack:.08,dur:1.4,gain:.24,offset:v});
  },
  ping(ac,o,t,v){
    sfxCatch(ac,o,t,v,.086);
    sfxHiss(ac,o,t+.034,{f0:3600,f1:740,q:2.8,dur:.27,gain:.31,offset:v});
    sfxTone(ac,o,t+.045,{type:'sine',f0:198,f1:54,glide:.085,dur:.46,gain:.34});
  },
  hum(ac,o,t,v,{dur=2.6}={}){
    sfxDrone(ac,o,t,{f:49,dur,gain:.047,cutoff:195});
    sfxHiss(ac,o,t,{type:'lowpass',f0:470,f1:1800,dur:.66,attack:Math.max(.01,dur-.55),gain:.15,offset:v});
  },
  crumble(ac,o,t,v){
    for(let i=0;i<8;i++)sfxHiss(ac,o,t+i*.034,{f0:4800-i*490,f1:290,q:1.6,dur:.15,gain:.36,offset:v+i*.058});
    sfxTone(ac,o,t,{type:'triangle',f0:190,f1:38,dur:.51,gain:.25,crush:true});
  },
  sweep(ac,o,t,v){
    sfxHiss(ac,o,t,{dur:.54,attack:.47,gain:.38,f0:460,f1:6300,q:.84,offset:v});
    sfxHiss(ac,o,t,{dur:.48,attack:.45,gain:.33,f0:130,f1:1570,q:4,offset:.38});
    sfxTone(ac,o,t,{type:'triangle',f0:46,f1:112,glide:.52,dur:.24,attack:.45,gain:.09});
  },
  // @fork release-return-sound
  // Original return signal. Keep it distinct from both the sung completion and the approval alarm.
  return(ac,o,t,v,{part='restore'}={}){
    if(part==='restore'){
      sfxHiss(ac,o,t,{f0:5100,f1:280,attack:.032,dur:.72,gain:.2,offset:v});
      sfxTone(ac,o,t,{type:'triangle',f0:184,f1:46,glide:.24,dur:.76,gain:.17,attack:.012});
      for(let i=0;i<4;i++)sfxCatch(ac,o,t+.2+i*.05,.1*i,.016);
    }else if(part==='home'){
      for(const [i,f] of [294,440,587,880].entries())sfxTone(ac,o,t+i*.06,{type:'sine',f0:f,dur:.48,gain:.085,attack:.009});
    }else if(part==='bytes'){
      // The four blue lanes don't all start on the same frame.
      for(const [i,ms] of [0,20,80,120].entries())sfxTone(ac,o,t+ms/1000,{type:'triangle',crush:true,f0:[880,587,440,294][i],dur:.14,gain:.09});
    }else if(part==='terminal'){
      sfxDrone(ac,o,t,{f:73.42,dur:1.08,gain:.026,cutoff:325});
      for(let i=0;i<4;i++)sfxHiss(ac,o,t+.16+i*.04,{f0:3400-i*400,dur:.06,q:2,gain:.14,offset:i*.15});
    }else if(part==='lock'){
      sfxHiss(ac,o,t,{f0:600,f1:4500,attack:.11,dur:.17,gain:.17,offset:v});
      sfxTone(ac,o,t,{type:'sine',f0:880,f1:220,glide:.115,dur:.23,gain:.13});
    }else if(part==='ready'){
      sfxCatch(ac,o,t,0,.043);
      sfxTone(ac,o,t,{type:'sine',f0:196,f1:73.42,glide:.073,dur:.45,gain:.28,attack:.006});
      sfxTone(ac,o,t+.018,{type:'triangle',f0:294,dur:.35,gain:.08});
    }else if(part==='lift'){
      sfxHiss(ac,o,t,{f0:2500,f1:200,dur:.23,attack:.01,gain:.13,offset:v});
      sfxReturnSlide(ac,o,t+.024,v);
    }else if(part==='settle')sfxTone(ac,o,t,{type:'sine',f0:147,dur:.26,gain:.12,attack:.007});
  },
  // @endfork
};
const SFX_NAMES=Object.freeze(Object.keys(SFX));

// @fork sound-style-cues
// Upstream 3.5.0 and 3.5.1 use the same 15 synth cues, including their own ZONE score.
const SFX_351={
  // A key press on a terminal.
  tick(ac,o,t,v){sfxHiss(ac,o,t,{dur:.014,gain:.5,type:'highpass',f0:3400,offset:v});sfxTone(ac,o,t,{f0:2100+v*900,dur:.016,gain:.14});},
  // One block of the snake lighting up: a stepped pitch per block, so the wipe reads as a run of data.
  blip(ac,o,t,v){const f=880+Math.round(v*7)*110;sfxTone(ac,o,t,{f0:f,f1:f*1.5,glide:.02,dur:.06,gain:.24,crush:true});sfxTone(ac,o,t,{type:'sine',f0:f*2,dur:.04,gain:.1});sfxHiss(ac,o,t,{dur:.012,gain:.3,type:'highpass',f0:5000,offset:v});},
  // A hard cut closer in: sub drop and a crushed knock.
  thud(ac,o,t,v){sfxTone(ac,o,t,{type:'sine',f0:110,f1:34,glide:.22,dur:.34,gain:.85,attack:.003});sfxTone(ac,o,t,{f0:220,f1:70,glide:.05,dur:.06,gain:.1,crush:true});sfxHiss(ac,o,t,{dur:.05,gain:.26,type:'lowpass',f0:1800,f1:300,offset:v});},
  // The card arriving out of black.
  boom(ac,o,t){sfxTone(ac,o,t,{type:'sine',f0:62,f1:31,glide:1.4,dur:1.6,gain:.7,attack:.01});sfxTone(ac,o,t,{type:'triangle',f0:124,f1:62,glide:1,dur:.9,gain:.14,attack:.01});sfxHiss(ac,o,t,{dur:1.3,gain:.1,type:'lowpass',f0:900,f1:120,attack:.05});sfxTone(ac,o,t+.02,{type:'sine',f0:1760,dur:.5,gain:.025,attack:.01});},
  // The map reading in: a burble of random terminal tones.
  scan(ac,o,t,v){let s=v||.37;for(let i=0;i<14;i++){s=(s*9301+.49297)%1;sfxTone(ac,o,t+i*.034+(i%3)*.004,{f0:520+Math.round(s*12)*130,dur:.022,gain:.1,crush:true});}},
  // A mark found on the map.
  ping(ac,o,t){sfxTone(ac,o,t,{type:'sine',f0:1480,dur:.24,gain:.26});sfxTone(ac,o,t+.09,{type:'sine',f0:1975,dur:.2,gain:.14});},
  hum(ac,o,t,v,{dur=2.6}={}){sfxDrone(ac,o,t,{f:55,dur,gain:.06,cutoff:280});},
  // The image breaking from the bottom up.
  crumble(ac,o,t,v){sfxHiss(ac,o,t,{dur:.34,gain:.5,type:'bandpass',f0:3200,f1:260,q:.9,offset:v});for(let i=0;i<9;i++)sfxTone(ac,o,t+i*.024,{f0:1400-i*120,dur:.018,gain:.1,crush:true});sfxTone(ac,o,t,{type:'sine',f0:70,f1:40,dur:.3,gain:.32});},
  // The orange wipe rising across the screen.
  sweep(ac,o,t,v){
    const s=ac.createOscillator(),lp=ac.createBiquadFilter(),g=sfxEnvelope(ac,t,.22,.03,.55);
    s.type='sawtooth';s.frequency.setValueAtTime(110,t);s.frequency.exponentialRampToValueAtTime(880,t+.5);
    lp.type='lowpass';lp.Q.value=6;lp.frequency.setValueAtTime(300,t);lp.frequency.exponentialRampToValueAtTime(6000,t+.5);
    s.connect(lp);lp.connect(g);g.connect(o);s.start(t);s.stop(t+.65);
    sfxHiss(ac,o,t,{dur:.5,gain:.08,type:'highpass',f0:800,f1:8000,attack:.3,offset:v});
  },
  // Into the zone: the last block lands.
  lock(ac,o,t){sfxTone(ac,o,t,{f0:880,dur:.035,gain:.2,crush:true});sfxTone(ac,o,t+.045,{f0:1320,dur:.06,gain:.18,crush:true});sfxTone(ac,o,t,{type:'sine',f0:90,f1:45,dur:.18,gain:.36});},
  // A message goes out.
  send(ac,o,t,v){sfxTone(ac,o,t,{f0:520,dur:.04,gain:.2,crush:true});sfxTone(ac,o,t+.045,{f0:780,dur:.06,gain:.2,crush:true});sfxTone(ac,o,t,{type:'sine',f0:140,f1:60,dur:.12,gain:.3});sfxHiss(ac,o,t,{dur:.016,gain:.3,type:'highpass',f0:4000,offset:v});},
  // The agent finished its run.
  done(ac,o,t){[660,990,1320].forEach((f,i)=>sfxTone(ac,o,t+i*.065,{type:'triangle',f0:f,dur:.18,gain:.24}));sfxTone(ac,o,t+.13,{type:'sine',f0:2640,dur:.3,gain:.05});},
  // The agent is waiting on you.
  alert(ac,o,t){for(const k of [0,.16]){sfxTone(ac,o,t+k,{f0:440,dur:.1,gain:.18,crush:true});sfxTone(ac,o,t+k,{f0:446,dur:.1,gain:.1});}},
  // Another workspace: the LED digits rolling over.
  switch(ac,o,t,v){for(let i=0;i<6;i++)SFX_351.tick(ac,o,t+.17*(1-Math.pow(1-i/6,1.7)),(v+i*.13)%1);sfxTone(ac,o,t+.17,{type:'sine',f0:96,f1:48,dur:.15,gain:.28});},
  // A contract signed.
  link(ac,o,t,v){SFX_351.boom(ac,o,t,v);SFX_351.sweep(ac,o,t+.12,v);SFX_351.lock(ac,o,t+.64,v);},
  // Fork synth counterparts for five interactions added in 3.6. Opening and backing out mirror each other.
  open(ac,o,t,v){sfxTone(ac,o,t,{type:'triangle',f0:330,f1:660,glide:.026,dur:.12,gain:.2});sfxHiss(ac,o,t,{type:'highpass',f0:2400,f1:5600,dur:.04,gain:.15,offset:v});},
  back(ac,o,t,v){sfxTone(ac,o,t,{type:'triangle',f0:660,f1:330,glide:.03,dur:.12,gain:.18});sfxHiss(ac,o,t,{type:'bandpass',f0:2800,f1:420,dur:.07,gain:.12,offset:v});},
  // One solid key press, not a second confirmation note. Only the contact noise varies between cards.
  pick(ac,o,t,v){
    sfxTone(ac,o,t,{type:'triangle',f0:320,f1:155,glide:.018,attack:.0015,dur:.075,gain:.19});
    sfxTone(ac,o,t,{f0:940,f1:620,glide:.009,attack:.001,dur:.024,gain:.082,crush:true});
    sfxHiss(ac,o,t,{f0:3400,f1:1700,attack:.0007,dur:.014,gain:.16,offset:v});
  },
  // Sealing the choice: a low latch and one crushed contact.
  seal(ac,o,t){sfxTone(ac,o,t,{type:'sine',f0:180,f1:48,glide:.2,dur:.24,gain:.38});sfxTone(ac,o,t,{f0:1320,f1:330,glide:.06,dur:.07,gain:.1,crush:true});},
  // With motion off, a short release replaces the entire return film.
  release(ac,o,t,v){sfxHiss(ac,o,t,{type:'bandpass',f0:2700,f1:300,dur:.3,attack:.008,gain:.24,offset:v});sfxTone(ac,o,t,{type:'triangle',f0:260,f1:90,glide:.22,dur:.32,gain:.22});},
  // Only these fork film scores are shared across banks. ZONE's logo, signature and entry are 3.6-only.
  'relay-b5':SFX['relay-b5'],'relay-b3':SFX['relay-b3'],return:SFX.return
};
// @endfork

// @fork release-return-sound
// One carriage for all four shutters. Let the air lead, then roll up to speed and brake softly.
function sfxReturnSlide(ac,out,t,v){
  const rollers=ac.createBufferSource(),rail=ac.createBiquadFilter(),travel=ac.createGain();
  rollers.buffer=sfxNoise(ac);rail.type='bandpass';rail.Q.value=1.8;
  rollers.connect(rail);rail.connect(travel);
  const motor=ac.createOscillator(),trim=ac.createGain();
  motor.type='triangle';trim.gain.value=.09;
  motor.connect(trim);trim.connect(travel);travel.connect(out);
  travel.gain.setValueAtTime(0,t);
  rail.frequency.setValueAtTime(230,t);motor.frequency.setValueAtTime(92,t);
  for(const [elapsed,speed] of [[.046,.35],[.12,1],[.154,.84],[.212,0]]){
    rail.frequency.linearRampToValueAtTime(230+310*speed,t+elapsed);
    motor.frequency.linearRampToValueAtTime(92+64*speed,t+elapsed);
    travel.gain.linearRampToValueAtTime(.031*speed,t+elapsed);
  }
  rollers.start(t,(v+.37)%.75);motor.start(t);
  rollers.stop(t+.212);motor.stop(t+.212);
}

// The film clock is clamped on slow frames. Start each phrase from that clock, not a wall timer.
function returnScore(bank,timeline,calm){
  if(!bank)return;
  const cues=calm?[[0,'home'],[timeline.swap,'settle']]:[
    [0,'restore'],[735,'home'],[timeline.read,'bytes'],[timeline.join,'terminal'],
    [timeline.lock,'lock'],[timeline.swap,'ready'],[timeline.lift,'lift']
  ];
  let bus,index=0;
  return {
    tick(t){
      if(index>=cues.length||t<cues[index][0])return;
      // Never stack missed cues or replay them after an unmute.
      while(index+1<cues.length&&cues[index+1][0]<=t)index++;
      const part=cues[index++][1];
      bus??=bank.bus();
      if(bus)bank.play('return',{bus,options:{part},throttle:0});
    },
    stop(){
      try{bus?.fade(.055);}catch{/* The bank may already be closed on plugin unload. */}
      bus=null;index=cues.length;
    }
  };
}
// @endfork

// What the opening sounds like, against its own clock: [time, sound, variation, options].
function zoneSoundCues(base=0,speed=1,style='3.6',S=null,W=null,H=null){
  // 3.5.1 mode keeps the old opening score over the current ZONE clock.
  if(style==='3.5.1'){
    if(!S||typeof zoneBreak!=='function')return [];
    W??=globalThis.innerWidth??0;H??=globalThis.innerHeight??0;
    const {path}=zoneBreak(S,W,H),end=Math.max(...path.map(c=>c.reveal));
    return [[ZONE.title,'boom',0],[ZONE.map,'scan',(S.seed%997)/997],[ZONE.marks,'ping',0],
      ...ZONE_JUMPS.map(([at],i)=>[ZONE.jump+at,'thud',i/3]),
      [ZONE.solid,'hum',0,{dur:ZONE.breakAt-ZONE.solid+.15}],
      ...path.map((c,k)=>[c.on,'blip',k/path.length]),
      [ZONE.dissolve,'crumble',.5],[ZONE.orange,'sweep',.2],[end+.04,'lock',0]]
      .sort((a,b)=>a[0]-b[0]).filter(cue=>cue[0]>=base-.001);
  }
  // Short openings use the tail at its original pitch, ending on the same frame.
  if(base>=ZONE.title)return [[base,'entry',0,{offset:ZONE.end-ZONE.title-(ZONE.end-base)/speed}]];
  return [[ZONE.logo,'logo',.3],[ZONE.signature,'signature',0],[ZONE.title,'entry',0]];
}
// Which sounds a change in the agents' state calls for: a run starting, a run ending, a question waiting.
// `ignore(id, status)` lets the caller leave child sessions (subagents, side runs) out of the
// score: the host emits running state for every Agent, but only a top-level Session finishing is
// the user's turn ending.
// @fork agent-sound-events
function statusSoundEvents(previous,next,ignore,allowChildDone=false,isAgentDone=()=>false){
  const out=new Set(),asks=s=>s?.pendingInteraction!==undefined&&s?.pendingInteraction!==null;
  for(const [id,status] of next?.entries?.()??[]){
    const before=previous?.get?.(id),run=status?.running===true,was=before?.running===true;
    const child=ignore?.(id,status);
    // Child runs stay silent for start/questions; the opt-in only exposes their completion cue.
    if(child&&!(allowChildDone&&isAgentDone(id,status)&&status?.running===false&&was&&!asks(status)))continue;
    if(asks(status)&&!asks(before))out.add('alert');
    else if(run&&!was)out.add('send');
    else if(status?.running===false&&was&&!asks(status))out.add('done');
  }
  return [...out];
}
// One audio context for the skin, opened on the first sound. Every sound goes through one level and a limiter.
function createSoundBank({getLevel=()=> 'full',getStyle=()=> '3.6',Context=globalThis.AudioContext??globalThis.webkitAudioContext}={}){
  let ac=null,master=null,disposed=false;const last=new Map();
  const level=()=>SOUND_LEVEL[normalizeSound(getLevel())];
  const open=()=>{
    if(ac||disposed||typeof Context!=='function')return ac;
    try{ac=new Context({latencyHint:'interactive'});}catch{return null;}
    const limit=ac.createDynamicsCompressor();limit.threshold.value=-12;limit.knee.value=8;limit.ratio.value=6;limit.attack.value=.002;limit.release.value=.15;
    master=ac.createGain();master.gain.value=level();master.connect(limit);limit.connect(ac.destination);return ac;
  };
  const wake=()=>{if(ac?.state==='suspended')ac.resume?.()?.catch?.(()=>{});};
  // Electron lets a page start sound on its own; a browser waits for the first press, and so does this.
  globalThis.addEventListener?.('pointerdown',wake,true);globalThis.addEventListener?.('keydown',wake,true);
  return {
    get context(){return ac;},
    // @fork release-return-sound — apply a remote mute even during a sustained phrase.
    syncLevel(){if(ac&&master)master.gain.setTargetAtTime(level(),ac.currentTime,.02);},
    // @endfork
    // A sub-mix for one sequence, so a skipped opening can fade what it already started.
    bus(){
      if(!level()||!open())return null;const node=ac.createGain();node.connect(master);
      // @fork relay-sound — a bus may be disposed after the bank, or before decode resolves.
      return {node,fade(sec=.08){
        const source=relaySources.get(node);if(source===null)return;
        relaySources.set(node,null);
        if(!ac||ac.state==='closed'){node.disconnect();return;}
        node.gain.setTargetAtTime(0,ac.currentTime,sec/3);
        source?.stop(ac.currentTime+sec);
        setTimeout(()=>node.disconnect(),sec*1000+200);
      }};
      // @endfork
    },
    play(name,{at=0,variation=Math.random(),bus=null,options,throttle=name==='done'?1.2:.06}={}){
      // @fork sound-style-cues — never fall through to a 3.6 clip for an unknown classic cue.
      const table=getStyle?.()==='3.5.1'?SFX_351:SFX;
      // @endfork
      const gain=level();if(!gain||!Object.hasOwn(table,name)||!open())return false;wake();
      const now=ac.currentTime;if(throttle&&now-(last.get(name)??-Infinity)<throttle)return false;last.set(name,now);
      master.gain.setTargetAtTime(gain,now,.02);
      table[name](ac,bus?.node??master,now+.005+Math.max(0,at),variation,options);return true;
    },
    dispose(){disposed=true;globalThis.removeEventListener?.('pointerdown',wake,true);globalThis.removeEventListener?.('keydown',wake,true);ac?.close?.()?.catch?.(()=>{});ac=null;}
  };
}
// An idle goal can also be completed without a change in running status. Only reaching the
// complete phase counts: clearing an unfinished goal or a child session's goal is not a finish.
// @fork agent-sound-goal
function installGoalSounds(bank,list,getAgentSound=()=> 'off',isAgentDone=summary=>summary?.origin==='subagent'){
  if(!bank||!list?.subscribe)return ()=>{};
  let previous=list.getSnapshot().projectionsBySession;
  return list.subscribe(()=>{
    const {projectionsBySession:next,byId}=list.getSnapshot();
    for(const id of Object.keys(next??{})){
      const summary=byId?.[id];
      if(summary?.running)continue; // The run itself will announce its stop.
      const child=summary?.origin==='subagent'||summary?.origin==='side'||summary?.parentSessionId;
      if(child&&!(getAgentSound()==='on'&&isAgentDone(summary)))continue;
      const before=previous?.[id]?.values?.goal?.goal,after=next[id]?.values?.goal;
      if(!before||before.phase==='complete')continue;
      if(after?.goal?.id===before.id&&after.goal.phase==='complete'){
        bank.play('done');break;
      }
    }
    previous=next;
  });
}
// @endfork
// Normal completion and manual stop both take running from true to false.
function installStatusSounds({bank,statusSource,isChild,isAgentDone=()=>false,getAgentSound=()=> 'off'}){
  if(!bank||!statusSource?.subscribe)return ()=>{};
  const copy=snapshot=>new Map([...(snapshot?.entries?.()??[])].map(([id,s])=>[id,{running:s?.running,pendingInteraction:s?.pendingInteraction}]));
  let previous=copy(statusSource.getSnapshot());
  return statusSource.subscribe(()=>{const next=copy(statusSource.getSnapshot());for(const name of statusSoundEvents(previous,next,isChild,getAgentSound()==='on',isAgentDone))bank.play(name);previous=next;});
}
// @endfork
