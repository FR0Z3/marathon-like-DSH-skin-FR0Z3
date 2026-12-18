const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function runtime(){
  let api,clock=0,sequence=0,motion='full';const timers=new Map(),nodes=new Set(),animations=[];
  class Element {
    constructor(){this.style={clipPath:'',position:'relative'};this.dataset={};this.classes=new Set();this.classList={contains:key=>this.classes.has(key),add:key=>this.classes.add(key),remove:key=>this.classes.delete(key)};nodes.add(this);}
    setAttribute(){}append(node){node.parent=this;}remove(){nodes.delete(this);}querySelectorAll(){return [];}closest(){return null;}matches(){return false;}
    animate(frames,options){const animation={frames,options,finished:Promise.resolve(),cancelled:false,cancel(){this.cancelled=true;}};animations.push(animation);return animation;}
  }
  const events={};
  const body=new Element(),document={body,querySelector(){return null;},querySelectorAll(){return [];},
    addEventListener(type,listener){events[type]=listener;},createElement:()=>new Element()};
  const code=fs.readFileSync(path.join(__dirname,'../lib/client.js'),'utf8').replace("return { inject: ['slots'","return { createAcceptedMotionController, inject: ['slots'");
  vm.runInNewContext(code,{Element,AbortController,MutationObserver:class{observe(){}disconnect(){}},document,
    getComputedStyle:node=>node.style,performance:{now:()=>clock},
    setTimeout:(fn,delay)=>{const id=++sequence;timers.set(id,{fn,at:clock+delay});return id;},clearTimeout:id=>timers.delete(id),
    window:{__ModuleLoader__:{load:module=>api=module.factory(()=>({createElement(){}}))}}});
  const controller=api.createAcceptedMotionController(()=>motion);
  return {api,controller,nodes,animations,Element,events,setMotion:value=>motion=value,
    advance(value){const target=clock+value;while(true){const next=[...timers].filter(([,timer])=>timer.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;clock=next[1].at;timers.delete(next[0]);next[1].fn();}clock=target;},pending:()=>timers.size};
}
test('native menu buttons skip decoration; regular buttons are decorated, and only key buttons take hover',()=>{
  const r=runtime();
  const button=(menuSelector)=>{
    const node=new r.Element();
    node.contains=()=>false;
    node.closest=selector=>selector==='button'||(menuSelector&&selector.includes(menuSelector))?node:null;
    node.prepend=layer=>{node.layer=layer;};
    node.querySelector=selector=>selector===':scope > .acid-fx'?node.layer:null;
    return node;
  };
  const menuItem=button('[role="menuitem"]'),menuButton=button('[data-menu-material]'),regular=button(),key=button('.acid-ws-command');
  r.events.focusin({target:key});r.events.focusin({target:regular});
  assert.equal(key.dataset.acidKey,'','the first Tab enables focus-visible corners');
  assert.equal(regular.dataset.acidKey,undefined);assert.equal(r.animations.length,0);
  for(const target of [menuItem,menuButton,regular,key])r.events.pointerover({target,relatedTarget:null});
  for(const target of [menuItem,menuButton]){
    assert.equal(target.layer,undefined);
    assert.equal(target.dataset.acidFeedback,undefined);
    assert.equal(target.classList.contains('acid-layered'),false);
  }
  // @fork lazy-button-layers — only keys need a layer for hover or keyboard focus.
  assert.equal(regular.layer,undefined);
  assert.equal(regular.dataset.acidFeedback,undefined,'plain buttons no longer flash on hover');
  assert.equal(key.layer.className,'acid-fx');
  assert.equal(key.dataset.acidFeedback,'hover');
  r.events.click({target:regular,detail:0});
  assert.equal(regular.layer.className,'acid-fx');
  assert.equal(regular.dataset.acidFeedback,'press');
  r.controller.dispose();
});
test('a menu gets the one-column slab: falls in, keeps falling away, and restores the original clip',()=>{
  const r=runtime(),node=new r.Element();node.style.clipPath='inset(1px)';let completed=0;
  r.controller.mask(node,{kind:'menu',done:()=>completed++});
  assert.equal(node.dataset.acidMaskDirection,'down-up');assert.equal(node.dataset.acidMaskPhase,'cover');
  const cover=r.animations[0];assert.equal(cover.frames[0].clipPath,'inset(0 0 100% 0)');assert.equal(cover.frames[1].clipPath,'inset(0)');
  assert.equal([...r.nodes].find(entry=>entry.className==='acid-approved-mask').dataset.cols,'1','one column');
  r.advance(59);assert.equal(node.dataset.acidMaskPhase,'cover');
  r.advance(1);assert.equal(node.dataset.acidMaskPhase,'covered');assert.equal(completed,0);
  r.advance(15);assert.equal(node.dataset.acidMaskPhase,'reveal');
  assert.equal(r.animations.at(-1).frames[1].clipPath,'inset(100% 0 0 0)','the slab leaves downwards');
  r.advance(90);assert.equal(completed,1);assert.equal(node.style.clipPath,'inset(1px)');
  assert.equal(r.pending(),0);r.controller.dispose();
});
test('reopening cancels a queued close, while disabling motion completes the latest close',()=>{
  const r=runtime(),node=new r.Element();let closes=0;
  r.controller.closeSurface(node,()=>closes++);r.advance(100);r.controller.reopenSurface(node);r.advance(600);
  assert.equal(closes,0);assert.equal(node.dataset.acidClosing,undefined);
  r.controller.closeSurface(node,()=>closes++);r.setMotion('off');r.controller.cancel();
  assert.equal(closes,1);assert.equal(r.pending(),0);assert.equal(node.dataset.acidClosing,undefined);r.controller.dispose();
});

for(const [direction,hidden,away] of [['left-right','inset(0 100% 0 0)','inset(0 0 0 100%)'],['right-left','inset(0 0 0 100%)','inset(0 100% 0 0)']])test(`${direction} panel slab passes through horizontally in a three-column wave and cancels without committing an old transition`,()=>{
  const r=runtime(),node=new r.Element();node.style.clipPath='inset(2px)';let completed=0;
  r.controller.mask(node,{kind:'page',mode:'swap',direction,done:()=>completed++});
  assert.equal(node.dataset.acidMaskDirection,direction);
  assert.deepEqual(Array.from(r.animations[0].frames,frame=>frame.clipPath),[hidden,'inset(0)']);
  assert.deepEqual(r.animations.slice(0,3).map(animation=>animation.options.delay),[0,30,60],'columns enter in a 30ms wave');
  // @fork motion-timing — a 3-column slab now runs 150/90/180 like the workspace slab.
  r.advance(209);assert.equal(node.dataset.acidMaskPhase,'cover');
  r.advance(1);assert.equal(node.dataset.acidMaskPhase,'covered');assert.equal(completed,0);
  r.advance(90);assert.equal(node.dataset.acidMaskPhase,'reveal');
  assert.deepEqual(Array.from(r.animations.at(-1).frames,frame=>frame.clipPath),['inset(0)',away]);
  r.controller.mask(node,{kind:'page',mode:'swap',direction,done:()=>completed++});
  assert.ok(r.animations.slice(0,2).every(animation=>animation.cancelled));
  r.advance(600);assert.equal(completed,1);assert.equal(node.style.clipPath,'inset(2px)');
  assert.equal(r.pending(),0);r.controller.dispose();
});
test('off commits immediately; disposal removes temporary layers without calling an unmounted close',()=>{
  const r=runtime(),node=new r.Element(),baseline=r.nodes.size;let closes=0;
  r.setMotion('off');r.controller.closeSurface(node,()=>closes++);assert.equal(closes,1);assert.equal(r.nodes.size,baseline);
  r.setMotion('full');r.controller.closeSurface(node,()=>closes++,'dialog');assert.ok(r.nodes.size>baseline);
  r.controller.dispose();assert.equal(r.nodes.size,baseline);assert.equal(closes,1);assert.equal(r.pending(),0);
});
test('event size sets the slab: workspace four columns printed with the number, quiet one short column',()=>{
  const r=runtime(),node=new r.Element();
  r.controller.mask(node,{kind:'workspace',mode:'swap',info:{number:'004',label:'WS 004 · ARCHIVE'}});
  const sheet=[...r.nodes].find(entry=>entry.className==='acid-approved-mask');
  assert.equal(sheet.dataset.cols,'4');
  const columns=[...r.nodes].filter(entry=>entry.className==='acid-mask-col');
  assert.deepEqual(columns.map(column=>column.dataset.face),['colour','dither','hud','mark']);
  assert.match(columns[0].innerHTML,/acid-mask-number">004</);
  assert.match(columns[2].innerHTML,/WS 004 · ARCHIVE/);
  r.controller.mask(node,{kind:'workspace',mode:'swap',info:{label:'<img src=x onerror=alert(1)>'}});
  const escaped=[...r.nodes].filter(entry=>entry.className==='acid-mask-col'&&entry.dataset.face==='hud').at(-1);
  assert.doesNotMatch(escaped.innerHTML,/<img/);
  r.setMotion('quiet');r.controller.mask(node,{kind:'workspace',mode:'swap'});
  const quiet=[...r.nodes].filter(entry=>entry.className==='acid-approved-mask').at(-1);
  assert.equal(quiet.dataset.cols,'1');
  r.advance(36+479);assert.equal(node.dataset.acidMaskPhase,'covered');
  r.advance(1);assert.equal(node.dataset.acidMaskPhase,'reveal');
  r.advance(54);assert.equal(node.dataset.acidMaskPhase,'complete');
  r.controller.dispose();
});

test('a completed close hides a disposable surface, while a persistent one is restored', () => {
  const r = runtime();
  const popover = new r.Element(); popover.style.clipPath = 'none';
  let closed = 0;
  r.controller.closeSurface(popover, () => closed++, 'menu');
  r.advance(2000);
  assert.equal(closed, 1);
  // The popover unmounts next commit; keeping it clipped and hidden removes the one-frame flash.
  assert.equal(popover.style.visibility, 'hidden');
  assert.match(String(popover.style.clipPath), /inset/);

  const drawer = new r.Element();
  let done = 0;
  r.controller.closeSurface(drawer, () => done++, 'menu', true);
  r.advance(2000);
  assert.equal(done, 1);
  // A persistent surface (the SYS drawer) is reused, so it must come back fully visible.
  assert.equal(drawer.style.visibility, '');
  assert.equal(drawer.style.clipPath, '');
});

test('reopening a surface that just completed a close clears its hidden state', () => {
  const r = runtime();
  const node = new r.Element();
  r.controller.closeSurface(node, () => {}, 'menu');
  r.advance(2000);
  assert.equal(node.style.visibility, 'hidden');
  r.controller.mask(node, { kind: 'menu' });
  assert.equal(node.style.visibility, '');
  assert.equal(node.style.clipPath, '');
});

test('leaving the composer plays the retract instead of dropping the focused class at once', () => {
  const r = runtime();
  const card = new r.Element();
  card.closest = () => card;
  card.contains = () => false;
  card.classList.contains = key => card.classes.has(key);
  card.querySelectorAll = selector => selector.includes('acid-hover-corner') ? [new r.Element(), new r.Element(), new r.Element(), new r.Element()]
    : selector.includes('acid-composer-line') ? [new r.Element(), new r.Element()] : [];
  card.querySelector = selector => (selector.includes('lamp') ? new r.Element() : null);
  const input = new r.Element();
  input.closest = () => card;
  input.matches = () => true;
  r.events.focusin({ target: input });
  assert.equal(card.classes.has('acid-composer-focused'), true);
  r.events.focusout({ target: input, relatedTarget: null });
  // The class stays while the corners retract; it leaves when the run finishes.
  assert.equal(card.classes.has('acid-composer-focused'), true);
  r.advance(2000);
  assert.equal(card.classes.has('acid-composer-focused'), false);
  // Global cancellation (hidden window or disabled motion) finalizes a blur;
  // refocus cancels the same run without finalizing it.
  for (const refocus of [false, true]) {
    r.events.focusin({ target: input });
    r.events.focusout({ target: input, relatedTarget: null });
    r.advance(100);
    if (refocus) r.events.focusin({ target: input });
    r.controller.cancel();
    assert.equal(card.classes.has('acid-composer-focused'), refocus);
    assert.equal(r.pending(), 0);
  }
});

test('with motion off the composer still drops the focused class immediately', () => {
  const r = runtime();
  r.setMotion('off');
  const card = new r.Element();
  card.closest = () => card;
  card.contains = () => false;
  card.classList.contains = key => card.classes.has(key);
  card.querySelectorAll = () => [];
  card.querySelector = () => null;
  const input = new r.Element();
  input.closest = () => card;
  input.matches = () => true;
  r.events.focusin({ target: input });
  card.classes.add('acid-composer-focused');
  r.events.focusout({ target: input, relatedTarget: null });
  assert.equal(card.classes.has('acid-composer-focused'), false);
});


test('unchanged headers, motion off and rapid A → B → A respect the last selection', async () => {
  // @fork workspace-ordinal-guard — the masthead effect reruns for activity, colours and session
  // lists; repainting on an unchanged ordinal would restart the flip. This exercises the guard and
  // the motion-off paint path with a document that can actually hold the header.
  const paints = [];
  class Node {
    constructor(tag = 'div') { this.tag = tag; this.dataset = {}; this.children = []; this.textContent = ''; this.style = {}; this.classes = new Set();
      this.classList = { contains: key => this.classes.has(key), add: key => this.classes.add(key), remove: key => this.classes.delete(key) };
      this.offsetWidth = 40; this.offsetHeight = 20;
    }
    setAttribute() {} removeAttribute() {} getAttribute() { return null; }
    append(node) { this.children.push(node); return node; }
    remove() {} querySelectorAll() { return []; } closest() { return null; }
    querySelector(selector) { return selector && selector.startsWith('#') ? this[selector] ?? null : null; }
    cloneNode() { const copy = new Node(this.tag); copy.textContent = this.textContent; return copy; }
    replaceChildren(fragment) { paints.push(this); this.children = fragment ? [...fragment.children] : []; }
    animate(frames, options) { return { frames, options, finished: Promise.resolve(), cancel() {} }; }
    addEventListener() {}
  }
  let api;
  const index = new Node('span'), label = new Node('span');
  const button = new Node('button'); button['#workspace-index'] = index; button['#workspace-name'] = label;
  const documentElement = new Node('html');
  const document = { body: new Node('body'), documentElement, createElement: tag => new Node(tag),
    createDocumentFragment: () => new Node('fragment'), querySelector() { return null; },
    querySelectorAll() { return []; }, addEventListener() {} };
  const code = fs.readFileSync(path.join(__dirname, '../lib/client.js'), 'utf8')
    .replace("return { inject: ['slots'", "return { createAcceptedMotionController, updateWorkspaceHeader, inject: ['slots'");
  const raf = [];
  vm.runInNewContext(code, { Element: Node, AbortController, document,
    MutationObserver: class { observe() {} disconnect() {} },
    getComputedStyle: node => node.style, performance: { now: () => 0 },
    requestAnimationFrame: fn => { raf.push(fn); return raf.length; }, cancelAnimationFrame() {},
    setTimeout: () => 1, clearTimeout() {},
    window: { __ModuleLoader__: { load: module => { api = module.factory(() => ({ createElement() {} })); } } } });
  let motion='off';
  const controller = api.createAcceptedMotionController(() => motion);
  controller.calibrateWorkspace(button, 3, 'Alpha');
  assert.equal(index.dataset.ordinal, '3');
  assert.equal(label.textContent, 'Alpha');
  assert.equal(paints.length, 1, 'motion off still paints the new ordinal');
  controller.calibrateWorkspace(button, 3, 'Alpha');
  assert.equal(paints.length, 1, 'an unchanged ordinal is not repainted');
  controller.calibrateWorkspace(button, 4, 'Beta');
  assert.equal(paints.length, 2);
  assert.equal(label.textContent, 'Beta');
  motion='full';documentElement.dataset.acidChrome='marathon';
  const frame = () => { for (const fn of raf.splice(0)) fn(); };
  const go = (ordinal,name) => api.updateWorkspaceHeader(button,ordinal,name,motion);
  await go(5,'Gamma');frame();await go(4,'Beta');frame();frame();
  assert.equal(label.textContent,'Beta');assert.equal(paints.length,2);
  await go(5,'Gamma');frame();await go(5,'Gamma');frame();
  assert.equal(label.textContent,'Gamma','unrelated renders do not delay the flip');
  await go(7,'Delta');await go(8,'Omega');frame();frame();
  assert.equal(index.dataset.ordinal,'8');assert.equal(paints.length,4);
  await go(6,'Theta');controller.cancel();frame();frame();
  assert.equal(label.textContent,'Theta','visibility cancellation commits the selection');
  assert.equal(paints.length,5);
  controller.dispose();
});
