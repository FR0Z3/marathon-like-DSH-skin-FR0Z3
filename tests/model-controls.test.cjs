const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
let api;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../lib/client.js'), 'utf8'), {
  window: { __ModuleLoader__: { load: mod => { api = mod.factory(() => ({ createElement: (type, props) => ({type, props}) })); } } }
});
const normalize = value => JSON.parse(JSON.stringify(value));
const base = () => ({ current:{provider:'p',model:'m'}, groups:[{id:'p',name:'Provider',models:[{id:'m',name:'Model',reasoning:{defaultEffort:'high',efforts:[{id:'high',name:'High'},{id:'max',name:'Max'}]}}]}], pending:null });

test('advertised ids and provider default determine the slider; no extra tiers are invented', () => {
  const state=base(), view=api.modelControlSnapshot(state);
  assert.deepEqual(normalize(view.levels),[{id:'high',name:'High'},{id:'max',name:'Max'}]);
  assert.equal(view.index,0);assert.equal(view.max,false);
  state.current.reasoningEffort='max';const max=api.modelControlSnapshot(state);
  assert.equal(max.index,1);assert.equal(max.max,true);
  assert.deepEqual(normalize(api.effortSelection(state.current,max.levels[0])),{provider:'p',model:'m',reasoningEffort:'high'});
});
test('provider default is omitted on the wire and a model without reasoning has no slider', () => {
  const state=base();delete state.groups[0].models[0].reasoning.defaultEffort;
  const view=api.modelControlSnapshot(state);
  assert.equal(view.index,0);assert.equal(view.levels[0].id,undefined);
  assert.deepEqual(normalize(api.effortSelection(state.current,view.levels[0])),{provider:'p',model:'m'});
  delete state.groups[0].models[0].reasoning;
  assert.equal(api.modelControlSnapshot(state).levels.length,0);
});
test('unavailable providers and stale efforts retain durable values without silently changing them', () => {
  const state=base();state.current.reasoningEffort='legacy';
  assert.equal(api.modelControlSnapshot(state).index,-1);
  assert.equal(state.current.reasoningEffort,'legacy');
  state.groups=[];state.retainedEffort='Legacy';const view=api.modelControlSnapshot(state);
  assert.equal(view.effortLabel,'Legacy');assert.equal(view.levels.length,0);
  assert.equal(api.effortSelection(null,{id:'max'}),undefined);
});
test('popover remains within the usable viewport on a narrow, short window', () => {
  const position=api.modelPopoverPlacement({top:400,bottom:432,right:306},{height:480},{width:320,height:600},136);
  assert.equal(position.width,296);assert.ok(position.left>=12);assert.ok(position.left+position.width<=308);
  assert.ok(position.top>=136);assert.ok(position.top+position.maxHeight<=600);
});
test('the model slot declares the options child slot so plugin rows keep an outlet', () => {
  // The host only hands a component its renderSlot when the registration declares that child
  // slot. Without the declaration, plugins bound to conversation.input.model.options (the
  // agent-team switch, for instance) register successfully but never render.
  const registered = [];
  const scope = { slots: {
    inject: (_name, factory) => factory(),
    register: (options, Component) => { registered.push({ options, Component }); return () => {}; }
  } };
  api.installCoreControls({ inject: (_deps, factory) => factory(scope) }, () => ({}));
  assert.equal(registered.length, 1);
  assert.equal(registered[0].options.name, 'conversation.input.model');
  assert.deepEqual(normalize(registered[0].options.children), { 'conversation.input.model.options': { kind: 'list', scope: 'session' }, 'conversation.input.model.pane': { kind: 'keyed', scope: 'session' } });
});

for (const install of [api.installModelControls, api.installCoreControls]) {
  test(`${install.name}: no unused remote dependencies, subagent actions still gated`, async () => {
    const calls = [], registered = [];
    const directory = { store: {}, load: async () => calls.push('load'), select: async choice => calls.push(choice) };
    const services = { modelDirectories: { directoryFor: () => directory }, sessions: {}, slots: {
      inject: (_name, build) => build(), register: options => registered.push(options)
    } };
    install({ inject(deps, factory) {
      if (deps.every(name => Object.hasOwn(services, name))) factory(services);
    } }, () => ({}));
    assert.equal(registered.length, 1);
    const main = registered[0].inject('main');
    assert.equal(main.available, true);
    assert.equal(main.directory, directory.store);
    main.load(); await main.select('chosen');
    services.sessions.subagentAddress = id => id === 'child' ? { mode: 'readonly' } : undefined;
    const child = registered[0].inject('child');
    assert.equal(child.available, false);
    child.load(); await child.select('blocked');
    assert.deepEqual(calls, ['load', 'chosen']);
  });

  for (const hasSpec of [true, false]) test(`${install.name} native-first: keep the team outlet and mount beside it (spec: ${hasSpec})`, () => {
    const child = 'conversation.input.model.options', native = { kind: 'list', scope: 'session' };
    const seats = new Map([['conversation.input.model', 'native'], [child, 'agent-team']]);
    let dispose;
    const slots = {
      inject: (_key, build) => (dispose = build()),
      spec: hasSpec ? key => key === child ? native : undefined : undefined,
      register(options, Component) {
        if (options.children?.[child]) throw Error(`slot "${child}" is already declared`);
        assert.equal(seats.has(options.name), false);
        seats.set(options.name, { options, Component });
        return () => seats.delete(options.name);
      }
    };
    install({ inject: (_deps, factory) => factory({ slots }) }, () => ({}));
    const panel = seats.get('conversation.input.right');
    assert.equal(panel.options.id, 'industrial.model-controls');
    assert.equal(typeof panel.options.inject, 'function');
    const live = { useSession: read => read({ removed: false }), available: true };
    assert.equal(typeof panel.Component(live).type, 'function');
    assert.equal(panel.Component({ ...live, available: false }), null);
    assert.equal(panel.Component({ useSession: read => read({ removed: true }), available: true }), null);
    dispose();
    assert.deepEqual([...seats.values()], ['native', 'agent-team']);
  });

  test(`${install.name}: unrelated registration errors are not treated as duplicate options`, () => {
    const slots = { inject: (_name, build) => build(), register: () => { throw Error('invalid scope'); } };
    assert.throws(() => install({ inject: (_deps, factory) => factory({ slots }) }, () => ({})), /invalid scope/);
  });
}

test('the model slot provides a stable cold-start snapshot and switches to the live directory once available', () => {
  const reachedStore = Symbol('store read');
  let bundle, props, Component, directory, observed;
  const react = {
    createElement() {},
    useSyncExternalStore(subscribe, getSnapshot) {
      assert.equal(typeof subscribe(() => {}), 'function');
      observed = getSnapshot();
      assert.equal(getSnapshot(), observed, 'unchanged stores must return the same snapshot object');
      throw reachedStore;
    }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../lib/client.js'), 'utf8'), {
    window: { __ModuleLoader__: { load: mod => { bundle = mod.factory(() => react); } } }
  });
  const scope = { slots: {
    inject: (_name, factory) => factory(),
    register: (options, component) => { props = options.inject; Component = component; }
  }, modelDirectories: { directoryFor: () => directory }, sessions: { subagentAddress: () => undefined } };
  bundle.installCoreControls({ inject: (_deps, factory) => factory(scope) }, () => ({}));
  const cold = props('session');
  assert.equal(cold.available, false);
  assert.throws(() => Component(cold), error => error === reachedStore);
  const fallback = observed;
  assert.equal(fallback.groups.length, 0);
  assert.throws(() => Component(props('session')), error => error === reachedStore);
  assert.equal(observed, fallback);

  const live = base();
  directory = { store: { subscribe: () => () => {}, getSnapshot: () => live } };
  assert.equal(props('session').available, true);
  assert.throws(() => Component(props('session')), error => error === reachedStore);
  assert.equal(observed, live);
});

test('the CORE controller removes its scroll listener on dispose', () => {
  const src = fs.readFileSync(path.join(__dirname, '../lib/client.js'), 'utf8');
  assert.match(src, /addEventListener\('scroll', onScroll, true\)/);
  assert.match(src, /removeEventListener\('scroll', onScroll, true\)/);
  assert.doesNotMatch(src, /removeEventListener\('scroll', redraw, true\)/);
});

function panelHarness(mode='classic') {
  const code = fs.readFileSync(path.join(__dirname, '../lib/client.js'), 'utf8')
    .replace("return { inject: ['slots'", "return { IndustrialModelControls, CorePanel, ModelPanelHost, inject: ['slots'");
  let api, cursor = 0, hooks = [], effects = [];
  const docListeners = new Map(), bodyAppended = [];
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat() }),
    useState: initial => { const i = cursor++; if (!hooks[i]) hooks[i] = { value: initial }; return [hooks[i].value, v => (hooks[i].value = v)]; },
    useRef: initial => { const i = cursor++; return (hooks[i] ||= { current: initial }); },
    useMemo: fn => fn(), useId: () => 'qa',
    useSyncExternalStore: (_s, get) => get(),
    useEffect: (fn, deps) => { const i = cursor++, old = hooks[i]; if (!old || deps.some((d, j) => d !== old.dependencies[j])) { hooks[i] = { dependencies: deps, cleanup: old?.cleanup }; effects.push(() => { if (typeof hooks[i].cleanup === 'function') hooks[i].cleanup(); hooks[i].cleanup = fn(); }); } },
    useLayoutEffect: (fn, deps) => { const i = cursor++, old = hooks[i]; if (!old || deps.some((d, j) => d !== old.dependencies[j])) { hooks[i] = { dependencies: deps, cleanup: old?.cleanup }; effects.push(() => { if (typeof hooks[i].cleanup === 'function') hooks[i].cleanup(); hooks[i].cleanup = fn(); }); } },
  };
  const el = () => ({ style: { setProperty() {}, removeProperty() {} }, dataset: {}, classList: { contains: () => false, add() {}, remove() {} },
    children: [], append() {}, prepend() {}, remove() {}, setAttribute() {}, removeAttribute() {}, getAttribute: () => null,
    addEventListener() {}, removeEventListener() {}, focus() {}, contains: () => false, querySelector: () => null, querySelectorAll: () => [],
    closest: () => null, matches: () => false, getBoundingClientRect: () => ({ width: 400, height: 300, left: 0, top: 0, right: 400, bottom: 300 }),
    animate: () => ({ finished: Promise.resolve(), cancel() {} }) });
  const body = el();
  body.append = (...nodes) => bodyAppended.push(...nodes);
  const document = { documentElement: Object.assign(el(), { dataset: {acidModelList:'flat',acidEffortPanel:mode} }), body, querySelector: () => null, querySelectorAll: () => [], addEventListener(type, fn) { if (!docListeners.has(type)) docListeners.set(type, new Set()); docListeners.get(type).add(fn); }, removeEventListener(type, fn) { docListeners.get(type)?.delete(fn); }, createElement: el, activeElement: null };
  vm.runInNewContext(code, {
    window: { innerWidth: 1200, innerHeight: 800, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), __ModuleLoader__: { load: m => { api = m.factory(n => (n === 'react' ? React : { createPortal: x => x })); } } },
    document,
    localStorage: { getItem: () => null, setItem() {} },
    performance: { now: () => 0 },
    getComputedStyle: () => ({ position: 'relative', getPropertyValue: () => '', display: 'block' }),
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame: () => 0, cancelAnimationFrame() {}, setTimeout: () => 0, clearTimeout() {},
    ResizeObserver: class { observe() {} disconnect() {} }, devicePixelRatio: 1,
  });
  let selectImpl = async () => ({ ok: true });
  const props = { locked: false, available: true, directory: undefined, load() {}, t: key => key,
    useAppearance: () => ({ mode: 'day', effortPanel: mode, effectiveMotion: 'full', modelList: 'flat', providerStripe: 'auto', providerColors: {}, palettes: api.DEFAULT_PALETTES }), async select(selection) { props.selected = selection; return selectImpl(selection); } };
  const find = (node, predicate) => { if (!node || typeof node !== 'object') return undefined; if (predicate(node)) return node; for (const child of node.children || []) { const hit = find(child, predicate); if (hit) return hit; } };
  const render = () => { cursor = 0; return (mode==='classic'?api.IndustrialModelControls:api.CorePanel)(props); };
  const flush = () => { for (const fn of effects.splice(0)) fn(); };
  const host = () => { cursor = 0; return api.ModelPanelHost(props); };
  const setMode = next => { mode = next; };
  return {render,flush,find,props,el,host,setMode,api,docListeners,bodyAppended,document,setSelect(fn) { selectImpl = fn; }};
}

test('opening the panel with no directory keeps the custom control instead of throwing', () => {
  const {render,flush,find} = panelHarness();
  render();flush();
  const again = render();
  const trigger = find(again, node => String(node.props?.className || '').includes('acid-model-trigger'));
  assert.ok(trigger, 'the custom trigger must render without a directory');
  trigger.props.onClick({ currentTarget: { focus() {} } });
  const open = render();flush();
  assert.ok(find(open, node => String(node.props?.className || '').includes('acid-model-popover')), 'the popover must open without a directory');
});

function openPanel(mode,reasoning,chip='model') {
  const r=panelHarness(mode),model={id:'m',name:'Current'};
  if(reasoning)model.reasoning={defaultEffort:'low',efforts:[{id:'low',name:'Low'},{id:'max',name:'Max'}]};
  const state={current:{provider:'p',model:'m'},groups:[{id:'z',name:'Z',models:[{id:'m',name:'First'}]},
    {id:'p',name:'P',models:[{id:'a',name:'Second'},model]}],status:'ready',pending:null,failures:[]};
  r.props.directory={getSnapshot:()=>state};
  r.props.renderSlot=key=>({type:'slot',props:{key}});
  r.render();r.flush();
  const trigger=r.find(r.render(),n=>n.props.className===`acid-${chip}-trigger`);
  trigger.props.onClick({currentTarget:r.el()});
  return r;
}
for(const mode of ['classic','core-split','core','terminal'])test(`${mode}: flat pins just the selected pair and the team slot always has an entrance`,()=>{
  const slot=n=>n.props.key==='conversation.input.model.options';
  for(const levels of [false,true]){
    const {render,find,props}=openPanel(mode,levels),panel=render();
    assert.equal(find(panel,n=>n.props.className==='acid-model-trigger').props['aria-expanded'],true);
    if(levels&&mode!=='terminal')assert.equal(find(panel,n=>n.props.className==='acid-effort-trigger').props['aria-expanded'],false);
    if(mode==='terminal')assert.equal(find(panel,n=>n.props.className==='acid-effort-trigger'),undefined,'the field terminal has one trigger');
    assert.equal(!!find(panel,slot),!levels||mode==='core'||mode==='terminal');
    props.renderSlot=()=>null;
    assert.equal(find(render(),n=>n.children?.includes('models.team')),undefined,'no empty team heading');
    const list=find(panel,n=>n.props.role==='listbox');
    const rows=list.children.filter(Boolean);
    assert.deepEqual(rows.map(n=>n.props.key),['["p","m"]','["z","m"]','["p","a"]']);
  }
  if(mode==='terminal'){
    // The field terminal has one trigger for model, effort and agent-team; both the model list and team slot live in it.
    const terminal=openPanel(mode,true,'model');let slots=0;
    terminal.props.renderSlot=(key,props)=>{slots++;return {type:'slot',props:{...props,key}};};
    const panel=terminal.render(),team=terminal.find(panel,slot);
    assert.equal(terminal.find(panel,n=>n.props.className==='acid-effort-trigger'),undefined,'one trigger in terminal mode');
    assert.equal(terminal.find(panel,n=>n.props.className==='acid-model-trigger').props['aria-expanded'],true);
    assert.equal(terminal.find(panel,n=>n.props.role==='dialog').props['aria-label'],'models.title');
    assert.equal(terminal.find(panel,n=>n.children?.includes('models.effortTitle')),undefined);
    assert.ok(slots>=1&&team.props.locked===false);
    team.props.reportFailure('retry');assert.ok(terminal.find(terminal.render(),n=>n.props.role==='alert'));
    team.props.dismiss();assert.equal(terminal.find(terminal.render(),slot),undefined);
  }else{
  const effort=openPanel(mode,true,'effort');let slots=0;
  effort.props.renderSlot=(key,props)=>{slots++;return {type:'slot',props:{...props,key}};};
  const panel=effort.render(),team=effort.find(panel,slot);
  assert.equal(slots,1);assert.equal(team.props.locked,false);
  const trigger=effort.find(panel,n=>n.props.className==='acid-effort-trigger');
  assert.equal(trigger.props.title,'models.effortTitle');assert.equal(trigger.props['aria-expanded'],true);
  assert.equal(effort.find(panel,n=>n.props.className==='acid-model-trigger').props['aria-expanded'],false);
  assert.equal(effort.find(panel,n=>n.props.role==='dialog').props['aria-label'],'models.effortTitle');
  team.props.reportFailure('retry');assert.ok(effort.find(effort.render(),n=>n.props.role==='alert'));
  team.props.dismiss();assert.equal(effort.find(effort.render(),slot),undefined);
  }
});

test('the effort-panel setting switches the registered layout at runtime',()=>{
  const r=panelHarness('classic');
  let tree=r.host();
  assert.equal(tree.type.name,'IndustrialModelControls');
  r.setMode('core-split');tree=r.host();
  assert.equal(tree.type.name,'CorePanel');
  assert.equal(tree.props.layoutMode,'core-split');
  r.setMode('core');tree=r.host();
  assert.equal(tree.type.name,'CorePanel');
  assert.equal(tree.props.layoutMode,'core');
  r.setMode('terminal');tree=r.host();
  assert.equal(tree.type.name,'CorePanel');
  assert.equal(tree.props.layoutMode,'terminal');
  r.setMode('native');tree=r.host();
  assert.equal(tree.type.name,'CorePanel','native keeps the last skin layout mounted until a restart');
  assert.equal(tree.props.layoutMode,'terminal');
  r.setMode('classic');tree=r.host();
  assert.equal(tree.type.name,'IndustrialModelControls','returning to a skin layout switches immediately');
});

test('CORE trusts the layout given by the registered wrapper even when the live preference says native',()=>{
  const r=panelHarness('native'),state=base();
  r.props.directory={getSnapshot:()=>state};
  const tree=r.api.CorePanel({...r.props,layoutMode:'terminal'});
  assert.ok(r.find(tree,n=>n.props.className==='acid-model-trigger'&&n.props['data-terminal']===''));
  assert.equal(r.find(tree,n=>n.props.className==='acid-effort-trigger'),undefined);
});

test('CORE failed saves restore both the range and the controller without replaying MAX',async()=>{
  for(const failure of ['rejected','thrown']){
    const {render,find,props}=openPanel('core-split',true,'effort');
    props.select=async()=>{if(failure==='thrown')throw Error('offline');return {ok:false,error:{code:'session/writer-held'}};};
    const tree=render(),calls=[];
    const owner=find(tree,n=>n.props.coreRef);
    owner.props.coreRef.current={land:(i,opt)=>calls.push([i,!!opt?.quiet])};
    const slider=n=>n.props.type==='range';
    find(tree,slider).props.onChange({target:{value:'1'}});
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(calls,[[1,false],[0,true]]);
    assert.equal(find(render(),slider).props.value,0);
    assert.ok(find(render(),n=>n.props.role==='alert'));
  }
});

// ---- field terminal: the footer's two keys are real, including when focus left the panel ----
function terminalOpen(reasoning = true) {
  const r = openPanel('terminal', reasoning);
  r.render(); r.flush();
  const panel = r.find(r.render(), n => n.props.role === 'dialog');
  return { r, panel };
}
function fireDoc(r, event) {
  for (const fn of [...(r.docListeners.get('keydown') || [])]) fn(event);
}
const keyEvent = (key, extra = {}) => ({ key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, isComposing: false, defaultPrevented: false,
  preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...extra });

test('terminal: Enter on the document deploys the shown model and effort, closes, and announces', async () => {
  const { r } = terminalOpen(true);
  r.setSelect(async () => ({ ok: true }));
  const ev = keyEvent('Enter');
  fireDoc(r, ev);
  assert.equal(ev.defaultPrevented, true);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(normalize(r.props.selected), { provider: 'p', model: 'm', reasoningEffort: 'low' });
  const tree = r.render();
  assert.equal(r.find(tree, n => n.props.role === 'dialog'), undefined, 'panel closes after a successful deploy');
  assert.equal(r.bodyAppended.filter(n => n.className === 'acid-term-banner').length, 1, 'deployment banner is announced');
});

test('terminal: Enter deploys the current selection even without a reasoning block', async () => {
  const { r } = terminalOpen(false);
  r.setSelect(async () => ({ ok: true }));
  fireDoc(r, keyEvent('Enter'));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(normalize(r.props.selected), { provider: 'p', model: 'm' });
});

test('terminal: a failed deploy keeps the panel open and reports the error', async () => {
  const { r } = terminalOpen(true);
  r.setSelect(async () => ({ ok: false, error: { code: 'offline', message: 'no route' } }));
  fireDoc(r, keyEvent('Enter'));
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(r.find(r.render(), n => n.props.role === 'alert'));
  assert.ok(r.find(r.render(), n => n.props.role === 'dialog'), 'panel stays open on failure');
});

test('terminal: modified Enter, IME composition and pending saves never deploy', async () => {
  const { r } = terminalOpen(true);
  let calls = 0; r.setSelect(async () => { calls++; return { ok: true }; });
  for (const extra of [{ shiftKey: true }, { ctrlKey: true }, { altKey: true }, { metaKey: true }, { isComposing: true }]) {
    const ev = keyEvent('Enter', extra); fireDoc(r, ev); assert.equal(ev.defaultPrevented, false);
  }
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls, 0);
  assert.ok(r.find(r.render(), n => n.props.role === 'dialog'));
});

test('terminal: Enter leaves native activation to focused controls instead of double-firing', () => {
  const { r } = terminalOpen(true);
  const controls = [
    { closest: sel => 'button', matches: () => false },
    { closest: sel => '[role=option]', matches: () => false },
    { closest: sel => 'button', matches: () => true },
    { closest: () => null, matches: sel => sel.startsWith('input') },
  ];
  for (const target of controls) {
    const ev = keyEvent('Enter', { target }); fireDoc(r, ev); assert.equal(ev.defaultPrevented, false, 'native control owns Enter');
  }
  const search = { closest: () => null, matches: () => false };
  const ev = keyEvent('Enter', { target: search }); fireDoc(r, ev); assert.equal(ev.defaultPrevented, true, 'the search field still deploys');
});

test('terminal: document Escape closes the panel after focus falls to <body>', async () => {
  const { r } = terminalOpen(true);
  const ev = keyEvent('Escape');
  fireDoc(r, ev);
  assert.equal(ev.defaultPrevented, true);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(r.find(r.render(), n => n.props.role === 'dialog'), undefined);
});

test('terminal: the document listener only runs while the panel is open', () => {
  const r = panelHarness('terminal');
  r.render(); r.flush();
  assert.equal(r.docListeners.get('keydown')?.size ?? 0, 0);
});

test('terminal: plugin rows and their panes read the terminal palette instead of host day ink', () => {
  const css = fs.readFileSync(path.join(__dirname, '../src/model-controls.css'), 'utf8');
  const bundle = fs.readFileSync(path.join(__dirname, '../lib/client.js'), 'utf8');
  for (const marker of [
    '--dsw-alias-label-primary:#E8ECF2', '--dsw-alias-label-secondary:#AEB6C6',
    '.acid-model-popover[data-device=terminal] .acid-model-team [data-slot] button[role=menuitem]',
    'button[role=menuitemradio][aria-checked=true]', 'button[role=switch][aria-checked=true]',
  ]) assert.ok(css.includes(marker), marker);
  assert.ok(bundle.includes('--dsw-alias-label-primary:#E8ECF2'), 'the built bundle carries the terminal palette rule');
});

test('the native model key folds beside the skin controls with and without the 0.4.0-rc.1 wrapper', () => {
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/model-controls.css'), 'utf8');
  const outlet = '[data-slot="conversation.input.model"]';
  assert.ok(css.includes(`:has(.acid-model-controls) + :is(${outlet},:has(>${outlet})){--dsh-composer-model-text-display:none`));
  const disabled = `${outlet} button[aria-haspopup=menu]:disabled`;
  assert.ok(css.includes(`:has(+ ${disabled},+ * > ${disabled}) .acid-model-controls{display:none!important}`));
});
