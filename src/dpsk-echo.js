// @fork dpsk-echo — a sounding line, a returning ping, and the existing pixel whale.
const ECHO_INK='#060D20',ECHO_COLD='#78E4FF',ECHO_BLUE='#4D6BFE',ECHO_PAPER='#EDF5FF';
// Closed contours are built once per scene, not re-tessellated per frame.
function echoContours(count){
  return Array.from({length:count},(_,i)=>{
    const path=new Path2D(),r=i/count;
    for(let j=0;j<=96;j++){
      const a=j*Math.PI/48,b=a+r*.5,u=(.2+1.22*r)*(1+.13*Math.sin(3*a+2.3*r)+.035*Math.cos(6*b)+.075*Math.sin(2*b-r*5));
      const x=u*(1.16*Math.cos(a)-.22*Math.sin(a))+.26*r*Math.sin(2.3*r),y=u*(.72*Math.sin(a)+.21*Math.cos(a))+.22*r*Math.cos(2.3*r);
      if(j)path.lineTo(x,y);else path.moveTo(x,y);
    }
    return path;
  });
}
function echoField(c,paths,x,y,r,t,ink=ECHO_BLUE,hot=ECHO_COLD){
  if(!(r>0))return;
  const pulse=(t*.34)%1.4-.15;
  c.save();c.translate(x,y);c.rotate(.08*Math.sin(t*.6));c.scale(r,r);
  const alpha=c.globalAlpha;
  paths.forEach((path,i)=>{
    const d=Math.abs(i/paths.length-pulse);
    c.strokeStyle=d<.045?hot:ink;c.lineWidth=(i%7===0?1.25:.75)/r;
    c.globalAlpha=alpha*(d<.045?.9:.48+.24*Math.cos(i*.31+t));c.stroke(path);
  });
  c.restore();
}
function echoWhale(c,S,x,y,size,color,lock=1){
  c.save();c.translate(x-size/2,y-size/2);c.scale(size/96,size/96);
  if(lock<1){
    c.beginPath();
    for(let j=0;j<12;j++)for(let i=0;i<12;i++){
      const k=(i+j*1.5)/34+linkHash(i,j)*.15;
      if(k<lock)c.rect(i*8,j*8,8.2,8.2);
      else if(k<lock+.14)linkWord(c,S,String.fromCharCode(65+(i*7+j)%26),i*8+4,j*8+4,6,ECHO_COLD,{face:'"Acid Cipher"'});
    }
    c.clip();
  }
  c.fillStyle=color;c.fill(S.logo,'evenodd');c.restore();
}
function echoPing(c,S,x,y,r,t){
  echoField(c,S.contours??=echoContours(40),x,y,r*1.22,t);
  c.save();c.translate(x,y);c.strokeStyle=ECHO_COLD;c.lineWidth=1.4;
  c.setLineDash([2,Math.max(1,Math.PI*r/30-2)]);c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  const a=t*1.4+.15*Math.sin(2*t);c.fillStyle=ECHO_PAPER;c.fillRect(r*Math.cos(a)-4,r*Math.sin(a)-4,8,8);c.restore();
}
// 32 receiver samples, a travelling ping and a softer echo. The readout is below the
// last wrapped line, not at a fixed screen position. Never compete with the lower rail.
function echoReceiver(c,S,t,x,y,w,room){
  const age=t-LINK.said,s=Math.min(w/720,room/64,1.25);
  if(age<0||s<.36)return;
  const phase=S.calm?.75:age/1000,head=(phase*1.22+.29)%1.55-.18;
  c.save();c.translate(x,y);c.scale(s,s);
  for(let i=0;i<32;i++){
    if(!S.calm&&i>=5*(1+Math.floor(age/20)))break;
    const u=i/31,ping=Math.exp(-(((u-head)/.088)**2)),echo=Math.exp(-(((u+.55*head-.75)/.129)**2));
    const tone=.46*(Math.abs(Math.sin(i*1.6+.67*Math.sin(phase*9+i*.4)))+Math.abs(Math.cos(phase*7-.98*i)));
    const h=2*Math.min(19,Math.round(.92*(3+(4+12*ping+6*echo)*(.18+tone)+2.4*Math.sin(phase*4.8+i*.71)**2)));
    c.fillStyle=ping>.66?'#E2FAFF':i%4||h>=16?ECHO_COLD:'#5199F7';c.fillRect(i*7,40-h,4,h);
    if(i%4===0){c.fillStyle='#547AB9';c.fillRect(i*7,45,4,i%8?2:4);}
  }
  if(S.calm||age>=80){
    c.fillStyle='#335294';c.fillRect(244,8,2,34);
    linkTag(c,S,'RX',270,26,ECHO_COLD,{size:23});linkTag(c,S,'/',325,26,'#6D8AD5',{size:21});
    if(S.calm||age>=120)linkTag(c,S,'4 096 M'.slice(0,S.calm?7:2*(Math.floor(age/20)-5)),367,26,'#B7CFFF',{size:23});
    if(S.calm||age>=200)for(let i=0;i<3;i++){
      const p=Math.floor((age-200)/80)%13;
      c.fillStyle=(S.calm?i===0:p>=i&&p<=i+2)?ECHO_COLD:'#263E71';c.fillRect(506+i*8,18,4,16);
    }
  }
  c.restore();
}
HOUSE_CARDS.dpsk=(c,w,h,k,t,S)=>{
  for(let i=0;i<8;i++){
    const fill=linkStep(linkOut(linkK(k,i*.032,.72+i*.032)),18)*w;
    c.fillStyle=k>.5?ECHO_COLD:ECHO_BLUE;c.fillRect(i%2?w-fill:0,i*h/8,fill,h/8+.5);
  }
  if(k>.5)echoField(c,S.lines??=echoContours(12),w*.83,h*.45,h*.88,S.calm?0:t/1000,'#426ECC','#FAFEFF');
};
HOUSE_FILMS.dpsk={
  ground:ECHO_INK,flat:[ECHO_BLUE,'#182C87',ECHO_COLD,ECHO_PAPER],voc:[DPSK.handler,'PING','DEPTH','SEEK','RX','DIVE'],
  arrive(c,W,H,t,S){
    for(let i=0;i<12;i++){
      const start=linkHash(i,17)*260,k=linkStep(linkOut(linkK(t,start,start+410)),22),w=k*W,x=i%2?W-w:0,y=i*H/12;
      if(!w)continue;
      c.fillStyle=['#101F54','#182C87',ECHO_INK][i%3];c.fillRect(x,y,w,H/12+1);
      c.fillStyle=ECHO_COLD;c.fillRect(x+(i%2?0:w-3),y,3,H/12);
      const fs=Math.max(1,Math.min(H/28,W/50));if(w>48)linkTag(c,S,linkRow(S,i,Math.floor(t/95)+1,Math.floor((w-28)/fs)),x+12,y+H/24,ECHO_BLUE,{size:fs,space:0});
    }
    const z=linkBack(linkK(t,110,395));if(z<=0)return;
    const h=Math.min(W*.10,H*.21);c.fillStyle=ECHO_COLD;c.fillRect(W*(.5-.31*z),(H-h)/2,W*.62*z,h);
    linkWord(c,S,'LNK_ACQUIRE',W/2,H/2,h*.58,ECHO_INK,{face:S.mono,max:W*.56*z});
  },
  cards:[
    (c,W,H,m,S)=>{
      echoPing(c,S,W/2,H/2,Math.min(W,H)*.37,m/350);
      linkWord(c,S,String(Math.round(4096*linkIn(linkK(m,0,270)))).padStart(4,'0'),W/2,H*.46,Math.min(H*.31,W*.22),ECHO_PAPER);
      linkTag(c,S,'DEPTH  /  M',W/2,H*.73,ECHO_COLD,{align:'center'});
    },
    (c,W,H,m,S)=>{
      for(let i=0;i<4;i++){
        const ch=DPSK.short[i],x=W*(i+.5)/4;
        c.fillStyle=i%2?'#3548D4':ECHO_BLUE;c.fillRect(W*i/4,0,W/4,H);
        linkWord(c,S,ch.charCodeAt(0).toString(16).toUpperCase(),x,H*.42,Math.min(H*.36,W*.132),ECHO_PAPER,{face:S.mono});
        linkWord(c,S,ch,x,H*.76,Math.min(H*.15,W*.09),ECHO_COLD);
      }
    },
    (c,W,H,m,S)=>{
      echoField(c,S.contours??=echoContours(40),W/2,H/2,Math.min(H,W)*.74,1+m/600);
      linkTorn(c,S,DPSK.short,W/2,H/2,Math.min(H*.55,W*.25),ECHO_PAPER,{t:m,e:1-linkOut(linkK(m,0,200)),ghost:[ECHO_BLUE,ECHO_COLD]});
    }
  ],
  stage(c,W,H,t,S){
    const narrow=W<H,x=narrow?W*.5:W*.255,y=narrow?H*.26:H*.5,r=Math.min(H*(narrow?.18:.36),W*.168);
    c.fillStyle=ECHO_INK;c.fillRect(0,0,W,H);
    echoPing(c,S,x,y,r,S.calm?1:(t-LINK.stage)/970);
    echoWhale(c,S,x,y,r*1.42,ECHO_PAPER,S.calm?1:linkStep(linkK(t,LINK.stage,LINK.said),14));
    const left=narrow?W*.095:W*.505,top=H*(narrow?.59:.38),width=W*(narrow?.81:.45),size=Math.min(width*.31,H*.26);
    linkWord(c,S,DPSK.short,left,top,size,ECHO_PAPER,{align:'left',max:width});
    linkTag(c,S,'08 / DEEPSEEK',left,top-size*.7,ECHO_COLD,{size:Math.min(16,size*.15)});
    const bottom=linkSay(c,S,t,{x:left,y:top+size*.64,w:width,size:Math.min(width*.046,H*.051),ink:ECHO_PAPER,plate:ECHO_COLD,on:ECHO_INK});
    echoReceiver(c,S,t,left,bottom,width,H-bottom);
  },
  seal(c,W,H,t,S){
    c.save();c.beginPath();
    for(let i=0;i<16;i++){
      const skew=linkHash(i,3)*125,k=t<LINK.swap?linkIn(linkK(t,LINK.seal+skew,LINK.seal+skew+245)):1-linkOut(linkK(t,LINK.swap+skew,LINK.end-130+skew));
      if(k>0)c.rect(i%2?0:W*(1-k),H*i/16,W*k,H/16+1);
    }
    c.clip();c.fillStyle=ECHO_COLD;c.fillRect(0,0,W,H);
    echoWhale(c,S,W/2,H/2,Math.min(W,H*1.18),'#63D3FB');
    linkWord(c,S,DPSK.lock,W/2,H*.5,Math.min(W*.13,H*.32),ECHO_INK,{max:W*.9});
    linkTag(c,S,'44 70 53 6B  /  DpSk',W/2,H*.27,ECHO_INK,{align:'center'});
    linkTag(c,S,`08  /  ${DPSK.handler} ONLINE`,W/2,H*.74,ECHO_INK,{align:'center'});c.restore();
  }
};
// @endfork

// @fork echo-materials — share the ground controller's hidden/off/resize lifecycle.
GROUND_PROPS.dpsk='';
GROUND_SCENES.dpsk=c=>{
  const contours=echoContours(30);
  const paint=(W,H,time,talk)=>{
    c.clearRect(0,0,W,H);c.save();
    if(talk)groundMargins(c,W,H);
    const r=Math.min(W*.16,H*.28);
    echoField(c,contours,talk?W*.99:W*.84,talk?H*.42:H*.18,r,time*.35,ECHO_BLUE,'#499CFF');
    c.restore();
  };
  return {desk:(w,h,t)=>paint(w,h,t,false),talk:(w,h,t)=>paint(w,h,t,true),dpr:1.25};
};
// @fork echo-spectrum
HOUSE_MARKS.dpsk=random=>{
  const turn=Math.floor(random()*12)*30;
  const blips=Array.from({length:4},(_,i)=>`<rect x="${4+Math.floor(random()*24)}" y="${3+i*6}" width="3" height="3"/>`).join('');
  // A workspace keeps its own spectrum. Read clockwise from noon, one bin per sector.
  const count=[5,6,8][Math.floor(random()*3)],pitch=Math.floor(32/count),peak=Math.floor(random()*count);
  const bars=Array.from({length:count},(_,i)=>{
    const height=i===peak?9:3+Math.floor(random()*5),x=(34-count*pitch)/2+i*pitch;
    // Start already in phase, even when the needle starts partway through a revolution.
    const phase=(i/count-turn/360-1).toFixed(5);
    return `<rect class="mk-echo-bin" x="${x}" y="${39-height}" width="${pitch-1}" height="${height}" style="--echo-phase:${phase}"/>`;
  }).join('');
  return `<g stroke="currentColor" stroke-width="1.6"><circle cx="17" cy="14" r="12.5"/><circle cx="17" cy="14" r="7" stroke-dasharray="3 2"/><g transform="rotate(${turn} 17 14)"><path class="mk-echo" d="M17 14V1.5" stroke-width="3"/></g></g><g fill="currentColor">${blips}</g><g fill="currentColor">${bars}</g>`;
};
// @endfork
HOUSE_WAVES.dpsk={tint:[77,107,254],span:Math.hypot,lit:(x,y,k)=>k*(.76+.24*Math.cos((x-y)*.65)),dot(c,x,y,v){
  c.fillRect(x-1,y-3*v,2,2+6*v);if(v>.5)c.fillRect(x-3,y,6,1);
}};
HOUSE_METERS.dpsk=(c,x,h)=>{if(h)c.fillRect(x,7.5-h*1.5,1.8,h*3);};
HOUSE_CUTS.dpsk={ease:'cubic-bezier(.8,0,.1,1)',steps:36,cut:u=>24*(1+Math.cos(4*Math.PI*u))};
// @endfork
