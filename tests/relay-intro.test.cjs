const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../lib/client.js'),'utf8')
  .replace("return { inject: ['slots'","return { RELAY,relayWrite,relayLayout,relayTiles,relayIntroSet,relayIntroFrame,playRelayIntro,inject: ['slots'");

function load(env={}){
  let api;
  const window={__ModuleLoader__:{load:m=>api=m.factory(()=>({}))}};
  vm.runInNewContext(source,{window,atob,Path2D:class {constructor(d){this.d=d;}rect(){}},...env});
  return api;
}
const api=load();

test('both Relay masters share the 64 serpentine writes, whale, terminal and 5.5 s exit',()=>{
  const r=api.RELAY;
  assert.deepEqual([...r.notes],[.793,.931,1.021]);
  assert.deepEqual([...r.writes],[1.593,1.836,2.097,2.343,2.554,2.841,3.104,3.386]);
  let last=0;
  for(let v=0;v<8;v++)for(let j=0;j<8;j++){
    const at=api.relayWrite(v%2?7-j:j,v);
    assert.equal(at,r.writes[v]+j*.0215);assert.ok(at>last);last=at;
  }
  assert.ok(last+.072<r.commit);
  assert.deepEqual([r.commit,r.terminal,r.transfer,r.expand,r.clear,r.end],[3.625,3.745,4.54,4.84,5.22,5.5]);
});

test('the board stays in the window and the expanding shutters meet on common edges',()=>{
  for(const [W,H] of [[1920,1080],[1365,769],[3440,1440],[779,1195],[360,778],[800,800]]){
    const L=api.relayLayout(W,H);
    assert.ok(L.left+L.x*L.k>=0&&L.left+(L.x+872)*L.k<=W);
    assert.ok(L.top+L.y*L.k>=0&&L.top+(L.y+897)*L.k<=H);
    for(const t of [4.54,4.68,4.84,5.22]){
      const cells=[];
      api.relayTiles(L,W,H,t,(u,v,x,y,w,h,dx,dy)=>{
        assert.ok(w>0&&h>0&&Math.abs(dx)<=w&&Math.abs(dy)<=h);
        if(u)assert.equal(cells.at(-1).right,x);if(v)assert.equal(cells.at(-8).bottom,y);
        cells.push({right:x+w,bottom:y+h,area:w*h});
      });
      assert.equal(cells.length,t>=5.22?0:64);
      if(t===4.84)assert.equal(cells.reduce((sum,c)=>sum+c.area,0),W*H);
    }
  }
});

test('classic pins the artwork but not the active contract, and absent workspaces are not WS001',()=>{
  const classic=api.relayIntroSet();
  assert.equal(classic.index,'---');assert.equal(classic.contract,'-=INACTIVE=-');
  assert.equal(api.relayIntroSet({ordinal:1034}).index,'999＋');
  for(const faction of Object.keys(api.FACTIONS)){
    const pinned=api.relayIntroSet({faction,palette:'classic',ordinal:3});
    assert.equal(pinned.contract,api.FACTIONS[faction].short);assert.equal(pinned.index,'003');
    assert.deepEqual(pinned.colors,classic.colors);
    const follow=api.relayIntroSet({faction,palette:'contract'});
    assert.notDeepEqual(follow.colors,pinned.colors);
    assert.ok(api.contrast(follow.colors.lime,'#03040A')>2.5);
  }
});

// Record drawing commands, not pixels. Like the ZONE tests, this checks the frame algorithm only.
function commands(){
  const text=[],paths=[];let depth=0;
  const g=new Proxy({save:()=>depth++,restore:()=>depth--,measureText:s=>({width:s.length*16}),
    fillText:s=>text.push(s),fill:(path,rule)=>{if(path?.d)paths.push([path.d,rule]);}},
    {get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,value)=>{if(k==='fillStyle'||k==='strokeStyle')assert.match(value,/^#[a-f0-9]{6}$/i);obj[k]=value;return true;}});
  return {g,text,paths,depth:()=>depth};
}
test('initialization, row readout, whale and actual prompt occur on separate beats',()=>{
  const S=api.relayIntroSet({ordinal:17,skipLabel:'跳过',faction:'dpsk'});
  function frame(t){const c=commands();api.relayIntroFrame(c.g,1280,720,t,S);assert.equal(c.depth(),0);return c;}
  assert.ok(frame(.22).text.includes('LNK_INIT'));
  assert.ok(frame(.55).text.includes('跳过'));
  for(const t of [.59,.81,1.23,1.48,1.71,2.34,2.93,3.624])assert.equal(frame(t).paths.length,0);
  const writing=frame(2.57);assert.ok(writing.text.includes('ROUTING'));assert.ok(writing.text.includes('WS017'));
  assert.ok(writing.text.includes('DpSk'));assert.ok(writing.text.includes('跳过'));
  assert.ok(frame(3.77).paths.length>0);
  const partial=frame(3.891).text.find(s=>s.startsWith('USER@'));assert.ok('USER@DSH_WS017:~>'.startsWith(partial)&&partial.length<17);
  const linked=frame(4.2);assert.ok(linked.text.includes('USER@DSH_WS017:~>'));assert.ok(linked.text.includes('LINKED'));
  assert.equal(linked.paths.length,72);assert.ok(linked.paths.every(([,rule])=>rule==='evenodd'));
  assert.deepEqual(frame(5.5).text,[]);
});

test('the exit samples the frozen board, then leaves a completely transparent frame',()=>{
  for(const [W,H,dpr] of [[1200,798,1.25],[375,812,2]]){
    const S=api.relayIntroSet({dpr}),frozen=S.cache.frozen={width:Math.round(W*dpr),height:Math.round(H*dpr)};
    const g=commands().g;g.canvas={...frozen};const draws=[];
    g.drawImage=(src,...params)=>{assert.equal(src,frozen);assert.ok(params.every(Number.isFinite));draws.push(params);};
    api.relayIntroFrame(g,W,H,4.65,S);assert.equal(draws.length,65);
    draws.length=0;api.relayIntroFrame(g,W,H,5.1,S);assert.ok(draws.length>0&&draws.length<64);
    draws.length=0;api.relayIntroFrame(g,W,H,5.22,S);assert.equal(draws.length,0);
  }
});

// Exercise only the effect's clock, event ownership and disposal. No UI or audio device is opened.
function clock({motion='full',style='relay-b5',hidden=false,headerAt=900}={}){
  const doc=new EventTarget(),keys=new EventTarget(),canvas=new EventTarget(),commandsLog=commands(),played=[];
  let now=0,raf,guard,attached=false,fades=0,buses=0,caption=false;
  Object.assign(canvas,{style:{},getContext:()=>commandsLog.g,setAttribute(){},remove(){attached=false;}});
  Object.assign(doc,{hidden,documentElement:{hasAttribute:()=>true},body:{append(){attached=true;}},head:{append(){caption=true;}},
    createElement:tag=>tag==='canvas'?canvas:{dataset:{},remove(){caption=false;}}});
  const skin=load({document:doc,innerWidth:1280,innerHeight:720,performance:{now:()=>now},
    requestAnimationFrame:fn=>{raf=fn;return 1;},cancelAnimationFrame:()=>{raf=null;},
    addEventListener:(k,f)=>keys.addEventListener(k,f),removeEventListener:(k,f)=>keys.removeEventListener(k,f),
    setTimeout:fn=>{guard=fn;return 2;},clearTimeout:()=>{guard=null;}});
  const sound={bus(){buses++;return {fade(){fades++;}};},play:(name,opts)=>played.push([name,opts])};
  const stop=skin.playRelayIntro({style,sound,getMotion:()=>motion,read:()=>({ordinal:now<headerAt?0:42})});
  return {stop,played,text:commandsLog.text,doc,canvas,keys,guard:()=>guard(),setMotion:m=>motion=m,
    state:()=>({attached,caption,raf:!!raf,guard:!!guard,buses,fades}),
    run(...times){for(const ms of times){now=ms;const f=raf;raf=null;f?.(ms);}}};
}
const idle={attached:false,caption:false,raf:false,guard:false,buses:0,fades:0};
const keydown=(key,props={})=>Object.assign(new Event('keydown',{cancelable:true}),{key,...props});
test('Relay keeps looking for a late workspace through the terminal handshake',()=>{
  const c=clock({headerAt:4250});c.run(16,32,48,64,80,3800,4000,4300);
  assert.ok(c.text.includes('USER@DSH_WS042:~>'));assert.ok(c.text.includes('ROUTED TO WS042'));c.stop();
});
test('ordinary keys skip but reload, shortcuts and IME input stay with the host',()=>{
  for(const key of ['Escape','a',' ','Enter']){
    const c=clock();
    for(const event of [keydown('F5'),keydown('r',{ctrlKey:true}),keydown('Shift'),keydown('a',{isComposing:true}),keydown('AudioVolumeUp')]){
      assert.ok(c.keys.dispatchEvent(event));assert.ok(c.state().attached);
    }
    assert.equal(c.keys.dispatchEvent(keydown(key)),false);assert.deepEqual(c.state(),idle);
  }
});
test('off or hidden does nothing; quiet motion shows only a brief silent still',()=>{
  for(const opts of [{motion:'off'},{hidden:true}])assert.deepEqual(clock(opts).state(),idle);
  const q=clock({motion:'quiet'});q.run(16,350);assert.equal(q.state().attached,true);assert.ok(q.text.includes('LINKED'));
  q.run(810);assert.deepEqual(q.state(),idle);
});
test('skip, motion change, backgrounding, timeout and teardown remove input and stop exactly once',()=>{
  for(const action of ['early','pointer','key','off','hidden','guard','unload']){
    const c=clock({style:'relay-b3'});c.run(100,500,517,534,551);assert.equal(c.played.length,0);
    if(action!=='early'){
      c.run(568,1950,2750);assert.equal(c.played.length,1);assert.equal(c.played[0][0],'relay-b3');
      assert.equal(c.played[0][1].options.elapsed(),2.182);assert.ok(c.text.includes('WS042'));
    }
    if(action==='key'||action==='early')assert.equal(c.keys.dispatchEvent(keydown('Escape')),false);
    if(action==='pointer')c.canvas.dispatchEvent(new Event('pointerdown'));
    if(action==='hidden'){c.doc.hidden=true;c.doc.dispatchEvent(new Event('visibilitychange'));}
    if(action==='off'){c.setMotion('off');c.run(2800);}
    if(action==='guard')c.guard();if(action==='unload')c.stop();
    const n=action==='early'?0:1;assert.deepEqual(c.state(),{...idle,buses:n,fades:n},action);
    c.stop();assert.equal(c.state().fades,n);
    assert.ok(c.keys.dispatchEvent(keydown('a')));
  }
});
test('the keyboard belongs to the real desk during the final sound tail',()=>{
  const c=clock();c.run(16,32,48,64,80,5305);assert.equal(c.played[0][0],'relay-b5');
  assert.equal(c.state().attached,false);assert.equal(c.state().caption,false);
  assert.ok(c.keys.dispatchEvent(keydown('a')));assert.equal(c.state().fades,0);
  c.run(5580);assert.deepEqual(c.state(),{...idle,buses:1,fades:1});
});
