const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'lib', 'client.js'), 'utf8');
let api;
vm.runInNewContext(source.replace("return { inject: ['slots'", "return { hudOpSummary, workspaceSessionCounts, inject: ['slots'"), { window: { __ModuleLoader__: { load: module => { api = module.factory(() => ({})); } } }, setTimeout, clearTimeout, performance });
const css = JSON.parse(source.match(/const CSS = ("(?:[^"\\]|\\.)*")/)?.[1] ?? '""');
const faction = fs.readFileSync(path.join(root, 'src', 'faction.css'), 'utf8');

test('six contracts, in the order of the game, each with a mark, a handler and a line in both languages', () => {
  assert.deepEqual([...api.FACTION_ORDER], ['cyac', 'traxus', 'nucal', 'mida', 'arachne', 'seki']);
  for (const key of api.FACTION_ORDER) {
    const f = api.FACTIONS[key];
    assert.match(f.logo, /^M[\d .MLHVCQAZ-]+$/, `${key} mark is a plain path`);
    assert.ok(f.handler && f.name, `${key} has a name and a handler`);
    assert.ok(f.line.zh && f.line.en, `${key} has its line in both languages`);
    assert.ok(f.slogan.zh && f.slogan.en, `${key} has its own headline in both languages`);
    assert.ok(['day', 'night'].includes(f.mode), `${key} fixes its own canvas`);
  }
  assert.deepEqual([...api.FACTION_ORDER.filter(key => api.factionMode(key) === 'day')], ['nucal', 'seki'], 'only the printed factions are day');
});

test('the original six remain valid and unknown contracts normalize to null', () => {
  for (const key of api.FACTION_ORDER) assert.equal(api.normalizeFaction(key), key);
  for (const value of [null, undefined, '', 'custom', 'toString', '__proto__', 'CYAC']) assert.equal(api.normalizeFaction(value), null);
});

test('each contract palette is stable and keeps its text readable on its own canvas', () => {
  for (const key of api.FACTION_ORDER) {
    const palettes = api.factionPalettes(key);
    assert.equal(api.factionPalettes(key), palettes, `${key} palette is memoised`);
    assert.equal(palettes.day, palettes.night, `${key} uses one palette for both slots`);
    const scheme = api.makeScheme(api.factionMode(key), palettes[api.factionMode(key)]);
    assert.ok(scheme.contrast >= 4.5, `${key} text contrast ${scheme.contrast.toFixed(2)}`);
    assert.equal(scheme.adjusted, false, `${key} text needs no correction`);
  }
  assert.equal(api.factionPalettes('custom'), null);
});

test('contract styles ship after PAPER, and every themed rule is keyed on its faction', () => {
  assert.ok(css.indexOf('html[data-acid-chrome=marathon][data-acid-faction=cyac]{') > css.indexOf('html[data-acid-chrome=marathon][data-industrial-mode=day]{'), 'faction.css follows paper.css');
  for (const key of api.FACTION_ORDER) assert.ok(faction.includes(`[data-acid-faction=${key}]`), `${key} has its own rules`);
});

test('a hidden seventh contract: the council, off the board until clearance', () => {
  assert.deepEqual([...api.FACTION_HIDDEN], ['uesc']);
  assert.ok(!api.FACTION_ORDER.includes('uesc'), 'the board of six stays six');
  const f = api.FACTIONS.uesc;
  assert.equal(f.hidden, true);
  assert.equal(api.normalizeFaction('uesc'), 'uesc', 'a stored council contract survives a reload');
  assert.match(f.logo, /^M[\d .MLHVCQAZ-]+$/);
  assert.ok(f.view, 'the wordmark carries its own crop');
  assert.ok(f.slogan.zh && f.slogan.en && f.line.zh && f.line.en);
  assert.equal(api.factionMode('uesc'), 'day');
  assert.equal(api.factionRamp('uesc').length, 10);
  const scheme = api.makeScheme('day', api.factionPalettes('uesc').day);
  assert.ok(scheme.contrast >= 4.5 && scheme.adjusted === false, `uesc contrast ${scheme.contrast.toFixed(2)}`);
  assert.ok(faction.includes('[data-acid-faction=uesc]'), 'the council has its own rules');
});

test('every company lays a line from the workspace to the chat box, wherever the two stand', () => {
  const places = [
    { from: [62, 430], seam: 113, to: [246, 555], top: 478, bottom: 632 }, // the desk
    { from: [113, 325], seam: 113, to: [316, 760], top: 700, bottom: 820 }, // a conversation
    { from: [18, 600], seam: 18, to: [160, 300], top: 240, bottom: 360 }, // a folded rail, upwards
    { from: [62, 500], seam: 113, to: [130, 502], top: 440, bottom: 560 }, // hardly any room
  ];
  for (const key of [...api.FACTION_ORDER, ...api.FACTION_HIDDEN, ...api.FACTION_FORK]) for (const place of places) {
    const { run, markup } = api.houseRoute(key, place), [sx, sy] = run[0], [ex] = run.at(-1);
    assert.deepEqual([sx, sy], [...place.from], `${key} starts at the workspace`);
    assert.ok(place.to[0] - ex <= 10 && ex <= place.to[0] + .01, `${key} ends at the box`);
    assert.doesNotMatch(markup, /NaN|undefined|Infinity/, `${key} draws a real path`);
    const { frames } = api.lineKeyframes(run);
    assert.ok(frames.every((f, i) => f.offset >= 0 && f.offset <= 1 && (!i || f.offset >= frames[i - 1].offset)), `${key} travels forwards`);
  }
});

test('a company names the state of a workspace in its own words, and the skin keeps its own', () => {
  for (const state of ['attention', 'working', 'done', 'quiet']) {
    const words = [null, ...api.FACTION_ORDER, ...api.FACTION_HIDDEN, ...api.FACTION_FORK].map(key => api.hudOpLabel(state, key));
    assert.equal(new Set(words).size, words.length, `${state}: ${words}`);
  }
  assert.equal(api.hudOpLabel('working', null), 'RUNNING');
});

// A drawing context that accepts anything but a number that is not one.
function drawingApi() {
  const calls = { count: 0 };
  const context = new Proxy({ globalAlpha: 1, canvas: { width: 100, height: 100 } }, {
    get: (target, name) => name in target ? target[name] : (...args) => {
      calls.count++;
      for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), `${String(name)}(${args})`);
      if (name === 'measureText') return { width: String(args[0]).length * 8 };
      if (name === 'getTransform') return { a: 1 };
      if (name === 'createImageData') return { data: new Uint8ClampedArray(args[0] * args[1] * 4) };
      return { addColorStop() {} };
    },
    set: (target, name, value) => { if (typeof value === 'number') assert.ok(Number.isFinite(value), `${String(name)} = ${value}`); target[name] = value; return true; },
  });
  const frames = [], listeners = {}, body = [];
  const element = tag => ({ tag, style: {}, dataset: {}, classList: { add() {} }, setAttribute() {}, append() {}, addEventListener(key,fn){this[key]=fn;}, removeEventListener(key){delete this[key];}, remove() { body.splice(body.indexOf(this), 1); }, getContext: () => context });
  let exported;
  const world = { window: { __ModuleLoader__: { load: module => { exported = module.factory(() => ({})); } } }, setTimeout: () => 0, clearTimeout() {}, performance };
  vm.createContext(world); vm.runInContext(source.replace("return { inject: ['slots'", "return { stopLink, returnFrame, RETURN_LINK, returnGate, returnEcho, echoReceiver, GROUND_SCENES, inject: ['slots'"), world);
  Object.assign(world, { Path2D: class { moveTo(){} lineTo(){} }, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1, getComputedStyle: () => ({ getPropertyValue: () => '' }), document: { createElement: element, documentElement: {}, body: { append: node => body.push(node) } }, requestAnimationFrame: fn => frames.push(fn), cancelAnimationFrame() {}, addEventListener: (name, fn) => { listeners[name] = fn; }, removeEventListener: name => { delete listeners[name]; } });
  let clock = 0;
  return { api: exported, context, calls, listeners, body, run(ms) { for (const end = clock + ms; clock < end && frames.length;) { clock += 16; frames.shift()(clock); } } };
}

test('OPS count matches the displayed state, not all sessions in the workspace', () => {
  const statuses = new Map([
    ['pending', { pendingInteraction: { kind: 'approval' }, running: true, completionUnread: true }],
    ['running', { running: true }], ['done', { completionUnread: true }], ['idle', {}]
  ]);
  assert.equal(JSON.stringify(api.workspaceSessionCounts([{ workspaceId: 'w', sessionIds: ['pending', 'running', 'done', 'idle'] }], statuses)), JSON.stringify({ w: { attention: 1, working: 1, done: 1 } }));
});

test('OPS distinguishes a workspace number, pending turns and child-only activity', () => {
  const w = [{workspaceId:'w',sessionIds:[1,2,3]}];
  const statuses = new Map([[1,{running:true,pendingInteraction:{}}],[2,{running:true}],[3,{completionUnread:true}]]);
  const summary = () => api.hudOpSummary(api.workspaceActivity(w,statuses).w,null,api.workspaceSessionCounts(w,statuses).w,'','002','Example','Needs input');
  assert.equal(summary().label,'NEEDS YOU·1');
  assert.equal(summary().title,'002 Example · Needs input · 1 pending');
  statuses.set(2,{pendingInteraction:{}});
  assert.equal(summary().label,'NEEDS YOU·2');
  assert.equal(api.hudOpSummary('attention','cyac',{attention:2}).label,'NEEDS INPUT·2');
  const child=api.hudOpSummary('working',null,{done:1},'·2 S.AGENTS','002','Example','Working');
  assert.equal(child.label,'RUNNING');assert.equal(child.title,'002 Example · Working · 2 S.AGENTS');
});

test('contract flyout entrance motion yields to the fork fade mode', () => {
  for (const key of [...api.FACTION_ORDER,...api.FACTION_HIDDEN,...api.FACTION_FORK]) {
    const entry=css.split('\n').find(line=>line.includes(`animation:acid-hf-${key} `));
    assert.ok(entry.includes(`[data-acid-faction=${key}]`));
    assert.ok(entry.includes(':not([data-acid-flyout=fade]) .acid-ws-fly-row'));
    if (!api.FACTION_HIDDEN.includes(key)) assert.ok(entry.includes(`[data-acid-lab-flyout=${key}]`));
  }
});

test('every company has its own film and its own way to fill a card, drawable at any moment and size', () => {
  const { api: own, context, calls } = drawingApi();
  const keys = [...own.FACTION_ORDER, ...own.FACTION_HIDDEN, ...own.FACTION_FORK];
  assert.deepEqual(Object.keys(own.HOUSE_FILMS), keys); assert.deepEqual(Object.keys(own.HOUSE_CARDS), keys);
  for (const key of keys) {
    const set = own.linkSet(key, 'zh');
    for (const [w, h] of [[1280, 800], [640, 900], [2560, 1080]]) for (let t = 0; t <= own.LINK.end; t += 47) { const before = calls.count; own.linkFrame(context, w, h, t, set); assert.ok(calls.count > before); }
    for (const [w, h] of [[300, 96], [920, 84], [480, 38]]) for (let k = 0; k <= 1; k += .05) own.HOUSE_CARDS[key](context, w, h, Math.min(1, k), 900, set);
  }
});

test('signing changes the skin once, behind the closed seal, and leaves nothing on the page', () => {
  for (const how of ['watch', 'escape']) {
    const { api: own, body, listeners, run } = drawingApi(); let swaps = 0;
    own.playFactionLink('seki', { getMotion: () => 'full', onSwap: () => swaps++ });
    assert.equal(body.length, 1); run(400);
    if (how === 'escape') { listeners.keydown({ key: 'Escape', preventDefault() {}, stopPropagation() {} }); run(own.LINK.swap - own.LINK.seal + 80); }
    else { run(own.LINK.swap - 800); assert.equal(swaps, 0, 'not before the seal'); run(500); }
    assert.equal(swaps, 1, how); run(2000);
    assert.equal(swaps, 1); assert.equal(body.length, 0, `${how} leaves the page clean`); assert.ok(!listeners.keydown);
  }
  const { api: own, body } = drawingApi(); let swaps = 0;
  own.playFactionLink('mida', { getMotion: () => 'off', onSwap: () => swaps++ });
  assert.equal(swaps, 1, 'without motion it is immediate'); assert.equal(body.length, 0);
});

test('DpSk is an independent fork identity with two legible palettes and the existing whale',()=>{
  assert.deepEqual([...api.FACTION_FORK],['dpsk']);
  assert.equal(api.normalizeFaction('dpsk'),'dpsk');
  const f=api.FACTIONS.dpsk;
  assert.equal(f.logo,Array.from(fs.readFileSync(path.join(root,'assets/symbol.svg'),'utf8').matchAll(/<path d="([^"]+)"/g),m=>m[1]).join(' '));
  assert.equal(f.view,'0 0 96 96');assert.ok(f.handler&&f.lock);
  for(const state of ['attention','working','done','quiet'])assert.equal(api.hudOpLabel(state,'dpsk'),f.ops[state]);
  assert.ok(css.includes('.acid-contract-card[data-faction=dpsk]{grid-column:1/-1;'));
  for(const lang of ['zh','en'])assert.ok(f.slogan[lang]&&f.line[lang]);
  assert.notEqual(api.factionPalettes('dpsk').day,api.factionPalettes('dpsk').night);
  for(const mode of ['night','day'])assert.ok(api.makeScheme(mode,api.factionPalettes('dpsk')[mode]).contrast>=4.5);
  const {api:own,context}=drawingApi();const scene=own.GROUND_SCENES.dpsk(context);
  for(const key of ['desk','talk'])scene[key](1470,800,45);
});

test('release swaps once under READY, then lifts odd strips and drops even ones, at any size',()=>{
  const {api:own,context,body,listeners,run}=drawingApi();
  const {lock,seal,swap,lift,end}=own.RETURN_LINK;
  assert.deepEqual([lock,seal-lock,lift-seal,end-lift,end],[3100,140,240,260,3740]);
  assert.ok(swap>seal&&swap<lift);
  let count=0;own.playFactionLink(null,{onSwap:()=>count++});run(swap-48);
  assert.equal(count,0);assert.equal(body.length,1);run(80);assert.equal(count,1);assert.equal(body.length,1);
  run(end-swap);assert.equal(count,1);assert.equal(body.length,0);assert.deepEqual(Object.keys(listeners),[]);
  const texts=[],shifts=[],S={dpr:1.25,display:'grid',mono:'mono'};
  context.translate=(x,y)=>shifts.push(y);context.fillText=text=>texts.push(text);
  for(const [w,h] of [[1280,720],[344,840],[2610,950]]){
    shifts.length=0;texts.length=0;own.returnFrame(context,w,h,lift+130,S);
    assert.deepEqual(shifts.map(Math.sign),[-1,1,-1,1]);assert.equal(texts.filter(x=>x==='READY').length,4);
    shifts.length=0;own.returnFrame(context,w,h,end,S);assert.deepEqual(shifts,[-h,h,-h,h]);
  }
});

test('the signal keeps travelling for the two blinks; quiet has HOME only',()=>{
  const {api:own,context}=drawingApi(),S={dpr:1,display:'grid',mono:'mono'};
  const cursor=[],trace=[],words=[];let visible=false,points=[];
  context.fillText=value=>words.push(value);context.lineTo=(x,y)=>points.push(y);
  context.fillRect=(x,y,w,h)=>{if(y===309&&w===12&&h===22)visible=true;};
  for(let t=2300;t<3100;t+=20){
    visible=false;points=[];own.returnFrame(context,1600,720,t,S);cursor.push(visible);trace.push(points[1797]);
  }
  assert.equal(new Set(trace).size,40);assert.deepEqual(cursor,Array.from({length:40},(_,i)=>Math.floor(i/8)%2===0));
  words.length=0;own.returnFrame(context,740,920,1550,{...S,calm:true});
  assert.equal(words.filter(x=>x.length===1).join(''),'HOME');assert.ok(!words.includes('DSH   /   LOCAL'));
});

test('release click, Escape, off, withdrawal, replacement and reduced motion never leave an overlay',()=>{
  for(const how of ['click','escape','off','withdraw','replace','reduce','quiet']){
    const {api:own,body,listeners,run}=drawingApi();let count=0,motion=['quiet','off'].includes(how)?how:'full';
    own.playFactionLink(null,{getMotion:()=>motion,onSwap:()=>count++});
    if(how==='off')assert.equal(count,1);else{run(160);assert.equal(count,0);}
    if(how==='click')body[0].click();
    if(how==='escape')listeners.keydown({key:'Escape',preventDefault(){},stopPropagation(){}});
    if(how==='withdraw')own.stopLink();
    if(how==='replace')own.playFactionLink('dpsk',{getMotion:()=>'off'});
    if(how==='reduce')motion='off';
    if(how==='quiet'){run(1296);assert.equal(count,0);run(80);assert.equal(count,1);assert.equal(body.length,1);}
    run(400);assert.equal(body.length,0,how);assert.deepEqual(Object.keys(listeners),[]);
    assert.equal(count,['withdraw','replace'].includes(how)?0:1,how);
  }
});

test('03H score follows the painted film, uses a separate HOME cut in quiet, and stops on every exit',()=>{
  for(const how of ['full','quiet','off','escape','after-swap','replace','withdraw','reduce','muted','audio-error']){
    const {api:own,run,body,listeners}=drawingApi(),heard=[];let swaps=0,fades=0,opens=0;
    const bus={fade:()=>fades++},sound={bus(){opens++;return how==='muted'?null:bus;},play(name,opt){
      if(how==='audio-error')throw new Error('output device gone');
      heard.push([name,opt.options.part,opt.bus===bus]);
    }};
    let mode=['quiet','off'].includes(how)?how:'full';
    own.playFactionLink(null,{getMotion:()=>mode,sound,onSwap:()=>swaps++});
    assert.equal(opens,0,'wait for first paint');run(650);
    if(how==='after-swap')run(2660);
    if(how==='escape'||how==='after-swap')listeners.keydown({key:'Escape',preventDefault(){},stopPropagation(){}});
    if(how==='replace')own.playFactionLink('cyac',{getMotion:()=>'off',sound});
    if(how==='withdraw')own.stopLink();
    if(how==='reduce')mode='off';
    run(3900);
    const parts=how==='quiet'?['home','settle']:['off','muted','audio-error'].includes(how)?[]:
      ['full','after-swap'].includes(how)?['restore','home','bytes','terminal','lock','ready',...(how==='full'?['lift']:[])]:['restore'];
    assert.deepEqual(heard,parts.map(part=>['return',part,true]),how);
    assert.equal(fades,['off','muted'].includes(how)?0:1,how);
    assert.equal(swaps,['replace','withdraw'].includes(how)?0:1,how);assert.equal(body.length,0,how);
  }
});

test('03H: one smooth aperture, a delayed echo per HOME lane, no extra beat',()=>{
  const {api:own,context}=drawingApi(),{lock,seal,lift}=own.RETURN_LINK;
  const peaks=[0,0,0,0],times=[0,0,0,0];let prev=0;
  for(let t=lock-40;t<=lift;t+=2){
    const {edge,open,beam}=own.returnGate(t),{tail,lanes}=own.returnEcho(t);
    assert.ok(edge>=0&&open>=prev&&open<=1&&beam>=0&&beam<=1&&tail>=0&&tail<=1);prev=open;
    lanes.forEach(({bars,strength},i)=>{
      assert.equal(bars.length,8);assert.ok(bars.every(h=>h>=2&&h<=17));
      if(strength>peaks[i]){peaks[i]=strength;times[i]=t;}
      if(t>=lock+210)assert.equal(strength,0);
    });
  }
  assert.deepEqual(peaks,[1,1,1,1]);assert.ok(times.every((t,i)=>i===0||t<times[i-1]));
  assert.equal(own.returnGate(seal).open,1);assert.equal(own.returnGate(seal).edge,0);
  const S={dpr:1.25,display:'grid',mono:'mono'};
  for(const [w,h] of [[1600,720],[344,840],[2880,910]])for(let t=lock-40;t<lift;t+=13)own.returnFrame(context,w,h,t,S);
});

test('DpSk paints its own confirm key instead of wearing the Marathon green', () => {
  // Every other contract paints the submit/stop key; DpSk was left on the chrome fallback, which is
  // lime — its own identity is cyan at night and blue on paper.
  const dpsk = fs.readFileSync(path.join(root, 'src', 'dpsk.css'), 'utf8');
  const rules = dpsk.split('\n').filter(line => line.includes('.GRgSLq_primary') && line.includes('[data-acid-faction=dpsk]'));
  assert.equal(rules.length, 2, 'the key and its hover state');
  assert.match(rules[0], /background:var\(--line\)!important/);
  assert.match(rules[0], /color:var\(--line-ink\)!important/);
  assert.match(rules[0], /border-color:var\(--line\)!important/);
  assert.match(rules[1], /:hover/);
  // --line already carries a per-canvas ink; both pairs must stay readable.
  assert.match(dpsk, /--line:#78E4FF;--line-2:#4D6BFE;--line-ink:#070F22/);
  assert.match(dpsk, /--line:#304FCD;--line-2:#7892E7;--line-ink:#FFF/);
  assert.ok(api.contrast('#78E4FF', '#070F22') >= 4.5);
  assert.ok(api.contrast('#304FCD', '#FFFFFF') >= 4.5);
  // And the built stylesheet carries it, so a lost merge fails here rather than in the browser.
  assert.ok(css.includes('[data-acid-faction=dpsk] .GRgSLq_card .GRgSLq_primary{background:var(--line)!important'));
});

test('03H: RX starts with the DpSk line, never overlaps it and stays still in quiet mode',()=>{
  const {api:own,context}=drawingApi();const words=[],bars=[];
  context.fillText=value=>words.push(value);context.fillRect=(...args)=>bars.push(args);
  const sample=(age,calm=false,room=96)=>{
    words.length=0;bars.length=0;own.echoReceiver(context,{calm,mono:'mono'},own.LINK.said+age,0,0,720,room);
    return JSON.stringify([words,bars]);
  };
  assert.equal(sample(-1),'[[],[]]');assert.equal(sample(820,false,16),'[[],[]]');
  assert.notEqual(sample(420),sample(1090));assert.ok(words.includes('RX')&&words.includes('4 096 M'));
  assert.equal(sample(420,true),sample(1090,true));
  for(const lang of ['zh','en']){
    const state=own.linkSet('dpsk',lang);words.length=0;
    own.HOUSE_FILMS.dpsk.stage(context,1600,576,own.LINK.read,state);
    assert.ok(words.includes('4 096 M'));
  }
});
