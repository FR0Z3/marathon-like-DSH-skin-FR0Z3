// @fork return-film — 03H, painted over the live workspace, never a screenshot.
// All times in ms. The opaque READY hold covers the actual preference change.
const RETURN_LINK=Object.freeze({home:1240,read:1420,split:1760,join:2000,type:2160,blink:2300,lock:3100,seal:3240,swap:3260,lift:3480,end:3740});
const RETURN_QUIET=Object.freeze({swap:1500,end:1800});
const RETURN_BYTES=['48','4F','4D','45'];
const RETURN_INK='#080E0F',RETURN_LIME='#C5FA31',RETURN_PAPER='#EEF1DF',RETURN_GREEN='#3DFF7F';
function returnScan(k,power=2.2){return k**power/(k**power+(1-k)**1.5);}
function returnClip(c,x,y,w,h){c.beginPath();c.rect(x,y,w,h);c.clip();}
function returnBits(c,x,y,byte,color){
  c.fillStyle=color;
  for(let i=0;i<8;i++){const h=byte&(128>>i)?11:3;c.fillRect(x+i*6,y-h,4,h);}
}
function returnWelcome(c,S,t,top,height,left){
  const ink=RETURN_INK,lime=RETURN_LIME,span=(796-2*left)*returnScan(linkK(t,120,500)),open=linkOut(linkK(t,560,710));
  c.fillStyle=ink;c.fillRect(left,top,t<540?span:800-2*left,height);
  c.fillStyle='#263B35';
  for(let y=0;y<360;y+=16)for(let x=0;x<Math.min(800,left+span);x+=16)c.fillRect(x,y,1,1);
  if(t<540){c.fillStyle='#78E4FF';c.fillRect(left+span,top,4,height);}
  const k=linkBack(linkK(t,60,480)),width=Math.min(800,800*k),h=52*linkOut(linkK(t,55,220));
  if(width<=0)return;
  const x=(800-width)/2+540*open;
  c.fillStyle=t<290?'#78E4FF':lime;c.fillRect(x,180-h/2,width-652*open,h);
  if(t<560){
    const code='LNK_RESTORE',n=Math.floor(t/37);
    for(let i=0;i<code.length;i++){
      const px=400+(i-5)*33;if(Math.abs(px-400)+16>width/2)continue;
      const locked=t>200+i*17;
      linkWord(c,S,locked?code[i]:String.fromCharCode(65+(i+n)%26),px,181,locked?40:27,ink,{face:locked?S.mono:'"Acid Cipher"'});
    }
    if(width>520){
      returnBits(c,99,185,n*39,ink);returnBits(c,655,185,n*73,ink);
      for(const px of [191,609]){c.fillStyle=ink;c.fillRect(px,154,2,52);c.fillStyle=lime;c.fillRect(px,110,2,44);c.fillRect(px,206,2,44);}
    }
    return;
  }
  c.fillStyle=lime;for(const sign of [-1,1])c.fillRect(0,180+sign*(28+19*open),800,1);
  if(open<1)return;
  linkTag(c,S,'RETURN / 00',400,109,lime,{align:'center',size:11});
  for(const [text,left,width,color,start] of [['WELCOME HOME,',108,417,RETURN_PAPER,710],['USER',550,128,ink,810]]){
    const done=linkK(t,start,start+140),n=Math.floor(t/32);
    const row=Array.from(text,(ch,i)=>i<Math.ceil(done*text.length)||ch===' '?ch:String.fromCharCode(65+(i+n)%26)).join('');
    linkWord(c,S,row,left,181,41,color,{align:'left',max:width});
  }
  for(let i=0;i<4;i++){c.fillStyle=t>=735+60*i?lime:'#30413B';c.fillRect(374+14*i,251,10,3);}
}
function returnHome(c,S){
  const ink=RETURN_INK,lime=RETURN_LIME;
  c.fillStyle=RETURN_PAPER;c.fillRect(0,50,800,234);
  for(let i=0;i<4;i++){
    const x=i*200;
    linkCross(c,x+20,24,5,lime);linkWord(c,S,['LOCAL','USER','FIELD','READY'][i],x+37,24,13,lime,{align:'left'});
    linkTag(c,S,`0${i+1}`,x+180,24,lime,{size:13,align:'right'});
    if(i){c.fillStyle='#A6B1A5';c.fillRect(x,50,1,234);}
    linkBox(c,x+15,66,170,202,10,ink,1.6);
    linkWord(c,S,'HOME'[i],x+100,162,154,ink,{max:161});
    linkTag(c,S,RETURN_BYTES[i]+' / SET',x+100,254,ink,{size:12,align:'center'});
  }
  c.fillStyle=lime;c.fillRect(0,284,800,24);c.fillStyle=ink;
  for(let x=0;x<800;x+=10)c.fillRect(x,284,1,x%50?7:16);
  returnBits(c,18,340,214,lime);linkTag(c,S,'00 / CUSTOM',85,334,lime,{size:13});
  linkTag(c,S,'STAND BY  +',780,334,lime,{size:13,align:'right'});
}
function returnByte(c,S,i,top,height){
  const x=200*i,hex=RETURN_BYTES[i],byte=parseInt(hex,16),lime=RETURN_LIME;
  c.fillStyle='#2536ED';c.fillRect(x,top,200,height);c.fillStyle='#737CFF';c.fillRect(x,top,1,height);
  c.fillStyle=lime;c.fillRect(x+14,16,45,20);linkWord(c,S,'0'+(i+1),x+36,26,14,RETURN_INK);
  linkTag(c,S,'BYTE',x+182,26,RETURN_PAPER,{size:13,align:'right'});
  returnBits(c,x+77,94,byte,lime);
  linkWord(c,S,hex,x+100,161,108,RETURN_PAPER,{face:S.mono,max:180});
  linkTag(c,S,byte.toString(2).padStart(8,'0'),x+100,253,RETURN_PAPER,{size:15,align:'center'});
  for(let j=0;j<18;j++)c.fillRect(x+12+j*10,286,6,j%3?3:10);
  linkTag(c,S,'HOME'[i]+' / HEX',x+100,333,lime,{size:12,align:'center'});
}
// Independent clocks: typing may finish and the cursor may blink, but the trace never freezes.
function returnScope(c,seconds,width,damping){
  const tau=Math.PI*2,t=seconds,phase=1.16*t+.10*Math.sin(t*6.2);
  const amplitude=.77+.14*Math.cos(7.5*t)+.11*Math.sin(11.1*t)+.29*Math.exp(-(((t-.15)/.071)**2));
  const cycles=1.48+.15*Math.sin(4*t);
  for(let j=-15;j<=15;j++){
    c.beginPath();const q=j/15;
    for(let i=0;i<=116;i++){
      const x=i/116,a=Math.sin(Math.PI*x)**1.5*(.72+.27*Math.cos(tau*(2*x-.12)-1.4*t));
      const y=160+width*damping*(89*amplitude*a*Math.sin(tau*(x*cycles+.29*q-phase)+.8)+q*7);
      c.lineTo(763-(1-x)*273*width,y);
    }
    c.strokeStyle=j===0?'#CDFBE8':j%5?'#20965B':RETURN_GREEN;c.lineWidth=j===0?1:.65;c.stroke();
  }
}
function returnTerminal(c,S,t){
  const green=RETURN_GREEN,pale='#CDFBE8',dark='#040B08',lock=linkBack(linkK(t,RETURN_LINK.join,2190));
  c.fillStyle='#143326';for(let y=60;y<280;y+=20)for(let x=20;x<800;x+=20)c.fillRect(x,y,1,1);
  c.fillStyle=green;c.fillRect(0,0,800,40);c.fillRect(0,284,800,1);
  linkWord(c,S,'DSH   /   LOCAL',32,20,14,dark,{align:'left'});
  linkTag(c,S,'I/O 04/04   //   ONLINE',780,20,dark,{align:'right',size:13});
  if(t>=2080){
    const damping=1-returnEase(linkK(t,RETURN_LINK.lock-60,RETURN_LINK.lock+60));
    if(damping>0)returnScope(c,(t-2080)/1000,linkOut(linkK(t,2080,2240)),damping);
    linkTag(c,S,'48 4F 4D 45   /   HOME',32,202,pale,{size:14});
    RETURN_BYTES.forEach((hex,i)=>returnBits(c,33+58*i,238,parseInt(hex,16),green));
    linkCross(c,492,71,4,'#328154');linkCross(c,761,246,4,'#328154');
  }
  c.font=`900 ${102-34*lock}px ${S.display}`;c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=green;
  const word='TERMINAL',scale=Math.min(1,438/c.measureText(word).width);
  for(let i=0;i<4;i++){
    const pair=word.slice(i*2,i*2+2),start=200*i+100-c.measureText(pair).width/2;
    c.save();c.translate(linkMix(start,30+c.measureText(word.slice(0,i*2)).width*scale,lock),198-40*lock);
    c.scale(linkMix(1,scale,lock),1);c.fillText(pair,0,0);c.restore();
    if(!lock){
      returnBits(c,200*i+77,94,parseInt(RETURN_BYTES[i],16),green);
      linkTag(c,S,RETURN_BYTES[i]+' / '+pair,200*i+100,253,pale,{align:'center',size:14});
    }
  }
  if(t<RETURN_LINK.type)linkTag(c,S,'USER / LOCAL',32,320,pale,{size:15});
  else{
    const prompt='USER@HOME:~>'.slice(0,1+Math.floor(linkK(t,RETURN_LINK.type,2290)*11));
    c.font=`400 24px ${S.mono}`;c.fillText(prompt,32,329);
    if(t<RETURN_LINK.blink||Math.floor((t-RETURN_LINK.blink)/160)%2===0)c.fillRect(36+c.measureText(prompt).width,309,12,22);
  }
  linkWord(c,S,t>=RETURN_LINK.blink?'READY':'LINK',765,320,14,pale,{align:'right'});
}
// 03H. The last two cursor frames also start damping the carrier. The gate then takes
// 140 ms to open. Sample by elapsed time, not by frame number or by display refresh rate.
function returnEase(k){return k*k*(3-2*k);}
function returnGate(t){
  const k=7*linkK(t,RETURN_LINK.lock,RETURN_LINK.seal),i=Math.min(6,Math.floor(k));
  const at=values=>linkMix(values[i],values[i+1],k-i);
  return {
    open:at([0,.10,.333,.566,.76,.896,.978,1]),
    edge:at([0,9,16,20,21,14,5,0])/720,
    beam:1-returnEase(linkK(t,RETURN_LINK.lock-40,RETURN_LINK.lock+22)),
    fade:returnEase(linkK(t,RETURN_LINK.lock-20,RETURN_LINK.seal-44)),
  };
}
// A faint second trace follows the carrier. One short packet per lane, read right to
// left like the returning sweep, then absorbed by the four HOME calibration marks.
function returnEcho(t){
  const age=t-RETURN_LINK.lock,tail=returnEase(linkK(age,-42,3))*(1-returnEase(linkK(age,32,130)));
  const lanes=RETURN_BYTES.map((hex,i)=>{
    const phase=age-(3-i)*21;
    const strength=returnEase(linkK(phase,-30,29))*(1-returnEase(linkK(phase,40,147)));
    const b=parseInt(hex,16),head=linkK(phase,-32,113)*12-2;
    const bars=Array.from({length:8},(_,j)=>{
      const peak=Math.max(0,1-Math.abs(7-j-head)/2.35);
      return (b&(128>>j)?6:2)+Math.round(11*peak*peak);
    });
    return {strength,bars};
  });
  return {tail,lanes};
}
function returnCarrier(c,W,H,t,mid,a,b,edge){
  const {tail,lanes}=returnEcho(t),s=Math.min(W/1600,H/720),age=t-RETURN_LINK.lock;
  const lead=age<20?W*returnGate(t).beam:0;
  c.save();
  if(age<20){
    c.fillStyle=age<0?RETURN_GREEN:RETURN_LIME;c.fillRect(lead,mid-s,W-lead,2*s);
    c.fillRect(lead-3*s,mid-7*s,6*s,14*s);
  }
  for(const dir of [-1,1]){
    const y=(dir<0?a:b)+dir*(edge+s);
    if(tail>0){
      c.fillStyle=RETURN_LIME;c.globalAlpha=tail*.87;c.fillRect(lead,y,W-lead,Math.max(1,2*s));
      const trace=y+dir*9*s,head=W*(1-linkK(age,-26,110));
      c.globalAlpha=tail*.41;c.fillStyle=RETURN_GREEN;
      c.fillRect(lead,trace,W-lead,Math.max(1,s));
      c.fillStyle='#C1FFE8';
      for(let j=0;j<13;j++){
        c.globalAlpha=tail*.88*(1-j/13);
        c.fillRect(head+j*17*s,trace-s,(j%3?8:13)*s,3*s);
      }
    }
    lanes.forEach(({strength,bars},i)=>{
      if(!strength)return;
      const x=W*(i+.5)/4;
      c.globalAlpha=strength;c.fillStyle=dir<0?RETURN_LIME:'#A6FFD3';
      bars.forEach((h,j)=>c.fillRect(x+(j-3.5)*9*s-2.5*s,y+dir*3*s,5*s,dir*s*h));
      c.fillStyle='#DFFFE9';c.fillRect(x+44*s,y+dir*3*s,2*s,dir*12*s);
    });
  }
  c.restore();
}
function readyLane(c,W,H,t,S,i){
  const w=W/4,x=w*i,cx=x+w/2,s=Math.min(W/1600,H/720),dir=i%2?1:-1;
  const ink=RETURN_INK,paper=RETURN_LIME,age=t-RETURN_LINK.seal;
  c.fillStyle=ink;c.fillRect(x,0,w+.35,H*.105);c.fillRect(x,H*.895,w+.35,H*.105);
  linkTag(c,S,`0${i+1}  /  ${dir<0?'UP':'DN'}`,cx,H*.053,paper,{size:22*s,align:'center',space:s});
  for(const side of [-1,1])linkCross(c,cx+side*w*.435,H*.053,6*s,'#687934',2*s);
  const byte=parseInt(RETURN_BYTES[i],16);
  c.fillStyle=paper;
  for(let j=0;j<8;j++){
    const h=(byte&(128>>j)?18:6)*s;
    c.fillRect(cx+(-63+9*j)*s,H*.96-h,6*s,h);
  }
  c.fillStyle='#62702F';c.fillRect(cx+28*s,H*.932,2*s,20*s);
  linkTag(c,S,RETURN_BYTES[i],cx+49*s,H*.947,paper,{size:18*s,space:s});
  c.fillStyle=ink;
  for(let j=-7;j<=7;j++){
    const h=(j%7===0?11:j%2?5:2)*s;
    c.fillRect(cx+j*8*s,H*.105,2*s,h);c.fillRect(cx+j*8*s,H*.895-h,2*s,h);
  }
  if(i>0){
    const slice=50*s*linkOut(linkK(age,i===2?100:120,i===2?180:200));
    c.fillRect(x-s,H*.105,2*s,slice);c.fillRect(x-s,H*.895-slice,2*s,slice);
  }
  for(let j=0;j<2;j++){
    const y=H*.77+dir*(j*12-4)*s;
    c.fillStyle=age>=(4-j+i%2*2)*20?ink:'#89B721';c.beginPath();
    c.moveTo(cx-13*s,y-dir*5*s);c.lineTo(cx,y+dir*3*s);c.lineTo(cx+13*s,y-dir*5*s);
    c.lineTo(cx+13*s,y+dir*s);c.lineTo(cx,y+dir*10*s);c.lineTo(cx-13*s,y+dir*s);c.fill();
  }
  if(i===0||i===3){
    const side=i===0?1:-1,px=i===0?34*s:W-34*s;
    c.fillStyle=ink;
    for(const sign of [-1,1]){
      const py=H*.5+sign*H*.344;
      c.fillRect(px,py,27*s*side,4*s);c.fillRect(px,py,4*s*side,-27*s*sign);
    }
  }
}
function readyTitle(c,W,H,S){
  linkWord(c,S,'READY',W/2,H*.49,Math.min(W*.232,H*.60),RETURN_INK,{max:W*.91});
}
function returnLock(c,W,H,t,S,scale){
  const g=returnGate(t),mid=H*.5-20*scale,edge=g.edge*H;
  const a=linkMix(mid,H*.105,g.open),b=linkMix(mid,H*.895,g.open);
  c.save();
  // Fade the UI rails separately, before the plate touches them. Only the moving
  // edge has a short exposure; the type stays sharp and the swap stays opaque.
  if(g.fade>0){
    c.globalAlpha=g.fade;c.fillStyle=RETURN_INK;
    c.fillRect(0,0,W,Math.max(H*.105,H/2-140*scale));
    c.fillRect(0,Math.min(H*.895,H/2+104*scale),W,H);
    c.globalAlpha=1;
  }
  if(g.open>0){
    c.save();returnClip(c,0,a-edge,W,b-a+2*edge);
    const fill=c.createLinearGradient(0,a-edge,0,b+edge);
    const stop=Math.min(.5,2*edge/(b-a+2*edge));
    fill.addColorStop(0,'#C5FA3100');fill.addColorStop(stop,RETURN_LIME);
    fill.addColorStop(1-stop,RETURN_LIME);fill.addColorStop(1,'#C5FA3100');
    c.fillStyle=fill;c.fillRect(0,0,W,H);
    returnClip(c,0,a,W,b-a);readyTitle(c,W,H,S);c.restore();
    const labels=returnEase(linkK(t,RETURN_LINK.seal-60,RETURN_LINK.seal));
    if(labels){
      c.globalAlpha=labels;for(let i=0;i<4;i++)readyLane(c,W,H,t,S,i);
    }
  }
  returnCarrier(c,W,H,t,mid,a,b,edge);c.restore();
}
// Cut the finished artwork, not the word: READY has five letters but four shutters.
function readyLeaves(c,W,H,t,S){
  const k=linkK(t,RETURN_LINK.lift,RETURN_LINK.end);
  for(let i=0;i<4;i++){
    const w=W/4,x=i*w,dy=(i%2?1:-1)*H*returnScan(k,i%2?2.55:2.42);
    c.save();c.translate(0,dy);returnClip(c,x,0,w+.35,H);
    c.globalAlpha=1-linkIn(k);c.fillStyle=RETURN_LIME;c.fillRect(x,0,w+.35,H);
    readyLane(c,W,H,t,S,i);readyTitle(c,W,H,S);c.restore();
  }
  if(t<RETURN_LINK.lock+210)returnCarrier(c,W,H,t,0,H*.105,H*.895,0);
}
function returnFrame(c,W,H,t,S){
  c.setTransform(S.dpr,0,0,S.dpr,0,0);c.globalAlpha=1;c.clearRect(0,0,W,H);
  if(!S.calm&&t>=RETURN_LINK.seal){readyLeaves(c,W,H,t,S);return;}
  const scale=Math.min(W/800,H/360),height=H/scale,top=180-height/2,left=400-W/scale/2;
  c.save();c.translate(W/2-400*scale,H/2-180*scale);c.scale(scale,scale);
  const fill=color=>{c.fillStyle=color;c.fillRect(left,top,800-2*left,height);};
  if(S.calm){
    c.globalAlpha=linkK(t,0,180)*(1-linkK(t,RETURN_QUIET.swap,RETURN_QUIET.end));
    fill(RETURN_INK);returnHome(c,S);c.restore();return;
  }
  if(t<RETURN_LINK.home){
    returnWelcome(c,S,t,top,height,left);
    if(t>=1000){
      const y=top+(height-4)*returnScan(linkK(t,1000,1220));
      c.save();returnClip(c,left,top,800-2*left,y-top);fill(RETURN_INK);returnHome(c,S);c.restore();
      c.fillStyle=RETURN_LIME;c.fillRect(left,y,800-2*left,4);
    }
  }else if(t<RETURN_LINK.split){
    fill(RETURN_INK);returnHome(c,S);
    for(let i=0;i<4;i++){
      const age=t-RETURN_LINK.read-[0,20,80,120][i],duration=i===1?200:180;if(age<0)continue;
      const y=top+(height-4)*returnScan(linkK(age,0,duration),2.15+i*.22);
      c.save();if(age<=duration)returnClip(c,i*200,top,200,y-top);returnByte(c,S,i,top,height);c.restore();
      if(age<=duration+17){c.fillStyle=RETURN_LIME;c.fillRect(i*200,y,200,4);}
    }
  }else{
    fill('#040B08');returnTerminal(c,S,t);
    for(let i=0;i<4;i++){
      const age=t-RETURN_LINK.split-[0,20,60,80][i];if(age>146)continue;
      const x=i*200,edge=100*linkBoth(linkK(age,0,125));
      c.save();c.beginPath();c.rect(x,top,100-edge,height);c.rect(x+100+edge,top,100-edge,height);c.clip();returnByte(c,S,i,top,height);c.restore();
      if(age>=0){c.fillStyle=RETURN_LIME;c.fillRect(x+Math.max(0,98-edge),top,2,height);c.fillRect(x+Math.min(198,100+edge),top,2,height);}
    }
  }
  c.restore();
  if(t>=RETURN_LINK.lock-40)returnLock(c,W,H,t,S,scale);
}
// @endfork
