// @fork relay-film
// RELAY / 01B. Both edits use the same clock and artwork; only the score changes.
const RELAY=Object.freeze({notes:[.793,.931,1.021],writes:[1.593,1.836,2.097,2.343,2.554,2.841,3.104,3.386],
  commit:3.625,linked:3.685,terminal:3.745,transfer:4.54,expand:4.84,clear:5.22,end:5.5});
const relaySmooth=(t,a,b)=>{const k=linkK(t,a,b);return k*k*(3-2*k);};
const relayPulse=(t,at,d)=>t<at?0:Math.exp((at-t)/d);
const relaySeed=(a,b=0)=>((((a*11272099+b*88169+5932177)^(a*7781183+b*215771))%10007)+10007)%10007/10007;
const relayByte=n=>n.toString(16).toUpperCase().padStart(2,'0');
const relayWrite=(u,v)=>RELAY.writes[v]+(v%2?7-u:u)*.0215;
const RELAY_GRID="'Industrial GRID','Arial Black',sans-serif";
const RELAY_INK='#03040A';
// A 128 x 45 one-bit master of the study's title. Expand the runs once, not a font per frame.
const RELAY_WORD='AAAAAAAAAAf+AAAAAAAAAAAAAAAAAAAP/gAAAAAAAAAAAAAAAAAAB/4AAAAAAAAA////AAAAAAH+AAAAAAAAAP///8AAAAAA/gAAAAAAAAAf8D/gAAAAAP4AAAAAAAAAD/Af8AAAAAD+AAAAAAAAAAfwD/gAAAAA/gAAAAAAAAAH8A/4AAAAAP4AAAAAAAAAB/AH+AAAAAD+AAAAAAAAAAfwB/gAAAAA/gAAAAAAAAAH8Af4AAAAAP4AAAAAAAAAB/AH+AAP8AD+AA/wAAAAAAfwB/gAP/wA/gB//gf/4f8H8A/wAPx/AP4A+H8D/8D+B/AP8AH4P4D+Afg/gP8AOAfwH+AD8D+A/gP4P4D/ADgH8D+AA/A/wP4D+D/Af4AwB//+AAfwH8D+A/g/wH+AcAf//AAH8B/A/gH4H8A/wGAH+/4AD/AfwP4AYD/AP8DgB/H/AA///8D+AAB/wB/gwAfx/wAP///A/gAH/8Af4MAH8P+AD/AAAP4AP7/AD/GAB/B/wA/wAAD+AP4/wA/xgAfwP+AP8AAA/gH8P8AH+4AH8D/gD/AAAP4D+D/AB/sAB/Af8A/wAAD+B/g/wAP/AAfwD/gH+AAA/gfwP8AD/gAH8A/8B/gAYP4H8D/AAf4AB/AH/gP8AOD+B/g/wAH8AA/4A/8D/gPA/gf4f8AA/AAf/AP/gf//gf8H///AAPwA//+B//D//wf/w/+f+AB4AP//gP/wP/wH/8H/D/gAeAAAAAAAAAfgAAAAfAPgADAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAB8OAAAAAAAAAAAAAAAAAAAfjAAAAAAAAAAAAAAAAAAAP9gAAAAAAAAAAAAAAAAAAD/4AAAAAAAAAAAAAAAAAAAf8AAAAAAAAAAAAAAAAAAAH+AAAAAAAAAAAAAAAAAAAA+AAA';
function relayWord(){
  const bytes=atob(RELAY_WORD),path=new Path2D();
  for(let y=0;y<45;y++){
    let start=-1;
    for(let x=0;x<=128;x++){
      const on=x<128&&(bytes.charCodeAt(y*16+(x>>3))&(128>>(x%8)));
      if(on&&start<0)start=x;
      if(!on&&start>=0){path.rect(start*4,y*4,(x-start)*4,4);start=-1;}
    }
  }
  return path;
}
function relayIntroSet({ordinal,faction,mode,palette,skipLabel='CLICK OR PRESS ANY KEY TO SKIP',dpr=1}={}){
  const company=FACTIONS[normalizeFaction(faction)],index=Number.isSafeInteger(ordinal)&&ordinal>0?formatWorkspaceIndex(ordinal):'---';
  // Classic keeps the original violet/cyan study. A colour override never hides a real contract.
  const house=company&&palette!=='classic'?zoneColors(faction,mode):null;
  const violet=house?mix('#6E4AFD',house.field,.72):'#6E4AFD',lime=house?house.ink:'#D7E85B';
  const colors={violet,lime,word:house?mix(violet,'#FFFFFF',.44):'#8C71FF',
    stripes:house?[violet,mix(violet,'#FFFFFF',.12),mix(violet,RELAY_INK,.12)]:['#6D4BFF','#7750FF','#5B3DE1'],
    cyan:house?mix('#50CAFF',house.line,.63):'#50CAFF',blue:house?mix('#2375F8',house.field,.5):'#2375F8',
    ice:'#9DF0FF',mono:'#6995CB',dim:'#2C4E7E'};
  return {index,contract:company?.short||'-=INACTIVE=-',colors,skipLabel,dpr,cache:{}};
}
function relayLayout(W,H){
  // Narrow windows stack the routing panel below the ID, without distorting the badge or type.
  const tall=W/H<1.17,w=tall?1060:1920,h=tall?1590:1080,k=Math.min(W/w,H/h);
  return {tall,w,h,k,left:(W-w*k)/2,top:(H-h*k)/2,x:tall?94:812,y:tall?650:106};
}
function relayText(g,str,x,y,size,color,align='left',tracking=0,face=ZONE_MONO,width=0){
  if(!str)return;
  g.save();g.font=`${face===RELAY_GRID?900:400} ${size}px ${face}`;g.textBaseline='middle';g.textAlign=align;
  if('letterSpacing' in g)g.letterSpacing=tracking+'px';
  if(width){g.translate(x,y);g.scale(width/Math.max(1,g.measureText(str).width),1);x=y=0;}
  g.fillStyle=color;g.fillText(str,x,y);g.restore();
}
function relayBox(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
function relayBrackets(g,x,y,w,h,l,c){
  for(const i of [0,1])for(const j of [0,1]){
    relayBox(g,x+i*(w-l),y+j*(h-2),l,2,c);relayBox(g,x+i*(w-2),y+j*(h-l),2,l,c);
  }
}
function relayBar(g,x,y,w,h,color,key){
  for(let p=0,i=1;p<w-2;i++){
    const n=1+Math.floor(5*relaySeed(i,key));relayBox(g,x+p,y,Math.min(n,w-p),h,color);p+=n+2+Math.floor(4*relaySeed(i+21,key));
  }
}
function relayBadge(g,S,t,L){
  if(t<.349)return;
  const {stripes,word,cyan}=S.colors,step=relaySmooth(t,1.137,1.535),k=linkMix(.99,L.tall ? .68 : .735,step);
  g.save();g.translate(linkMix(L.w/2,L.tall?258:455,step),linkMix(L.h/2-26,L.tall?286:413,step));g.scale(k,k);g.translate(-304,-276);
  const points=[[0,76],[54,76],[129,0],[246,0],[322,76],[365,76],[334,108],[268,108],[200,40],[176,40],[108,108],[0,108]];
  for(let i=0;i<3;i++){
    const p=relaySmooth(t,.349+.077*i,.585+.077*i);if(!p)continue;
    const dx=(1-p)*56*(i===1?-1:1),ox=[62,12,48][i],oy=8+92*i;
    g.save();g.translate(64+dx,10+oy+(1-p)*24);g.beginPath();g.rect(i===1?480*(1-p):0,0,480*p,108);g.clip();
    const ink=mix(stripes[i],'#C1C5FF',.82*relayPulse(t,RELAY.notes[i],.087));
    g.fillStyle=ink;g.beginPath();
    for(const [x,y] of points)g.lineTo(Math.round((x*(i===1?1.2:1)+ox)/4)*4,y);
    g.closePath();g.fill();
    for(let j=0;j<4&&ox-j*8>6;j++)g.fillRect(ox-j*8-5,76,4,32);
    if(i===0){g.fillRect(118,0,12,12);g.fillRect(102,16,12,12);}
    if(i===1)g.fillRect(414,20,20,20);
    if(i===2){g.fillRect(374,96,12,12);g.fillRect(392,96,12,12);}
    for(let j=1;j<108;j+=6)relayBox(g,0,j,480,1,RELAY_INK);
    if(p<1)for(let j=0;j<8;j++){
      const r=relaySeed(j,Math.floor(t*32));relayBox(g,r*480,7+11*j,10+r*44,3,cyan);
    }
    g.restore();
  }
  const p=relaySmooth(t,.553,.784);
  if(p){
    const path=S.cache.word??=relayWord();g.translate(48,338);g.fillStyle=mix(word,'#C4BBFF',.45*relayPulse(t,1.021,.1));
    if(p===1&&(t<=1.2||t>=1.265))g.fill(path);
    else for(let i=0;i<15;i++){
      const q=relaySmooth(p,relaySeed(i,5)*.4,1),tear=((t>.578&&t<.64)||t>1.2)&&i%4===2?(relaySeed(i,Math.floor(t*48))-.5)*73:0;
      g.save();g.translate((1-q)*(i%2?44:-44)+tear,0);g.beginPath();g.rect(0,i*12,512*q,12);g.clip();g.fill(path);g.restore();
    }
    if(p>.85)relayText(g,'TM',521,12,18,word,'left',0,RELAY_GRID);
  }
  g.restore();
}
function relayInit(g,S,t,L){
  const {violet,cyan,ice,mono,lime}=S.colors;
  g.save();g.translate(L.w/2,L.h/2-26);
  if(t<.57){
    const width=12+80*relaySmooth(t,.042,.115)+558*relaySmooth(t,.131,.198)-391*relaySmooth(t,.24,.37);
    const c=mix(violet,ice,Math.min(1,relayPulse(t,.046,.038)+relayPulse(t,.134,.036)));
    g.globalAlpha=relaySmooth(t,.02,.045)*(1-relaySmooth(t,.39,.57));
    relayBox(g,-width/2,-2,width,4,c);relayBox(g,-4,-12,8,24,c);
    for(const s of [-1,1])relayBox(g,s*(width/2+19)-2,-11,4,22,violet);
    if(t>.134)for(let i=0;i<28;i++)relayBox(g,(relaySeed(i,1)-.5)*width,(relaySeed(i,5)-.5)*136,relaySeed(i,9)*94,2+i%3,mix(RELAY_INK,cyan,relaySeed(i,Math.floor(t*50))*.75));
    if(t>.15)relayText(g,'LNK_INIT',0,111,19,ice,'center',5);
  }
  const enter=relaySmooth(t,.105,.3),dist=Math.min(L.w*.45,333+287*(1-relaySmooth(t,.135,.5))+76*relaySmooth(t,.78,1.08));
  g.globalAlpha=enter*(1-relaySmooth(t,1.12,1.35));
  for(const sign of [-1,1]){
    for(const j of [-1,1])linkCross(g,sign*dist,j*(289+32*enter),11,'#4F59B4',2);
    for(let i=0;i<14;i++)relayBox(g,sign*(dist+24)-6,-99+15*i,i%4?10:19,2,i===Math.floor(t*18)%14?violet:'#332764');
    if(t<.74)for(let i=0;i<3;i++)if(t>.4+i*.09)relayBar(g,sign*254-37,-123+i*17,75,8,mix(violet,RELAY_INK,relaySmooth(t,.5,.74)),i+5+2*sign);
  }
  if(t>.694){
    g.globalAlpha*=relaySmooth(t,.69,.83);relayText(g,'D E E P S E E K    H A R N E S S',0,292,17,mono,'center');
    RELAY.notes.forEach((at,i)=>relayBox(g,-34+25*i,331,17,5,t>=at?lime:'#11223C'));
  }
  g.restore();
}
function relayGuides(g,S,t,L){
  const {mono,blue,dim,ice,cyan}=S.colors,a=relaySmooth(t,1.156,1.55);if(!a)return;
  g.save();g.globalAlpha=a;
  if(!L.tall){
    for(const side of [0,1]){
      const x=side?1775+100*(1-a):104-100*(1-a),width=side?22:49;
      relayBox(g,x,0,width,L.h,'#091429');relayBox(g,x+width-3,0,2,L.h,'#182C47');
      for(let j=-1;j<46;j++){
        const y=j*26+Math.round(20*t)%26;relayBox(g,x+4,y,width-12,j%6?2:6,'#162D4D');
        if(!side)relayBox(g,x-31,y,j%3?20:28,1,'#222C49');
      }
    }
    relayBox(g,111,318,28,399,'#050916');
    for(let j=0;j<22;j++)relayBox(g,115,330+17*j,j%3?11:19,3,j===Math.floor(t*16)%22?blue:dim);
    for(let i=0;i<21;i++)relayText(g,'XPR4YH209LD76E3Q9ARTKTGB'[(Math.floor(t*6)+i*3)%24],1831,164+i*33,22,i===Math.floor(t*11)%21?cyan:dim,'center',0,"'Acid Cipher',monospace");
    relayBar(g,1817,899,42,43,dim,2);
    for(const x of [205,698])for(const y of [106,973])linkCross(g,x,y,9,mono,2);
    relayText(g,'LOCAL   /   01',213,140,14,mono,'left',1);relayText(g,`RLY.${S.index}`,702,140,14,mono,'right',1);
    for(let i=0;i<32;i++)relayBox(g,217+15*i,183,4,4,i%4?'#232440':'#4F4F8F');
  }
  g.translate(L.x,L.y);
  for(const x of [-53,915]){relayBox(g,x,-30,1,928*a,'#2F4673');linkCross(g,x,-29,8,mono,2);linkCross(g,x,897,8,mono,2);}
  for(let j=0;j<64;j++)relayBox(g,895,11*j,j%8?5:13,2,j===Math.floor((t-1.45)*32)?blue:dim);
  relayText(g,'ADDRESS MAP',0,-34,16,mono,'left',2);relayText(g,'00  /  3F',872,-34,16,mono,'right',2);
  RELAY.writes.forEach((at,i)=>{
    relayBox(g,208+57*i,-36,46,4,t>=at?cyan:'#11223C');relayText(g,relayByte(i),-30,88*i+44,13,t>=at&&t<at+.2?ice:mono,'center');
  });
  g.restore();
}
function relayInfo(g,S,t,L){
  const {mono,dim,ice,lime,violet}=S.colors,a=relaySmooth(t,1.36,1.62);if(!a)return;
  g.save();if(L.tall)g.translate(300,-505);g.globalAlpha=a;
  relayText(g,'DEEPSEEK HARNESS',454,628,22,lime,'center',0,RELAY_GRID,287);
  relayText(g,'LOCAL ACCESS SYSTEM',454,658,16,mix(lime,RELAY_INK,.29),'center',3);
  [['OPERATOR','USER'],['DESTINATION','WS'+S.index],['CONTRACT',S.contract]].forEach(([label,value],i)=>{
    const y=732+i*39,k=relaySmooth(t,1.48+i*.09,1.62+i*.09);if(!k)return;
    g.globalAlpha=k;relayText(g,label,249,y,19,mono,'left',1);
    for(let j=0;j<6;j++)relayBox(g,428+j*8,y,2,2,dim);
    relayText(g,value.slice(0,Math.ceil(k*value.length)),665,y,20,i===2?'#91ACCC':'#B0D4FF','right',1);
  });
  g.globalAlpha=a;relayBox(g,245,863,421*a,1,dim);
  if(t<3.735){
    relayText(g,'RLY /',248,902,17,violet,'left',0,RELAY_GRID);
    relayText(g,t<2.32?'ALLOCATING ADDRESS SPACE':t<3.02?'ESTABLISHING LOCAL LINK':'ASSEMBLING CONTEXT',336,902,16,mono,'left',1);
  }else{
    const prompt=`USER@DSH_WS${S.index}:~>`,part=prompt.slice(0,Math.round(prompt.length*linkK(t,RELAY.terminal,4.06)));
    relayText(g,part,248,910,30,ice);g.font=`30px ${ZONE_MONO}`;
    if(t<4.198||t>4.32)relayBox(g,249+g.measureText(part).width,895,16,29,lime);
  }
  g.restore();
}
function relayHint(g,S,t,L,W,H){
  if(t<.35)return;
  // Keep the hint in CSS pixels on narrow screens, away from the moving board.
  const compact=L.k<.52,dock=relaySmooth(t,1.12,1.53);
  const x=compact?W/2:linkMix(W/2,L.left+(L.tall?755:455)*L.k,dock);
  const y=compact?H-16:linkMix(L.top+(L.h-92)*L.k,L.top+(L.tall?473:978)*L.k,dock);
  g.save();g.globalAlpha=relaySmooth(t,.35,.52)*.9;
  relayText(g,S.skipLabel,x,y,Math.max(12,14*L.k),S.colors.mono,'center',compact?0:1);g.restore();
}
// Coordinates below are local to the 872 x 704 routing board.
function relayCell(g,S,t,u,v){
  const {blue,ice}=S.colors,i=u+8*v,r=relaySeed(i,13),m=Math.round(r*100);
  const k=relaySmooth(t,1.178+.018*u+.019*v+r*.085,1.36+.02*u+.022*v+r*.087);if(!k)return;
  const age=t-relayWrite(u,v),a=relaySmooth(age,-.02,.065),decay=relayPulse(age,0,.175);
  const edge=mix(mix('#152F54','#276CBA',Math.min(1,a*(.48+.55*r))),ice,decay);
  const face=mix(mix('#050A13','#09214C',Math.min(1,a*(.36+r*.85))),blue,decay*.83);
  const col=mix(mix('#0C1E38','#164789',a),ice,decay),hi=mix(mix('#152B49','#276EC9',a),ice,decay);
  g.save();g.translate(109*u+4+Math.round((1-k)*88),88*v+4+Math.round((1-k)*34));g.globalAlpha=k;
  const j=7+(i%3)*2;g.beginPath();g.moveTo(j,0);g.lineTo(101,0);g.lineTo(101,71);g.lineTo(92,80);g.lineTo(0,80);g.lineTo(0,j);g.closePath();
  g.fillStyle=face;g.fill();g.lineWidth=2;g.strokeStyle=edge;g.stroke();
  if(k<.74){g.restore();return;}
  if(age>=0&&age<.072){
    relayBox(g,6,6,89,68,mix(blue,ice,relayPulse(age,0,.039)));relayBox(g,13,14,14,14,'#10479A');relayBox(g,13,40,75*linkK(age,0,.071),9,'#0E3D9C');
  }else{
    switch((m+i*3)%8){
      case 0:case 5:
        for(let z=0;z<7;z++){
          const on=m>>(z%5)&1;relayBox(g,9+12*z,10,9,on?46:28,on?hi:col);if(!on)relayBox(g,9+12*z,42,9,14,hi);
        }break;
      case 1:for(let row=0;row<5;row++)relayBox(g,9,10+10*row,row===3?52:82,6,row%3?col:hi);break;
      case 2:case 6:for(let n=0;n<24;n++)relayBox(g,10+14*(n%6),10+12*Math.floor(n/6),10,9,relaySeed(i+n,51)>.58?hi:col);break;
      case 3:relayBox(g,10,10,80,46,col);relayBox(g,19,17,62,32,face);relayBox(g,28,25,44,16,hi);break;
      case 4:
        for(let n=0;n<12;n++)relayBox(g,10+n*7,10,4,46,hi);
        relayBox(g,10,24,79,18,face);relayBox(g,10,24,48,18,hi);break;
      default:relayBrackets(g,10,9,80,46,10,hi);linkCross(g,50,32,11,hi,4);
    }
    relayBox(g,10,66,19,4,col);relayBox(g,34,66,7,4,hi);
    if(a>.1)relayBox(g,78,65,9,6,m%5?blue:ice);
    if(m%3===1&&age>0)relayText(g,relayByte(i),69,67,11,hi,'right');
  }
  g.restore();
}
const RELAY_READS=[[1.76,0,0,2,2],[2.02,4,0,3,1],[2.31,6,2,2,2],[2.57,1,3,2,2],[2.93,3,5,2,1],[3.18,5,5,2,2],[3.45,0,6,2,2]];
function relayTrace(g,S,t){
  const {blue,cyan,ice,dim}=S.colors;
  RELAY_READS.forEach(([start,u,v,sx,sy],j)=>{
    const a=t-start;if(a<0||a>=.53)return;
    const w=sx*109-8,h=sy*88-8;
    g.save();g.translate(109*u+4,88*v+4);g.globalAlpha=relaySmooth(a,0,.064)*(1-relaySmooth(a,.4,.53));
    relayBox(g,0,0,w,h,'#081637');g.lineWidth=2;g.strokeStyle=blue;g.strokeRect(0,0,w,h);
    if(j%3===0)for(let z=0;z<21;z++){
      const ht=(.35+.53*Math.sin(a*10+z*.18)**2)*h;relayBox(g,9+z*9,(h-ht)/2,6,ht,mix('#0E4CCA',cyan,z/30));
    }else if(j%3===1)for(let row=0;row<4;row++)for(let col=0;col<20;col++){
      relayBox(g,10+col*(w-18)/20,11+row*15,col%2?5:8,9,relaySeed(row*200+col,Math.floor(a*12))>.5?cyan:dim);
    }else{
      g.lineWidth=3;
      for(let i=0;i<7;i++){g.strokeStyle=mix('#2565D9',ice,(a*3+.18*i)%1);g.strokeRect(12+i*10,10+i*10,w-23-20*i,h-21-20*i);}
      relayBox(g,w/2-8,h/2-8,16,16,ice);
    }
    g.restore();
  });
}
function relayWhale(g,S,t){
  if(t<RELAY.commit)return;
  // Keep the eye cut out. The two paths overlap at the fin, so fill them separately.
  const paths=S.cache.whale??=Array.from(SYMBOL.matchAll(/ d="([^"]+)"/g),m=>new Path2D(m[1]));
  for(let v=0;v<6;v++)for(let u=0;u<6;u++){
    const age=t-RELAY.commit-(u+v)*.022-((3*u+v)%5)*.008,k=relaySmooth(age,0,.078);if(!k)continue;
    g.save();g.beginPath();g.rect(109*(u+1)+6,88*(v+1)+6,97,76);g.clip();
    g.globalAlpha=k*.54;relayBox(g,109,88,654,528,'#061127');
    g.globalAlpha=k;g.translate(109,88);g.scale(654/96,528/96);
    g.fillStyle=mix(mix('#2279E4','#49CBFF',.85-v*.13),'#96F7FF',relayPulse(age,.018,.125));
    for(const path of paths)g.fill(path,'evenodd');g.restore();
  }
}
function relayStatus(g,S,t){
  const {lime,cyan,ice,mono,dim}=S.colors,done=t>=RELAY.linked,c=mix(cyan,ice,relayPulse(t,3.68,.13));
  g.save();g.globalAlpha=relaySmooth(t,1.34,1.64);
  relayText(g,done?'CONTEXT':'ROUTING',4,764,64,c,'left',0,RELAY_GRID,368);
  relayText(g,done?'LINKED':'CONTEXT',4,818,64,done?lime:c,'left',0,RELAY_GRID,done?320:368);
  const ring=[[0,1],[0,0],[1,0],[2,0],[3,0],[4,0],[4,1],[4,2],[4,3],[4,4],[3,4],[2,4],[1,4],[0,4],[0,3],[0,2]];
  ring.forEach(([x,y],i)=>relayBox(g,412+x*21,738+y*21,18,18,done?(i%4>1?dim:lime):mix('#0F2C5E',cyan,((i-Math.floor(36*t))&15)/15)));
  if(done)relayBox(g,452,778,22,22,lime);else linkCross(g,463,789,11,cyan,5);
  relayBox(g,562,741,2,99,dim);
  const tick=Math.min(45,Math.floor((t-1.34)*19));
  for(let i=0;i<3;i++)relayText(g,Array.from({length:5},(_,j)=>relayByte(Math.floor(relaySeed(i*8+j,tick)*256))).join('  '),872,751+34*i,21,i?mono:cyan,'right',1);
  relayBox(g,0,878,done?648:872,1,dim);
  if(done)relayText(g,`ROUTED TO WS${S.index}`,872,876,15,lime,'right',2);
  g.restore();
}
function relayScene(g,S,t,L,W,H){
  relayBox(g,0,0,W,H,RELAY_INK);g.save();g.translate(L.left,L.top);g.scale(L.k,L.k);
  relayGuides(g,S,t,L);relayInfo(g,S,t,L);
  if(t>=1.15){
    g.save();g.translate(L.x,L.y);
    for(let v=0;v<8;v++)for(let u=0;u<8;u++)relayCell(g,S,t,u,v);
    relayTrace(g,S,t);
    if(t>=RELAY.linked){relayBrackets(g,-4,-4,880,712,33,mix(S.colors.cyan,S.colors.lime,relaySmooth(t,3.66,3.885)));}
    else if(t>=RELAY.writes[0]){
      const v=RELAY.writes.findLastIndex(at=>at<=t),u=linkK(t,RELAY.writes[v],RELAY.writes[v]+.198),x=872*(v%2?1-u:u),y=88*v;
      relayBox(g,x,y-2,3,93,S.colors.ice);relayBox(g,x-4,y-5,11,4,S.colors.cyan);relayBox(g,x-4,y+89,11,4,S.colors.cyan);
    }
    relayWhale(g,S,t);if(t>=1.34)relayStatus(g,S,t);g.restore();
  }
  if(t<1.35)relayInit(g,S,t,L);
  relayBadge(g,S,t,L);g.restore();relayHint(g,S,t,L,W,H);
  // Soft light from a single small surface; no readback or full-size blur on the UI thread.
  if(g.canvas?.width&&typeof document!=='undefined'){
    const glow=S.cache.glow??=document.createElement('canvas'),w=Math.max(1,Math.round(W/5)),h=Math.max(1,Math.round(H/5));
    if(glow.width!==w||glow.height!==h){glow.width=w;glow.height=h;}
    const x=glow.getContext('2d');x.clearRect(0,0,w,h);x.filter='blur(1.3px)';x.drawImage(g.canvas,0,0,w,h);
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.32;g.drawImage(glow,0,0,W,H);g.restore();
  }
  g.save();g.globalAlpha=.085;g.fillStyle='#000000';
  for(let y=1;y<H*S.dpr;y+=3)g.fillRect(0,y/S.dpr,W,1/S.dpr);g.restore();
}
const RELAY_X=[0,171,355,616,884,1104,1390,1657,1920],RELAY_Y=[0,144,210,361,515,716,950,1005,1080];
function relayTiles(L,W,H,t,draw){
  // Share rounded boundaries, including on fractional DPR. No cracks between adjacent shutters.
  const z=relaySmooth(t,RELAY.transfer,RELAY.expand);
  const xs=RELAY_X.map((n,i)=>Math.round(linkMix(L.left+L.k*(L.x+i*109),n*W/1920,z)));
  const ys=RELAY_Y.map((n,i)=>Math.round(linkMix(L.top+L.k*(L.y+i*88),n*H/1080,z)));
  for(let v=0;v<8;v++)for(let u=0;u<8;u++){
    const at=4.837+(v===0 ? .025*u : u===0 ? .021*v : .035+.013*u+.011*v),open=relaySmooth(t,at,at+.173);
    if(open>=1)continue;
    const w=xs[u+1]-xs[u],h=ys[v+1]-ys[v];if(w<1||h<1)continue;
    const horizontal=!v||u>0&&(u+v)%2===0,dx=horizontal?Math.round(w*open):0,dy=horizontal?0:Math.round(h*open)*(v%2?1:-1);
    draw(u,v,xs[u],ys[v],w,h,dx,dy);
  }
}
function relayTransfer(g,S,t,L,W,H){
  // Freeze the actual last frame once. Only the overlay is sampled; never capture the user's UI.
  const d=S.dpr;
  let frozen=S.cache.frozen;
  if(!frozen||frozen.width!==g.canvas.width||frozen.height!==g.canvas.height){
    frozen=S.cache.frozen=document.createElement('canvas');frozen.width=g.canvas.width;frozen.height=g.canvas.height;
    const ctx=frozen.getContext('2d');ctx.scale(d,d);relayScene(ctx,S,RELAY.transfer,L,W,H);
  }
  if(t<RELAY.expand){
    g.drawImage(frozen,0,0,W,H);g.globalAlpha=Math.min(1,2.2*relaySmooth(t,RELAY.transfer,RELAY.expand));relayBox(g,0,0,W,H,RELAY_INK);g.globalAlpha=1;
  }
  const {cyan,lime,blue}=S.colors;g.imageSmoothingEnabled=false;
  relayTiles(L,W,H,t,(u,v,x,y,w,h,dx,dy)=>{
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x+dx,y+dy);
    g.drawImage(frozen,(L.left+L.k*(L.x+109*u))*d,(L.top+L.k*(L.y+88*v))*d,109*L.k*d,88*L.k*d,0,0,w,h);
    const light=relayPulse(t,4.577+.013*v+.009*(7-u),.063);
    if(light){g.globalAlpha=.48*light;relayBox(g,0,0,w,h,(u+v)%3?blue:cyan);g.globalAlpha=1;}
    const step=relaySmooth(t,4.54+.01*u+.007*v,4.792+.004*u+.002*v);
    if(step>.36){g.strokeStyle=mix('#133462',cyan,step*.35);g.lineWidth=2;g.strokeRect(0,0,w,h);}
    if(dx)relayBox(g,0,0,3,h,v?cyan:lime);else if(dy)relayBox(g,0,dy>0?0:h-3,w,3,dy>0?cyan:blue);
    g.restore();
  });
}
function relayIntroFrame(g,W,H,t,S){
  g.save();g.setTransform(S.dpr,0,0,S.dpr,0,0);g.clearRect(0,0,W,H);
  if(W>0&&H>0&&t<RELAY.clear){
    const L=relayLayout(W,H);
    if(t<RELAY.transfer)relayScene(g,S,t,L,W,H);else relayTransfer(g,S,t,L,W,H);
  }
  g.restore();
}
function playRelayIntro({getMotion=()=> 'full',read=readIntroIdentity,sound,getPalette=()=> 'contract',style,skipLabel}={}){
  const motion=getMotion(),quiet=motion==='quiet';
  if(motion==='off'||document.hidden)return ()=>{};
  const canvas=document.createElement('canvas'),g=canvas.getContext?.('2d');if(!g)return ()=>{};
  canvas.className='acid-zone-intro acid-relay-intro';canvas.setAttribute('aria-hidden','true');
  // The main stylesheet can be held back until the host publishes its structural modules.
  // Keep the first canvas out of flow even in that cold-start window, including at high DPR.
  Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',zIndex:'2147480000'});
  const setCaption=introCaption(),deadline=performance.now()+1600;
  let S,raf,guard,bus,start=null,previous=-Infinity,last=-Infinity,steady=0,disposed=false,locked=false;
  function fit(){
    const dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(8300000/Math.max(1,innerWidth*innerHeight)));
    canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);
    if(S){S.dpr=dpr;S.cache={};}else S=relayIntroSet({...read(),dpr,palette:getPalette(),skipLabel});
  }
  function uncover(){
    if(!S)return;
    removeEventListener('resize',fit);removeEventListener('keydown',skip,true);canvas.removeEventListener('pointerdown',skip);
    canvas.remove();canvas.width=canvas.height=0;setCaption(null);S=null;
  }
  function dispose(){
    if(disposed)return;disposed=true;
    cancelAnimationFrame(raf);clearTimeout(guard);document.removeEventListener('visibilitychange',visibility);
    uncover();bus?.fade(.055);
  }
  function visibility(){if(document.hidden)dispose();}
  function skip(e){
    if(disposed||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
    // Ordinary keys skip. Leave browser/system commands (F5, volume, etc.) alone.
    if(e.type==='keydown'&&(!e.key||/^(?:F\d+|Shift|Control|Alt|Meta|AltGraph|CapsLock|NumLock|ScrollLock|Process|Dead|Unidentified|PrintScreen|Audio.*|Media.*|Browser.*)$/.test(e.key)))return;
    e.preventDefault();e.stopPropagation();dispose();
  }
  const elapsed=()=>(performance.now()-start)/1000;
  function frame(stamp){
    try{tick(stamp);}catch(error){dispose();console.warn('Relay intro stopped',error);}
  }
  function tick(stamp){
    if(disposed)return;
    if(document.hidden||getMotion()!==motion){dispose();return;}
    // Wait through cold mount stalls before starting either clock. Never play during quiet motion.
    if(start===null){
      steady=stamp-previous<40?steady+1:0;previous=stamp;
      if(!quiet&&steady<4&&performance.now()<deadline){raf=requestAnimationFrame(frame);return;}
      if(!quiet)try{bus=sound?.bus();}catch{/* Audio device unavailable. */}
      start=performance.now();
      if(bus)try{sound.play(style,{bus,options:{elapsed},throttle:0});}catch{/* Keep the picture. */}
    }
    if(stamp-last<1000/60-.5){raf=requestAnimationFrame(frame);return;}last=stamp;
    const age=elapsed(),t=quiet?4.12+age:age;
    if(t>=RELAY.end||quiet&&age>=.78){dispose();return;}
    // Return input as soon as the desk is fully visible, not after the 280 ms sound tail.
    if(t>=RELAY.clear){uncover();raf=requestAnimationFrame(frame);return;}
    // Initial mount precedes the masthead. Re-read it when the address actually appears.
    if(!locked&&t>=1.35){
      const info=read();locked=info.ordinal>0||(quiet?age>=.4:t>=RELAY.transfer);
      if(locked&&(info.ordinal>0||!quiet))S=relayIntroSet({...info,dpr:S.dpr,palette:getPalette(),skipLabel});
    }
    if(quiet){
      if(!S.cache.still){relayIntroFrame(g,innerWidth,innerHeight,4.12,S);S.cache.still=true;}
      canvas.style.opacity=String(1-relaySmooth(age,.4,.78));
      if(age>.4)setCaption(null);
    }else{
      if(t>=RELAY.expand)setCaption(null);
      relayIntroFrame(g,innerWidth,innerHeight,t,S);
    }
    raf=requestAnimationFrame(frame);
  }
  fit();document.body.append(canvas);setCaption(RELAY_INK);
  if(!quiet)relayBox(g,0,0,canvas.width,canvas.height,RELAY_INK);
  addEventListener('resize',fit);addEventListener('keydown',skip,true);canvas.addEventListener('pointerdown',skip);
  document.addEventListener('visibilitychange',visibility);guard=setTimeout(dispose,(RELAY.end+3)*1000);
  raf=requestAnimationFrame(frame);return dispose;
}
// @endfork
