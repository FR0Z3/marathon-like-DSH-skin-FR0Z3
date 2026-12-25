const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function harness(options = {}) {
  const styles = new Set(), attributes = new Map([['data-unrelated', 'preserve']]);
  const properties = new Map([['--acid-header-max', '180px']]);
  const disposers = [], slots = new Map(), layers = new Map(), events = new Map(), storageEvents = new Set();
  const windowEvents = new Map([['storage', storageEvents]]);
  const storage = new Map(Object.entries(options.storage || {}));
  let nativeScheme = options.nativeScheme || 'light';
  let nativeGrouping = options.nativeGrouping || 'workspace';
  let exports, stylesheetReads = 0;
  const observers = [];
  const html = {
    getAttribute: key => attributes.get(key) ?? null,
    setAttribute: (key, value) => attributes.set(key, value),
    removeAttribute: key => attributes.delete(key),
    style: { getPropertyValue: key => properties.get(key) ?? '', getPropertyPriority: () => '', setProperty: (key, value) => properties.set(key, value), removeProperty: key => properties.delete(key) }
  };
  const bodies=new Set();
  const makeNode=()=>({dataset:{},style:{},classList:{add(){},remove(){}},setAttribute(){},querySelectorAll(){return []},remove(){styles.delete(this);bodies.delete(this)}});
  const context = vm.createContext({
    Element: class Element {},AbortController,MutationObserver:class{constructor(callback){observers.push(callback);}observe(){}disconnect(){}},setTimeout,clearTimeout,innerHeight:1000,
    ...options.clock,
    window: { addEventListener: (name, fn) => { if (!windowEvents.has(name)) windowEvents.set(name, new Set()); windowEvents.get(name).add(fn); }, removeEventListener: (name, fn) => windowEvents.get(name)?.delete(fn), __ModuleLoader__: { load: declaration => { exports = declaration.factory(() => ({ createElement: (...args) => args, useState: value => [value, () => {}], useMemo: fn => fn(), useEffect: () => {}, useLayoutEffect: options.useLayoutEffect ?? (() => {}), useRef: current => ({ current }), useId: () => ':acid:', useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot() })); } } },
    document: { documentElement: html, head: { appendChild: node => styles.add(node) },body:{append:node=>bodies.add(node)},addEventListener(){},removeEventListener(){},querySelectorAll(selector){if(selector==='style'){stylesheetReads++;return options.sheets??[];}return [];},querySelector(){return null},createElement:makeNode },
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) }
  });
  const code=fs.readFileSync(path.join(root,'lib/client.js'),'utf8');
  const extra=options.lab?'ContractPanel, dpskModePicker, WorkspaceMark, workspaceMarks, houseKey, materialDirection, houseShutter, ':'';
  vm.runInContext(code.replace("return { inject: ['slots'", `return { ${extra}currentMapping, moduleSelector, authored, structural, inject: ['slots'`), context);
  // Enable film scheduling only after mount, so unrelated controllers stay on the existing test clock.
  const enableFilms = () => {
    const create = context.document.createElement, frames = new Set();
    context.document.createElement = tag => ({...create(tag), append(){}, addEventListener(){}, removeEventListener(){}, getContext:()=>({})});
    Object.assign(context, {Path2D:class {}, innerWidth:1280, devicePixelRatio:1,
      addEventListener:context.window.addEventListener, removeEventListener:context.window.removeEventListener,
      requestAnimationFrame:fn=>{frames.add(fn);return fn;}, cancelAnimationFrame:fn=>frames.delete(fn)});
    return {frames, overlays:()=>[...bodies].filter(el=>el.className==='acid-link'),
      skip(){for(const listener of windowEvents.get('keydown')??[])listener({key:'Escape',preventDefault(){},stopPropagation(){}});}};
  };
  const ctx = {
    uiWorkspace: { view: { setGroupBy: mode => { nativeGrouping = mode; } } },
    inject: (_names, fn) => ctx.effect(() => fn(ctx)),
    effect: fn => { const dispose = fn(); if (typeof dispose === 'function') disposers.push(dispose); return dispose; },
    locale: { register: () => () => {} },
    on: (name, fn) => { events.set(name, fn); disposers.push(() => events.delete(name)); },
    slots: { inject: (_name, fn) => ctx.effect(fn), register: (options, Component) => { slots.set(options.id, { options, Component }); return () => slots.delete(options.id); } },
    theme: { getTheme: () => ({ active: { colorScheme: nativeScheme } }), overrideTokens: (source, tokens) => { const layer = { tokens }; layers.set(source, layer); events.get('theme/change')?.({ active: { colorScheme: nativeScheme } }); return () => { if (layers.get(source) === layer) layers.delete(source); }; } }
  };
  return { exports, ctx, html, styles, observers, enableFilms, stylesheetReads: () => stylesheetReads, attributes, properties, slots, layers, storage, events, storageEvents, windowEvents, getGrouping: () => nativeGrouping, changeTheme: value => { nativeScheme = value; events.get('theme/change')?.({ active: { colorScheme: value } }); }, notifyStorage: key => { for (const fn of storageEvents) fn({ key }); }, dispose: () => disposers.reverse().forEach(fn => fn()) };
}

test('mount and withdraw only owned visuals, preserving another plugin and prior root state', () => {
  const runtime = harness();
  const unrelated = { dataset: { plugin: 'other-plugin' } };
  runtime.styles.add(unrelated);
  runtime.exports.apply(runtime.ctx, {});
  assert.equal(runtime.styles.size, 3); // unrelated + resolved rules + palette variables
  assert.equal(runtime.slots.size, 8);
  assert.ok(runtime.slots.has('industrial.marathon'));
  // The bundle's own row on the Plugins page: motion and canvas, not host config.
  assert.ok(runtime.slots.has('industrial.acid.config'));
  assert.equal(runtime.attributes.get('data-industrial-canvas'), 'paper');
  assert.equal(runtime.attributes.get('data-acid-chrome'), 'marathon');
  assert.equal(runtime.layers.size, 1);
  runtime.dispose();
  assert.equal(runtime.attributes.has('data-acid-chrome'), false);
  assert.deepEqual([...runtime.styles], [unrelated]);
  assert.equal(runtime.slots.size, 0);
  assert.equal(runtime.layers.size, 0);
  assert.equal(runtime.events.size, 0);
  assert.equal(runtime.storageEvents.size, 0);
  assert.ok([...runtime.windowEvents.values()].every(listeners => listeners.size === 0));
  assert.equal(runtime.attributes.has('data-industrial-mode'), false);
  assert.equal(runtime.attributes.has('data-industrial-acid'), false);
  assert.equal(runtime.attributes.has('data-industrial-shell'), false);
  assert.equal(runtime.attributes.has('data-industrial-motion'), false);
  assert.equal(runtime.attributes.get('data-unrelated'), 'preserve');
  assert.equal(runtime.properties.get('--acid-header-max'), '180px');
});

test('day, night and adaptive token layers preserve semantic status and user preference ownership', () => {
  const { exports } = harness();
  const paper = exports.tokenOverrides('paper'), night = exports.tokenOverrides('night'), adaptive = exports.tokenOverrides('adaptive');
  for (const pair of Object.values(paper)) assert.equal(pair.light, pair.dark);
  for (const pair of Object.values(night)) assert.equal(pair.light, pair.dark);
  assert.notEqual(paper['--dsw-alias-bg-base'].light, night['--dsw-alias-bg-base'].light);
  assert.notEqual(adaptive['--dsw-alias-bg-base'].light, adaptive['--dsw-alias-bg-base'].dark);
  for (const tokens of [paper, night, adaptive]) {
    for (const pair of Object.values(tokens)) { assert.equal(typeof pair.light, 'string'); assert.equal(typeof pair.dark, 'string'); }
    for (const kind of ['error', 'success', 'warn']) assert.equal(tokens[`--dsw-alias-state-${kind}-primary`], undefined);
  }
});


test('native and skin appearance combinations always keep user-message bubbles readable', () => {
  const cases = [
    ['paper', 'light', 'day'], ['paper', 'dark', 'day'],
    ['night', 'light', 'night'], ['night', 'dark', 'night'],
    ['adaptive', 'light', 'day'], ['adaptive', 'dark', 'night']
  ];
  for (const [canvas, nativeScheme, expectedMode] of cases) {
    const runtime = harness({ nativeScheme, storage: { 'dsh-industrial-acid-skin:canvas': canvas } });
    runtime.exports.apply(runtime.ctx);
    assert.equal(runtime.attributes.get('data-industrial-mode'), expectedMode);
    const scheme = runtime.exports.makeScheme(expectedMode, runtime.exports.DEFAULT_PALETTES[expectedMode]);
    const tokens = [...runtime.layers.values()][0].tokens;
    const schemeKey = nativeScheme === 'dark' ? 'dark' : 'light';
    for (const name of ['--dsw-specific-bubble', '--dsw-specific-bubble-highlight']) {
      assert.equal(tokens[name][schemeKey], scheme.tokens[name], canvas + ' / ' + nativeScheme + ': ' + name);
      assert.ok(runtime.exports.contrast(tokens['--dsw-alias-label-primary'][schemeKey], tokens[name][schemeKey]) >= 4.5,
        canvas + ' / ' + nativeScheme + ': unreadable ' + name);
    }
    runtime.dispose();
  }
});

test('masthead derives actual workspace ordinal, including absence and reordered workspaces', () => {
  const { exports } = harness();
  const items = [{ title: 'Alpha', sessionIds: ['a'] }, { title: 'Beta', sessionIds: ['b'] }];
  const context = exports.workspaceContext(items, 'b');
  assert.equal(context.index, 2); assert.equal(context.title, 'Beta');
  assert.equal(exports.workspaceContext(items, undefined), null);
  assert.equal(exports.workspaceContext(items.reverse(), 'b').index, 1);
  assert.equal(exports.workspaceContext([{ workspaceId: 'x', sessionIds: ['s'] }, { workspaceId: 'y', sessionIds: ['b'] }], 'b', { x: 1, y: 7 }).index, 7);
});

test('native vector spells the exact two names in row reading order', () => {
  const svg = fs.readFileSync(path.join(root, 'assets/masthead.svg'), 'utf8');
  const letters = [...svg.matchAll(/data-harness-letter="([A-Z])" x="(\d+)" y="(\d+)"/g)];
  assert.equal(letters.map(row => row[1]).join(''), 'HARNESS');
  for (let i = 1; i < letters.length; i++) assert.ok(Number(letters[i][3]) > Number(letters[i-1][3]) || (letters[i][3] === letters[i-1][3] && Number(letters[i][2]) > Number(letters[i-1][2])));
  assert.equal([...svg.matchAll(/data-letter="([A-Z])"/g)].map(row => row[1]).join(''), 'DEEPSEEK');
});

test('workspace numbering crosses decimal boundaries and caps 1000 at 999 plus', () => {
  const {formatWorkspaceIndex:format}=harness().exports;
  for(const [value,expected] of [[1,'001'],[9,'009'],[10,'010'],[99,'099'],[100,'100'],[999,'999'],[1000,'999＋'],[1001,'999＋'],[Number.MAX_SAFE_INTEGER,'999＋']])assert.equal(format(value),expected);
  for(const invalid of [0,-1,1.5,NaN,Infinity,'1',Number.MAX_SAFE_INTEGER+1])assert.throws(()=>format(invalid),/positive safe integer/);
});

test('the sound level is a saved setting, follows other windows, and an old yellow standby turns Marathon green', () => {
  const key='dsh-industrial-acid-skin:sound',palettes='dsh-industrial-acid-skin:palettes';
  const old={day:{accent:'#D5FF00',attention:'#ABC123',signal:'#5234EC',surface:'#F0F1E8',text:'#111511'},night:{accent:'#FF953D',signal:'#7957FF',surface:'#0C100F',text:'#EDEFE7'}};
  const runtime=harness({storage:{[key]:'quiet',[palettes]:JSON.stringify(old)}});runtime.exports.apply(runtime.ctx,{});
  const appearance=()=>runtime.slots.get('industrial.masthead').Component({})[1].useAppearance();
  assert.equal(appearance().sound,'quiet');
  assert.equal(appearance().palettes.day.accent,'#C1FE04','the old default moves to Marathon green');
  assert.equal(appearance().palettes.day.attention,'#ABC123','the fork attention colour survives standby migration');
  assert.equal(appearance().palettes.night.accent,'#FF953D','a colour the user picked stays');
  const mint=harness({storage:{[palettes]:JSON.stringify({...old,day:{...old.day,accent:'#3DFF7F'}})}});mint.exports.apply(mint.ctx,{});
  assert.equal(mint.slots.get('industrial.masthead').Component({})[1].useAppearance().palettes.day.accent,'#C1FE04','the first, paler green moves too');mint.dispose();
  const neon=harness({storage:{[palettes]:JSON.stringify({...old,day:{...old.day,accent:'#00FF55'}})}});neon.exports.apply(neon.ctx,{});
  assert.equal(neon.slots.get('industrial.masthead').Component({})[1].useAppearance().palettes.day.accent,'#C1FE04','and the second');neon.dispose();
  runtime.storage.set(key,'off');runtime.notifyStorage(key);
  assert.equal(appearance().sound,'off');
  runtime.storage.set(key,'loud');runtime.notifyStorage(key);
  assert.equal(appearance().sound,'full');
  runtime.dispose();
});

test('motion preference updates and restores only owned markers on withdrawal', () => {
  const key='dsh-industrial-acid-skin:motion';const runtime=harness({storage:{[key]:'quiet'}});
  runtime.exports.apply(runtime.ctx,{});
  assert.equal(runtime.attributes.get('data-industrial-shell'),'planar-v2');
  assert.equal(runtime.attributes.get('data-industrial-motion'),'quiet');
  runtime.storage.set(key,'off');runtime.notifyStorage(key);
  assert.equal(runtime.attributes.get('data-industrial-motion'),'off');
  runtime.storage.set(key,'invalid');runtime.notifyStorage(key);
  assert.equal(runtime.attributes.get('data-industrial-motion'),'full');
  runtime.dispose();assert.equal(runtime.attributes.has('data-industrial-shell'),false);
  assert.equal(runtime.attributes.has('data-industrial-motion'),false);
});

test('Host rejects invalid options before applying any effects', async () => {
  const host = await import('../index.js');
  const ctx = { inject: () => assert.fail('Invalid config must not touch runtime') };
  assert.throws(() => host.apply(ctx, { mastheadHeight: 500 }), /mastheadHeight/);
  assert.throws(() => host.apply(ctx, { canvas: 'neon' }), /canvas/);
  assert.throws(() => host.apply(ctx, { diagnostics: 'true' }), /diagnostics/);
  // The window-control host registers on the same connection seam, so both injects must arrive.
  const validCtx = { inject: names => assert.ok(
    JSON.stringify(names) === JSON.stringify(['connection', 'sessionQuery'])
    || JSON.stringify(names) === JSON.stringify(['connection']),
    `unexpected inject: ${JSON.stringify(names)}`) };
  host.apply(validCtx, { diagnostics: false });
  host.apply(validCtx, { canvas: 'night', diagnostics: false });
});

test('legacy canvas preferences survive and adaptive mode tracks the native scheme without replacing tokens', () => {
  for (const canvas of ['paper', 'night', 'adaptive']) {
    const runtime = harness({ storage: { 'dsh-industrial-acid-skin:canvas': canvas }, nativeScheme: 'light' });
    runtime.exports.apply(runtime.ctx, {});
    assert.equal(runtime.attributes.get('data-industrial-mode'), canvas === 'night' ? 'night' : 'day');
    const layer = [...runtime.layers.values()][0];
    runtime.changeTheme('dark');
    assert.equal(runtime.attributes.get('data-industrial-mode'), canvas === 'paper' ? 'day' : 'night');
    assert.equal([...runtime.layers.values()][0], layer);
    assert.equal(runtime.storage.size, 1);
    runtime.dispose();
  }
});

test('separate palettes restore from storage and malformed data cannot add CSS declarations', () => {
  const key = 'dsh-industrial-acid-skin:palettes';
  const saved = JSON.stringify({ day: { accent: '#ff953d' }, night: { signal: '#8058eb', surface: '#10191f', text: 'red;}body{display:none}' } });
  const runtime = harness({ storage: { [key]: saved, 'dsh-industrial-acid-skin:canvas': 'night' } });
  runtime.exports.apply(runtime.ctx, {});
  const style = [...runtime.styles].map(node => node.textContent).join('\n');
  assert.ok(style.includes('--acid-blue:#8058EB'));
  assert.ok(!style.includes('red;}body'));
  assert.equal([...runtime.layers.values()][0].tokens['--dsw-alias-bg-base'].light, '#10191F');
  runtime.storage.set(key, '{ broken json');
  runtime.notifyStorage(key);
  assert.equal([...runtime.layers.values()][0].tokens['--dsw-alias-bg-base'].light, '#10191F');
  runtime.storage.delete(key); runtime.storage.delete('dsh-industrial-acid-skin:canvas'); runtime.notifyStorage(null);
  assert.equal(runtime.attributes.get('data-industrial-mode'), 'day');
  assert.equal([...runtime.layers.values()][0].tokens['--dsw-alias-bg-base'].light, '#F0F1E8');
  runtime.dispose();
});

test('palette controls update only the active mode and persist across plugin remounts', () => {
  const runtime = harness(); runtime.exports.apply(runtime.ctx, {});
  const render = id => runtime.slots.get(id).Component({ wide: true, t: value => value });
  const treeFind = (tree, predicate) => {
    if (!Array.isArray(tree)) return;
    if (predicate(tree)) return tree;
    for (const child of tree.slice(2)) { const found = treeFind(child, predicate); if (found) return found; }
  };
  treeFind(render('industrial.signature'), n => n[1]?.['data-appearance-option'] === 'night')[1].onClick();
  assert.equal(runtime.attributes.get('data-industrial-mode'), 'night');
  treeFind(render('industrial.canvas'), n => n[1]?.['data-palette-preset'] === 'orange')[1].onClick();
  const saved = JSON.parse(runtime.storage.get('dsh-industrial-acid-skin:palettes'));
  assert.equal(saved.night.accent, '#FF953D'); assert.equal(saved.day.accent, '#C1FE04');
  const paletteVars = [...runtime.styles].map(node => node.textContent).join('\n');
  assert.ok(paletteVars.includes('--acid-palette-surface:' + saved.night.surface));
  assert.ok(paletteVars.includes('--acid-palette-text:' + saved.night.text));
  const next = harness({ storage: Object.fromEntries(runtime.storage) }); next.exports.apply(next.ctx, {});
  assert.equal(next.attributes.get('data-industrial-mode'), 'night');
  assert.ok([...next.styles].map(node => node.textContent).join('\n').includes('--acid-lime:#FF953D'));
  treeFind(render('industrial.canvas'), n => n[1]?.['data-palette-reset'])[1].onClick();
  assert.equal(JSON.parse(runtime.storage.get('dsh-industrial-acid-skin:palettes')).night.accent, '#C1FE04');
  runtime.dispose(); next.dispose();
});

test('mask colors retain the four raw palette values even when reading text requires contrast correction', () => {
  const { exports } = harness();
  for (const palette of [
    { accent: '#C5FA31', signal: '#4255FF', surface: '#11151A', text: '#ECF0E8' },
    { accent: '#123456', signal: '#654321', surface: '#888888', text: '#888888' }
  ]) {
    const scheme = exports.makeScheme('night', palette), v = scheme.variables;
    assert.deepEqual([v['--acid-lime'], v['--acid-blue'], v['--acid-palette-surface'], v['--acid-palette-text']],
      [palette.accent, palette.signal, palette.surface, palette.text]);
    if (palette.text === palette.surface) assert.notEqual(scheme.text, v['--acid-palette-text']);
  }
});

test('default, preset and midtone custom palettes keep text, metadata, links and selected states readable', () => {
  const { exports } = harness();
  function ratio(first, second) {
    const y = hex => { const channels = hex.match(/[a-f0-9]{2}/gi).map(n => parseInt(n, 16) / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4); return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2]; };
    const a = y(first), b = y(second); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  }
  const custom = ['#000000', '#FFFFFF', '#777777', '#747474', '#888888', '#112233', '#C0C030'].map(color => ({ accent: color, signal: color, surface: color, text: color }));
  for (const mode of ['day', 'night']) for (const palette of [...Object.values(exports.PALETTE_PRESETS).map(p => p[mode]), ...custom]) {
    const { tokens: t, variables: v } = exports.makeScheme(mode, palette);
    const backgrounds = ['--dsw-alias-bg-base', '--dsw-alias-bg-layer-1', '--dsw-alias-bg-layer-3', '--dsw-alias-interactive-bg-hover', '--dsw-alias-interactive-bg-hover-solid', '--dsw-specific-bubble', '--dsw-specific-bubble-highlight'];
    for (const fg of ['--dsw-alias-label-primary', '--dsw-alias-label-secondary', '--dsw-alias-label-tertiary', '--dsw-alias-link']) for (const bg of backgrounds) assert.ok(ratio(t[fg], t[bg]) >= 4.5, `${mode} ${palette.surface} ${fg} on ${bg}`);
    for (const [fg, bg] of [['--acid-blue-fore', '--acid-blue'], ['--acid-accent-fore', '--acid-lime'], ['--acid-masthead-fore', '--acid-masthead-bg'], ['--acid-context-fore', '--acid-context-bg'], ['--acid-sidebar-fore', '--acid-sidebar-bg'], ['--acid-sidebar-secondary', '--acid-sidebar-hover'], ['--acid-sidebar-active-fore', '--acid-sidebar-active'], ['--acid-settings-nav-fore', '--acid-settings-nav-hover']]) assert.ok(ratio(v[fg], v[bg]) >= 4.5, `${mode} ${palette.surface} ${fg} on ${bg}`);
  }
});

test('NEXT footer keeps day/night inside the SYS drawer; colours live in the masthead color system', () => {
  const runtime = harness(); runtime.exports.apply(runtime.ctx, {});
  runtime.html.setAttribute('data-acid-sidebar', 'next');
  const tree = runtime.slots.get('industrial.signature').Component({ wide: true, t: value => value });
  const find = (node, predicate) => { if (!Array.isArray(node)) return; if (predicate(node)) return node; for (const child of node.slice(2)) { const found = find(child, predicate); if (found) return found; } };
  const drawer = find(tree, n => n[1]?.className === 'acid-drawer');
  assert.ok(drawer);
  const handle = find(drawer, n => n[1]?.className === 'acid-drawer-handle');
  assert.equal(handle[1]['aria-expanded'], false);
  assert.equal(handle[1]['data-state'], 'idle');
  const body = find(drawer, n => n[1]?.className === 'acid-drawer-body');
  assert.ok(find(body, n => n[1]?.['data-appearance-option'] === 'night'));
  assert.equal(find(body, n => n[1]?.className === 'acid-palette-shortcut'), undefined);
  runtime.dispose();
});

test('workspace style switches immediately, survives remounts and synchronizes without changing palettes or workspace identity', () => {
  const key = 'dsh-industrial-acid-skin:sidebar-style';
  const preserved = { 'dsh-industrial-acid-skin:workspace-order': '["a","b"]', 'dsh-industrial-acid-skin:workspace-identity': '{"v":3,"map":{"a":0,"b":1}}' };
  const runtime = harness({ storage: preserved }); runtime.exports.apply(runtime.ctx, {});
  const find = (tree, predicate) => {
    if (!Array.isArray(tree)) return;
    if (predicate(tree)) return tree;
    for (const child of tree.slice(2)) { const found = find(child, predicate); if (found) return found; }
  };
  const render = (owner, id) => { if (owner.storage.get(key) !== 'classic') owner.html.setAttribute('data-acid-sidebar', 'next'); else owner.html.removeAttribute('data-acid-sidebar'); return owner.slots.get(id).Component({ wide: true, t: value => value }); };
  const selector = () => find(render(runtime, 'industrial.canvas'), node => node[1]?.id === 'acid-sidebar-style');
  const drawer = owner => find(render(owner, 'industrial.signature'), node => node[1]?.className === 'acid-drawer');
  const tokens = JSON.stringify([...runtime.layers.values()][0].tokens);
  assert.equal(selector()[1].value, 'next'); assert.ok(drawer(runtime));
  selector()[1].onChange({ target: { value: 'classic' } });
  assert.equal(runtime.storage.get(key), 'classic'); assert.equal(drawer(runtime), undefined);
  const classic = render(runtime, 'industrial.signature');
  assert.ok(find(classic, node => node[1]?.['data-appearance-option'] === 'night'));
  assert.ok(find(classic, node => node[1]?.className === 'acid-palette-shortcut'));
  assert.equal(JSON.stringify([...runtime.layers.values()][0].tokens), tokens);
  for (const [pref, value] of Object.entries(preserved)) assert.equal(runtime.storage.get(pref), value);
  const remounted = harness({ storage: Object.fromEntries(runtime.storage) }); remounted.exports.apply(remounted.ctx, {});
  assert.equal(drawer(remounted), undefined);
  runtime.storage.set(key, 'next'); runtime.notifyStorage(key); assert.ok(drawer(runtime));
  runtime.storage.set(key, 'invalid'); runtime.notifyStorage(key); assert.equal(selector()[1].value, 'next');
  runtime.storage.delete(key); runtime.notifyStorage(null); assert.ok(drawer(runtime));
  runtime.dispose(); remounted.dispose();
});

test('a flat or not-yet-loaded workspace list uses the normal footer without an unanchored MORE bar', () => {
  const runtime = harness(); runtime.exports.apply(runtime.ctx, {});
  const tree = runtime.slots.get('industrial.signature').Component({ wide: true, t: value => value });
  const classes = [];
  const visit = node => { if (!Array.isArray(node)) return; if (node[1]?.className) classes.push(node[1].className); node.slice(2).forEach(visit); };
  visit(tree);
  assert.ok(classes.includes('acid-mode-switch'));
  assert.ok(classes.includes('acid-palette-shortcut'));
  assert.ok(!classes.includes('acid-drawer-handle'));
  assert.ok(!classes.includes('acid-drawer-tools'));
  runtime.dispose();
});

test('returning from classic flat lists restores native workspace grouping for every next-style activation', () => {
  const key='dsh-industrial-acid-skin:sidebar-style';
  const runtime=harness({storage:{[key]:'classic'},nativeGrouping:'flat'});runtime.exports.apply(runtime.ctx,{});
  const find=node=>{if(!Array.isArray(node))return;if(node[1]?.id==='acid-sidebar-style')return node;for(const child of node.slice(2)){const found=find(child);if(found)return found;}};
  const change=value=>find(runtime.slots.get('industrial.canvas').Component({t:value=>value}))[1].onChange({target:{value}});
  assert.equal(runtime.getGrouping(),'flat');
  for(let cycle=0;cycle<3;cycle++){
    change('next');assert.equal(runtime.getGrouping(),'workspace');assert.equal(runtime.storage.get(key),'next');
    change('classic');runtime.ctx.uiWorkspace.view.setGroupBy('flat');
  }
  runtime.storage.set(key,'next');runtime.notifyStorage(key);assert.equal(runtime.getGrouping(),'workspace');
  runtime.dispose();
  const restored=harness({storage:{[key]:'next'},nativeGrouping:'flat'});restored.exports.apply(restored.ctx,{});
  assert.equal(restored.getGrouping(),'workspace');restored.dispose();
});

test('workspace colour changes persist, synchronize and reset without changing identity or palettes', () => {
  const key='dsh-industrial-acid-skin:workspace-colors',identity='dsh-industrial-acid-skin:workspace-identity';
  const initial={v:3,next:2,map:{a:0,b:1}},runtime=harness({storage:{[identity]:JSON.stringify(initial)}});
  runtime.exports.apply(runtime.ctx,{});
  const masthead=owner=>owner.slots.get('industrial.masthead').Component({})[1];
  const colors=owner=>masthead(owner).useAppearance().workspaceColors;
  const tokens=JSON.stringify([...runtime.layers.values()][0].tokens);
  masthead(runtime).setWorkspaceColor('a','#123abc');
  assert.deepEqual({...colors(runtime)},{a:'#123ABC'});
  assert.equal(runtime.storage.get(key),'{"a":"#123ABC"}');
  masthead(runtime).setWorkspaceColor('b','red;display:none');
  assert.deepEqual({...colors(runtime)},{a:'#123ABC'});
  assert.equal(runtime.storage.get(identity),JSON.stringify(initial));
  assert.equal(JSON.stringify([...runtime.layers.values()][0].tokens),tokens);
  const restored=harness({storage:Object.fromEntries(runtime.storage)});restored.exports.apply(restored.ctx,{});
  assert.deepEqual({...colors(restored)},{a:'#123ABC'});
  restored.storage.set(key,'{"a":"#000000","b":"#FFFFFF","invalid":"url(evil)"}');restored.notifyStorage(key);
  assert.deepEqual({...colors(restored)},{a:'#000000',b:'#FFFFFF'});
  masthead(restored).setWorkspaceColor('a',null);
  assert.deepEqual({...colors(restored)},{b:'#FFFFFF'});
  assert.equal(restored.storage.get(identity),JSON.stringify(initial));
  restored.storage.set(key,'{}');restored.notifyStorage(key);assert.deepEqual({...colors(restored)},{});
  runtime.dispose();restored.dispose();
});

test('the current or hovered workspace colour drives the skin accent without touching the saved palette', () => {
  const runtime=harness();runtime.exports.apply(runtime.ctx,{});
  const masthead=()=>runtime.slots.get('industrial.masthead').Component({})[1];
  const sidebarFill=()=>[...runtime.layers.values()][0].tokens['--dsw-specific-sidebar-fill'].light;
  const saved=JSON.stringify(masthead().useAppearance().palettes);
  assert.equal(sidebarFill(),'#C1FE04');
  masthead().setWorkspaceAccent('#ff2d78');
  assert.equal(sidebarFill(),'#FF2D78');
  assert.equal(masthead().useAppearance().effectivePalettes.day.accent,'#FF2D78');
  assert.equal(masthead().useAppearance().effectivePalettes.night.accent,'#FF2D78');
  assert.equal(JSON.stringify(masthead().useAppearance().palettes),saved);
  assert.equal(runtime.storage.get('dsh-industrial-acid-skin:palettes'),undefined);
  masthead().setWorkspaceAccent('url(evil)');
  assert.equal(sidebarFill(),'#C1FE04');
  masthead().setWorkspaceAccent('#2B45FF');
  assert.equal(sidebarFill(),'#2B45FF');
  masthead().setWorkspaceAccent(null);
  assert.equal(sidebarFill(),'#C1FE04');
  runtime.dispose();
});

test('the workspace colour follow can be switched off and syncs across windows', () => {
  const key='dsh-industrial-acid-skin:workspace-accent';
  const runtime=harness({storage:{[key]:'off'}});runtime.exports.apply(runtime.ctx,{});
  const masthead=()=>runtime.slots.get('industrial.masthead').Component({})[1];
  const sidebarFill=()=>[...runtime.layers.values()][0].tokens['--dsw-specific-sidebar-fill'].light;
  assert.equal(masthead().useAppearance().workspaceAccent,'off');
  masthead().setWorkspaceAccent('#FF2D78');
  assert.equal(sidebarFill(),'#C1FE04');
  runtime.storage.set(key,'on');runtime.notifyStorage(key);
  assert.equal(masthead().useAppearance().workspaceAccent,'on');
  assert.equal(sidebarFill(),'#FF2D78');
  runtime.storage.set(key,'bogus');runtime.notifyStorage(key);
  assert.equal(masthead().useAppearance().workspaceAccent,'on');
  runtime.dispose();
});

test('unchanged host mappings reuse the compiled skin, while same-size hash replacements repaint', t => {
  t.mock.timers.enable({apis:['Date','setTimeout'],now:0});
  const sheets=[];
  const runtime=harness({sheets,clock:{Date,setTimeout,clearTimeout,requestAnimationFrame:fn=>setTimeout(fn,0),cancelAnimationFrame:clearTimeout}});
  const {authored,structural,currentMapping,moduleSelector}=runtime.exports;
  assert.deepEqual([...structural].sort(),['GAkraW','GRgSLq','OUqwTW','RlGAzG','WOwLGG','mP3x-q','wnFoaW','wtg9ga']);
  const sheet=hash=>({nodeType:1,tagName:'STYLE',textContent:authored.flatMap(([prefix,names])=>
    names.map(name=>`.${prefix==='wtg9ga'?hash:prefix}_${name}{}`)).join('')});
  sheets.push(sheet('first'));
  runtime.exports.apply(runtime.ctx,{});t.after(()=>runtime.dispose());
  const initial=currentMapping(),reads=runtime.stylesheetReads();
  assert.equal(initial.complete,true);
  assert.equal(moduleSelector('.wtg9ga_root'),'.first_root');
  const [rules]=runtime.styles;
  assert.ok(rules.textContent.includes('.first_root'));
  t.mock.timers.tick(4200);
  assert.equal(runtime.stylesheetReads(),reads,'the bounded fallback skips a complete shell');
  sheets.push({nodeType:1,tagName:'STYLE',textContent:'.unrelated_anotherRule{}'});
  runtime.observers[0]([{addedNodes:[sheets[1]]}]);t.mock.timers.tick(1);
  assert.equal(currentMapping(),initial,'no full CSS rewrite for an unrelated bundle');
  sheets[0]=sheet('second');
  runtime.observers[0]([{addedNodes:[sheets[0]]}]);t.mock.timers.tick(1100);
  assert.equal(currentMapping().mapping.size,initial.mapping.size);
  assert.equal(moduleSelector('.wtg9ga_root'),'.second_root');
  assert.ok(rules.textContent.includes('.second_root'));
  assert.ok(!rules.textContent.includes('.first_root'));
});

test('the grace timer can paint a partial host even when its hashes have not changed', t => {
  t.mock.timers.enable({apis:['Date','setTimeout'],now:0});
  const sheets=[{textContent:'.RIGHT_panel{} .RIGHT_tabBody{}'}];
  const runtime=harness({sheets,clock:{Date,setTimeout,clearTimeout,requestAnimationFrame:fn=>setTimeout(fn,0),cancelAnimationFrame:clearTimeout}});
  runtime.exports.apply(runtime.ctx,{});t.after(()=>runtime.dispose());
  const [rules]=runtime.styles;
  assert.equal(rules.textContent,'');
  t.mock.timers.tick(4101);
  assert.equal(runtime.exports.currentMapping().complete,true);
  assert.ok(rules.textContent.includes('.RIGHT_panel'));
});

test('late host styles received during the throttle window get a trailing refresh', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 });
  const runtime = harness({ clock: {
    Date, setTimeout, clearTimeout,
    requestAnimationFrame: fn => setTimeout(fn, 0), cancelAnimationFrame: clearTimeout
  } });
  runtime.exports.apply(runtime.ctx, {});
  t.after(() => runtime.dispose());
  t.mock.timers.tick(4500); // The one-time 4.1 s startup retry has already fired.
  const notify = runtime.observers[0];
  const addStyle = () => notify([{ addedNodes: [{ nodeType: 1, tagName: 'STYLE' }] }]);
  const initial = runtime.stylesheetReads();
  addStyle();
  t.mock.timers.tick(1);
  assert.equal(runtime.stylesheetReads(), initial + 1);
  t.mock.timers.tick(499);
  addStyle();
  t.mock.timers.tick(250);
  addStyle();
  assert.equal(runtime.stylesheetReads(), initial + 1, 'no duplicate work within the window');
  t.mock.timers.tick(251);
  assert.equal(runtime.stylesheetReads(), initial + 2, 'refresh the final update without another mutation');
});

test('contracts temporarily own the canvas, not the custom colours, alerts or fork preferences', t => {
  const prefix='dsh-industrial-acid-skin:',saved={
    [prefix+'palettes']:JSON.stringify({night:{attention:'#AB12FE'},day:{attention:'#9E2201'}}),
    [prefix+'canvas']:'night',[prefix+'workspace-colors']:'{"a":"#123ABC"}',
    [prefix+'effort-panel']:'core-split',[prefix+'mark-motion']:'svg',[prefix+'transition-hold']:'slow'
  };
  const r=harness({storage:saved});r.exports.apply(r.ctx);t.after(()=>r.dispose());
  const masthead=r.slots.get('industrial.masthead').Component({})[1];
  const settings=()=>r.slots.get('industrial.canvas').Component({t:key=>key});
  const find=(tree,pred)=>Array.isArray(tree)?pred(tree)?tree:tree.slice(2).map(n=>find(n,pred)).find(Boolean):undefined;
  const before=JSON.stringify([...r.layers.values()][0].tokens);
  for(const faction of [...r.exports.FACTION_ORDER,...r.exports.FACTION_HIDDEN]){
    masthead.updateAppearance({faction});const mode=r.exports.factionMode(faction);
    assert.equal(r.attributes.get('data-acid-faction'),faction);
    assert.equal(r.storage.get(prefix+'faction'),faction);
    assert.equal(r.attributes.get('data-industrial-mode'),mode);
    const state=masthead.useAppearance();assert.equal(state.canvas,'night');assert.equal(state.effortPanel,'core-split');
    assert.equal(state.markMotion,'svg');assert.equal(state.transitionHold,'slow');
    assert.equal(state.effectivePalettes,r.exports.factionPalettes(faction));
    const tokens=[...r.layers.values()][0].tokens;
    assert.equal(tokens['--dsw-alias-bg-base'].light,tokens['--dsw-alias-bg-base'].dark);
    assert.ok([...r.styles].some(el=>el.textContent?.includes('--acid-attention:'+(mode==='day'?'#9E2201':'#AB12FE'))));
    const tree=settings();assert.ok(find(tree,n=>n[1]?.id==='acid-motion'));
    assert.ok(find(tree,n=>n[1]?.id==='acid-effort-panel'));
    assert.equal(find(tree,n=>n[1]?.id==='acid-canvas'||n[1]?.['data-palette-reset']),undefined);
  }
  find(settings(),n=>n[0]?.name==='ContractPaused')[1].onRelease();
  assert.deepEqual(Object.fromEntries(r.storage),saved);
  assert.equal(r.attributes.has('data-acid-faction'),false);
  assert.equal(JSON.stringify([...r.layers.values()][0].tokens),before);
  assert.equal(find(settings(),n=>n[1]?.id==='acid-canvas')[1].value,'night');
  r.storage.set(prefix+'faction','seki');r.notifyStorage(prefix+'faction');assert.equal(masthead.useAppearance().mode,'day');
  r.storage.delete(prefix+'faction');r.notifyStorage(prefix+'faction');assert.equal(masthead.useAppearance().mode,'night');
});

test('running light options persist independently across contracts and preserve the attention priority', t=>{
  const prefix='dsh-industrial-acid-skin:', r=harness({storage:{[prefix+'working-pulse']:'invalid',[prefix+'working-pace']:'invalid'}});
  r.exports.apply(r.ctx);t.after(()=>r.dispose());
  const find=(tree,id)=>Array.isArray(tree)?tree[1]?.id===id?tree[1]:tree.slice(2).map(n=>find(n,id)).find(Boolean):undefined;
  const control=name=>find(r.slots.get('industrial.canvas').Component({t:key=>key}),'acid-working-'+name);
  const change=(name,value)=>control(name).onChange({target:{value}});
  assert.equal(control('pulse').value,'steps');assert.equal(control('pace').value,'standard');
  change('pulse','breathe');change('pace','slow');
  const props=r.slots.get('industrial.masthead').Component({})[1];
  props.updateAppearance({faction:'seki',markMotion:'svg'});
  assert.equal(control('pulse').value,'breathe');assert.equal(r.attributes.get('data-acid-working-pace'),'slow');
  change('pulse','steady');assert.equal(control('pace').disabled,true);
  assert.equal(r.storage.get(prefix+'working-pace'),'slow');
  assert.equal(r.exports.workspaceActivity([{workspaceId:'w',sessionIds:['a','b']}],new Map([
    ['a',{running:true}],['b',{running:true,pendingInteraction:{kind:'approval'}}]
  ])).w,'attention');
  change('pulse','steps');assert.equal(control('pace').disabled,false);change('pace','fast');
  props.updateAppearance({faction:null,motion:'off'});
  const next=harness({storage:Object.fromEntries(r.storage)});next.exports.apply(next.ctx);t.after(()=>next.dispose());
  assert.equal(next.attributes.get('data-acid-working-pace'),'fast');assert.equal(next.attributes.get('data-acid-working-pulse'),'steps');
  assert.equal(next.attributes.get('data-industrial-motion'),'off');
});

test('fork keys sync across windows, sparse saves survive delayed events, and teardown restores the root',()=>{
  const r=harness();let locale;
  r.ctx.locale.register=(_,d)=>{locale=d;return ()=>{};};
  r.html.setAttribute('data-acid-question','prior');
  const prior=[...r.attributes];r.exports.apply(r.ctx,{});
  try{
    for(const lang of ['zh','en'])assert.ok(locale[lang]['models.snap']);
    const changes={question:'off','tokens-alert':'off','mark-motion':'svg','working-pulse':'breathe','working-pace':'slow',flyout:'fade','transition-hold':'slow',
      'model-list':'flat','provider-stripe':'accent','provider-colors':'{"p":"#abcdef"}','effort-panel':'core-split','core-glitch':'on'};
    for(const [name,value] of Object.entries(changes)){
      const key='dsh-industrial-acid-skin:'+name;
      r.storage.set(key,value);r.notifyStorage(key);
      assert.equal(r.attributes.get('data-acid-'+name),value,name);
    }
    const hold='dsh-industrial-acid-skin:transition-hold';
    r.storage.set(hold,'fast'); // The notification is still in the other window's queue.
    const page=r.slots.get('industrial.signature').Component({wide:true,t:x=>x});
    const find=a=>Array.isArray(a)?a[1]?.['data-appearance-option']==='night'?a:a.slice(2).map(find).find(Boolean):undefined;
    find(page)[1].onClick();assert.equal(r.storage.get(hold),'fast');
    r.notifyStorage(hold);assert.equal(r.attributes.get('data-acid-transition-hold'),'fast');
  }finally{r.dispose();}
  assert.deepEqual([...r.attributes],prior);
});

function materialSettings(r) {
  const settings=()=>r.slots.get('industrial.canvas').Component({t:key=>key});
  const find=(node,pred)=>Array.isArray(node)?pred(node)?node:node.slice(2).map(n=>find(n,pred)).find(Boolean):undefined;
  const control=key=>find(settings(),n=>n[1]?.id==='acid-'+key)?.[1];
  const change=(key,value)=>control(key).onChange({target:{value}});
  const head=r.slots.get('industrial.masthead').Component({})[1];
  return {settings,find,control,change,head};
}

test('every initial appearance preference has a key for change detection, including with storage unavailable',()=>{
  let api;
  const code=fs.readFileSync(path.join(root,'lib/client.js'),'utf8')
    .replace("return { inject: ['slots'","return { preferenceKeys,loadPreferences,inject: ['slots'");
  vm.runInNewContext(code,{window:{__ModuleLoader__:{load:m=>api=m.factory(()=>({}))}}});
  const prefs=api.loadPreferences();
  assert.deepEqual(Object.keys(prefs).sort(),Object.keys(api.preferenceKeys).sort());
  assert.equal(prefs.introStyle,'zone');assert.equal(prefs.introPalette,'contract');
});

test('the fork-only sound style is stored, reflected on the root and offered beside the moved fork rows',()=>{
  const r=harness({storage:{'dsh-industrial-acid-skin:sound-style':'3.5.1','dsh-industrial-acid-skin:sidebar-style':'next'}});
  let locales;r.ctx.locale.register=(_,d)=>{locales=d;return ()=>{};};
  r.exports.apply(r.ctx);
  try{
    const {control,change,head,settings,find}=materialSettings(r);
    assert.equal(control('sound-style').value,'3.5.1');
    for(const language of ['zh','en']){
      const row=r.slots.get('industrial.canvas').Component({t:key=>locales[language][key]});
      const select=find(row,n=>n[1]?.id==='acid-sound-style');
      for(const option of select.slice(2))assert.ok(option[2]?.includes(option[1].value),`${language} ${option[1].value}`);
      const help=find(row,n=>n[1]?.id===select[1]['aria-describedby']);
      for(const name of ['ZONE','Relay',language==='zh'?'归还':'return'])assert.ok(help[2].includes(name),name);
    }
    assert.equal(r.attributes.get('data-acid-sound-style'),'3.5.1');
    change('sound-style','3.6');
    assert.equal(r.storage.get('dsh-industrial-acid-skin:sound-style'),'3.6');
    assert.equal(head.useAppearance().soundStyle,'3.6');
    head.updateAppearance({soundStyle:'bogus'});
    assert.equal(control('sound-style').value,'3.6');
    const all=node=>Array.isArray(node)?[node,...node.slice(2).flatMap(all)]:[];
    const group=find(settings(),node=>Array.isArray(node)&&node[1]?.className==='acid-setting-group');
    assert.ok(group,'the fork group exists');
    const ids=all(group).filter(node=>typeof node[1]?.id==='string').map(node=>node[1].id);
    for(const id of ['acid-intro-style','acid-intro-palette','acid-send-tone','acid-sound-style']) assert.ok(ids.includes(id),id);
    const tags=all(group).filter(node=>Array.isArray(node)&&node[1]?.className==='acid-fork-tag');
    assert.ok(tags.length>=4,'the moved fork options carry a fork-only tag');
  }finally{r.dispose();}
  assert.equal(r.attributes.get('data-acid-sound-style'),undefined);
});

test('subagent completion sound defaults off, validates the fork key and preserves old storage',()=>{
  const key='dsh-industrial-acid-skin:agent-sound';
  const r=harness();r.exports.apply(r.ctx);
  try {
    const {control,change,head,settings,find}=materialSettings(r);
    assert.equal(control('agent-sound').value,'off');
    assert.equal(r.attributes.get('data-acid-agent-sound'),'off');
    assert.equal(r.storage.has(key),false,'mounting an old profile does not seed the new key');
    change('agent-sound','on');
    assert.equal(r.storage.get(key),'on');assert.equal(head.useAppearance().agentSound,'on');
    assert.equal(control('agent-sound').value,'on');
    head.updateAppearance({agentSound:'invalid'});
    assert.equal(control('agent-sound').value,'off');assert.equal(r.storage.get(key),'off');
    r.storage.set(key,'bogus');r.notifyStorage(key);
    assert.equal(control('agent-sound').value,'off');assert.equal(r.attributes.get('data-acid-agent-sound'),'off');
    const all=node=>Array.isArray(node)?[node,...node.slice(2).flatMap(all)]:[];
    const group=find(settings(),node=>Array.isArray(node)&&node[1]?.className==='acid-setting-group');
    assert.ok(all(group).some(node=>node[1]?.id==='acid-agent-sound'));
  } finally { r.dispose(); }
});

test('opening defaults to ZONE, rejects unknown cuts and never seeds storage on mount',()=>{
  const key='dsh-industrial-acid-skin:intro-style',attr='data-acid-intro-style';
  for(const value of [undefined,'relay-b4','constructor','']){
    const r=harness({storage:value===undefined?{}:{[key]:value}});
    r.attributes.set(attr,'previous');r.exports.apply(r.ctx);
    try{
      const {control,head,settings,find}=materialSettings(r);
      assert.equal(control('intro-style').value,'zone');assert.equal(r.attributes.get(attr),'zone');
      assert.equal(control('intro-palette').value,'contract');
      const select=find(settings(),n=>n[1]?.id==='acid-intro-style');
      assert.deepEqual(select.slice(2).map(n=>n[1].value),['zone','relay-b5','relay-b3']);
      assert.ok(find(settings(),n=>n[1]?.id===select[1]['aria-describedby']));
      head.updateAppearance({introStyle:'relay-b4'});assert.equal(control('intro-style').value,'zone');
      assert.equal(r.storage.get(key),value);
    }finally{r.dispose();}
    assert.equal(r.attributes.get(attr),'previous');
  }
});

test('both Relay cuts sync independently of contract, palette, motion and sound',t=>{
  const prefix='dsh-industrial-acid-skin:',key=prefix+'intro-style',attr='data-acid-intro-style';
  const r=harness({storage:{[prefix+'faction']:'dpsk',[prefix+'sound']:'quiet'}});r.exports.apply(r.ctx);t.after(()=>r.dispose());
  const {control,change,find,settings,head}=materialSettings(r);
  const help=()=>find(settings(),n=>n[1]?.id==='acid-intro-help')[2];
  for(const cut of ['relay-b5','relay-b3']){
    change('intro-style',cut);assert.equal(control('intro-style').value,cut);assert.equal(r.storage.get(key),cut);
    change('intro-palette','classic');assert.equal(control('intro-palette').value,'classic');
    assert.equal(head.useAppearance().introStyle,cut);assert.equal(r.attributes.get(attr),cut);
    const next=harness({storage:Object.fromEntries(r.storage)});next.exports.apply(next.ctx);
    try{assert.equal(materialSettings(next).control('intro-style').value,cut);}finally{next.dispose();}
  }
  r.storage.set(key,'relay-b5');r.notifyStorage(key);assert.equal(control('intro-style').value,'relay-b5');
  assert.equal(head.useAppearance().faction,'dpsk');assert.equal(control('sound').value,'quiet');
  change('sound','off');assert.equal(help(),'introStyle.muted');
  change('motion','quiet');assert.equal(help(),'introStyle.quiet');
  change('intro-style','zone');assert.equal(help(),'introStyle.description');
  change('intro-style','relay-b5');assert.equal(help(),'introStyle.quiet');
  change('motion','off');assert.equal(help(),'introStyle.off');
  assert.equal(r.storage.get(key),'relay-b5');r.storage.delete(key);r.notifyStorage(key);
  assert.equal(control('intro-style').value,'zone');assert.equal(control('intro-palette').value,'classic');
});

test('selecting the field terminal survives a refresh without resetting sound or the DpSk canvas', t => {
  const prefix='dsh-industrial-acid-skin:', r=harness({storage:{[prefix+'faction']:'dpsk',[prefix+'dpsk-canvas']:'paper'}});
  r.exports.apply(r.ctx);t.after(()=>r.dispose());
  const {control,change}=materialSettings(r);
  assert.equal(control('effort-panel').value,'classic');
  assert.equal(r.slots.get('industrial.model-controls').Component.name,'ModelPanelHost');
  change('sound','quiet');change('effort-panel','terminal');
  const next=harness({storage:Object.fromEntries(r.storage)});next.exports.apply(next.ctx);t.after(()=>next.dispose());
  const settings=materialSettings(next);
  assert.equal(settings.control('effort-panel').value,'terminal');
  assert.equal(settings.control('sound').value,'quiet');
  assert.equal(next.slots.get('industrial.model-controls').Component.name,'ModelPanelHost');
  const [type]=next.slots.get('industrial.model-controls').Component({useAppearance:settings.head.useAppearance});
  assert.equal(type.name,'CorePanel');
  assert.equal(next.attributes.get('data-acid-faction'),'dpsk');
  assert.equal(next.attributes.get('data-industrial-mode'),'day');
  assert.equal(next.storage.has(prefix+'canvas'),false);
});

test('changing the effort-panel setting swaps the skin layout live without registering the model slot again', t => {
  const prefix='dsh-industrial-acid-skin:',r=harness({storage:{[prefix+'effort-panel']:'classic'}});
  let modelRegistrations=0;const register=r.ctx.slots.register;
  r.ctx.slots.register=(options,Component)=>{if(options.name==='conversation.input.model')modelRegistrations++;return register(options,Component);};
  r.exports.apply(r.ctx);t.after(()=>r.dispose());
  const {change,head}=materialSettings(r);
  const entry=r.slots.get('industrial.model-controls'),render=()=>entry.Component({useAppearance:head.useAppearance});
  assert.equal(modelRegistrations,1);
  assert.equal(render()[0].name,'IndustrialModelControls');
  change('effort-panel','core-split');
  assert.equal(r.slots.get('industrial.model-controls'),entry,'the same slot registration stays mounted');
  let [type,props]=render();
  assert.equal(type.name,'CorePanel');assert.equal(props.layoutMode,'core-split');
  change('effort-panel','core');
  [type,props]=render();assert.equal(type.name,'CorePanel');assert.equal(props.layoutMode,'core');
  change('effort-panel','terminal');
  [type,props]=render();assert.equal(type.name,'CorePanel');assert.equal(props.layoutMode,'terminal');
  change('effort-panel','native');
  assert.equal(r.slots.has('industrial.model-controls'),true,'the skin panel stays mounted while native is pending a restart');
  assert.equal(head.useAppearance().effortPanel,'native');
  change('effort-panel','classic');
  [type]=render();assert.equal(type.name,'IndustrialModelControls');
  assert.equal(modelRegistrations,1,'settings changes never re-register the model slot');
});

test('the host native 3-in-1 model menu is a fork option that leaves the skin panel unmounted', t => {
  const prefix='dsh-industrial-acid-skin:', r=harness({storage:{[prefix+'effort-panel']:'native'}});
  r.exports.apply(r.ctx);t.after(()=>r.dispose());
  const {control,settings,find}=materialSettings(r);
  assert.equal(control('effort-panel').value,'native');
  assert.equal(r.slots.has('industrial.model-controls'),false,'native mode leaves the host selector in place');
  const select=find(settings(),n=>n[1]?.id==='acid-effort-panel');
  assert.ok(select.slice(2).some(n=>n[1]?.value==='native'));
  assert.ok(find(settings(),n=>n[1]?.id==='acid-effort-panel')!==undefined);
});

test('Material Lab borrows independent parts, leaves manual marks alone and pauses for every contract',()=>{
  const prefix='dsh-industrial-acid-skin:',r=harness({lab:true,storage:{[prefix+'workspace-marks']:'{"w":"hazard:7"}',[prefix+'canvas']:'night'}});
  r.html.setAttribute('data-acid-lab-mark','prior');const prior=[...r.attributes];
  r.exports.apply(r.ctx);
  try {
    const {control,change,head}=materialSettings(r);
    const canvas=JSON.stringify([...r.layers.values()][0].tokens);
    assert.equal(control('material-lab').value,'off');assert.equal(control('lab-frame'),undefined);
    assert.equal(r.attributes.has('data-acid-lab-mark'),false);
    change('material-lab','on');
    assert.equal(control('lab-frame').value,'blink');assert.equal(r.attributes.get('data-acid-lab-frame'),'blink');
    const choices={mark:'traxus',hud:'mida',transition:'arachne',dots:'cyac',ground:'nucal',flyout:'seki'};
    for(const [key,value] of Object.entries(choices))change('lab-'+key,value);
    assert.equal(JSON.stringify([...r.layers.values()][0].tokens),canvas);
    assert.equal(r.attributes.has('data-acid-faction'),false);
    assert.equal(r.exports.houseKey(),null);assert.equal(r.exports.houseKey('dots'),'cyac');
    const draw=id=>{
      const mark=r.exports.workspaceMarks([id],{},head.useAppearance().workspaceMarks)[id];
      return r.exports.WorkspaceMark({mark,state:'working'})[1].dangerouslySetInnerHTML.__html;
    };
    assert.match(draw('w'),/data-family="hazard"/);assert.match(draw('auto'),/data-house="traxus"/);
    const direction=()=>r.exports.materialDirection(head.useAppearance(),'right-left');
    assert.equal(direction(),'down-up');assert.match(r.exports.houseShutter(direction(),r.exports.houseKey('transition')).frames[0],/^polygon/);
    for(const faction of [...r.exports.FACTION_ORDER,...r.exports.FACTION_HIDDEN,...r.exports.FACTION_FORK]){
      head.updateAppearance({faction});
      assert.equal(control('material-lab').disabled,true);assert.equal(control('material-lab').value,'on');
      assert.equal(control('lab-mark').disabled,true);assert.equal(control('lab-mark').value,'traxus');
      assert.equal(r.attributes.has('data-acid-material-lab'),false);assert.equal(direction(),'right-left');
      assert.equal(r.exports.houseKey('dots'),faction);assert.ok(draw('w').includes(`data-house="${faction}"`));
      assert.equal(r.attributes.has('data-acid-lab-frame'),false);
      for(const key in choices)assert.equal(r.attributes.has('data-acid-lab-'+key),false);
      if(faction==='cyac'){
        assert.equal(control('cyac-attention').disabled,false);change('cyac-attention','steady');
        assert.equal(r.attributes.get('data-acid-cyac-attention'),'steady');
      }else assert.equal(control('cyac-attention'),undefined);
    }
    head.updateAppearance({faction:null,workingPulse:'steady',flyout:'fade'});
    for(const [key,value] of Object.entries(choices))assert.equal(r.attributes.get('data-acid-lab-'+key),value);
    assert.equal(control('lab-frame').value,'blink');assert.equal(r.attributes.get('data-acid-working-pulse'),'steady');
    change('lab-transition','left-right');assert.equal(direction(),'left-right');
    change('material-lab','off');assert.equal(direction(),'right-left');assert.doesNotMatch(draw('auto'),/data-house/);
    assert.equal(r.storage.get(prefix+'lab-mark'),'traxus');assert.equal(r.storage.get(prefix+'cyac-attention'),'steady');
    assert.equal(r.storage.get(prefix+'workspace-marks'),'{"w":"hazard:7"}');
    assert.equal(JSON.stringify([...r.layers.values()][0].tokens),canvas);
  } finally { r.dispose(); }
  assert.deepEqual([...r.attributes],prior);
});

test('lab keys sync independently, reject unknown material and never overwrite a delayed event',t=>{
  const prefix='dsh-industrial-acid-skin:',r=harness({storage:{[prefix+'material-lab']:'on',[prefix+'lab-mark']:'uesc',[prefix+'lab-transition']:'__proto__'}});
  let locales;r.ctx.locale.register=(_,d)=>{locales=d;return ()=>{};};
  r.exports.apply(r.ctx);t.after(()=>r.dispose());
  const {head,control,change,find,settings}=materialSettings(r);
  assert.equal(control('lab-mark').value,'default');assert.equal(control('lab-transition').value,'default');
  r.storage.set(prefix+'lab-dots','mida');change('lab-frame','steady');
  assert.equal(r.storage.get(prefix+'lab-dots'),'mida');r.notifyStorage(prefix+'lab-dots');
  assert.equal(r.attributes.get('data-acid-lab-dots'),'mida');
  head.updateAppearance({labFrame:'oops',motion:'off',labGround:'prototype'});
  assert.equal(control('lab-frame').value,'steady');assert.equal(control('lab-ground').value,'default');
  assert.equal(r.attributes.get('data-industrial-motion'),'off');
  const reload=harness({storage:Object.fromEntries(r.storage)});reload.exports.apply(reload.ctx);t.after(()=>reload.dispose());
  assert.equal(reload.attributes.get('data-acid-lab-frame'),'steady');assert.equal(reload.attributes.get('data-acid-lab-dots'),'mida');
  find(settings(),n=>n[1]?.className==='acid-lab-reset')[1].onClick();
  assert.equal(control('lab-frame').value,'blink');assert.equal(control('lab-dots').value,'default');
  assert.equal(control('material-lab').value,'on');assert.equal(r.storage.get(prefix+'motion'),'off');
  r.storage.clear();r.notifyStorage(null);assert.equal(control('material-lab').value,'off');
});

test('the hero owns a localized greeting for every signed contract and clears both lines on withdrawal', t => {
  let locale, cleanup;
  const r = harness({useLayoutEffect: effect => { cleanup?.(); cleanup = effect(); }});
  r.ctx.locale.register = (_, copy) => { locale = copy; return () => {}; };
  r.exports.apply(r.ctx); t.after(() => r.dispose());
  const {head} = materialSettings(r);
  const render = lang => {
    const [Hero, props] = r.slots.get('industrial.hero').Component({t: key => locale[lang][key]});
    Hero(props);
  };
  const slogan = '--acid-faction-slogan', subtitle = '--acid-faction-subtitle';
  for (const lang of ['zh', 'en']) {
    const greetings = new Set();
    for (const [key, f] of Object.entries(r.exports.FACTIONS)) {
      head.updateAppearance({faction:key}); render(lang);
      assert.equal(JSON.parse(r.properties.get(slogan)), f.slogan[lang]);
      const text = JSON.parse(r.properties.get(subtitle));
      assert.ok(text && text !== f.line[lang] && !greetings.has(text), `${key}/${lang}`);
      greetings.add(text);
    }
  }
  head.updateAppearance({faction:'dpsk'}); render('zh');
  assert.equal(JSON.parse(r.properties.get(subtitle)), '链路已建立。回声将为你标记来路。');
  assert.equal(r.exports.FACTIONS.dpsk.line.zh, '你只管下潜。来时的路，我替你记着。');
  head.updateAppearance({faction:null}); render('zh');
  assert.ok(!r.properties.has(slogan) && !r.properties.has(subtitle));
  head.updateAppearance({faction:'cyac'}); render('en'); cleanup();
  assert.ok(!r.properties.has(slogan) && !r.properties.has(subtitle));
});

test('the calendar, legend and rail use a contrasting ramp only on DpSk paper', t => {
  const r = harness(); r.exports.apply(r.ctx); t.after(() => r.dispose());
  const {head,find} = materialSettings(r);
  const colors = wide => {
    const footer = r.slots.get('industrial.signature').Component({wide, t:key=>key});
    const [Activity, props] = footer[2], chart = Activity(props);
    const ramp = [1,2,3,4].map(i => chart[1].style[`--acid-token-color-${i}`]);
    if (wide) {
      const legend = find(chart, n => n[1]?.className === 'acid-token-scale');
      assert.deepEqual(Array.from(legend.slice(3,-1), swatch => swatch[1].style.background), ramp);
    }
    return ramp;
  };
  const standard = () => {
    const {effectivePalettes,mode} = head.useAppearance(), p = effectivePalettes[mode];
    assert.deepEqual(colors(true), [p.surface,p.text,p.signal,p.accent]);
  };
  standard();
  for (const faction of Object.keys(r.exports.FACTIONS)) { head.updateAppearance({faction}); standard(); }
  head.updateAppearance({faction:'dpsk', dpskCanvas:'adaptive'}); r.changeTheme('light');
  const ramp = colors(true), paper = r.exports.factionPalettes('dpsk').day;
  const bg = r.exports.makeScheme('day',paper).variables['--acid-sidebar-bg'];
  assert.deepEqual(colors(false), ramp);
  assert.equal(new Set(ramp).size, 4);
  for (const ground of [bg,'#4863D1']) { // SYS drawer and the 12% foreground tint on empty dates
    let previous = 3;
    for (const color of ramp) {
      const ratio = r.exports.contrast(color, ground);
      assert.ok(ratio > previous, `${color} on ${ground}: ${ratio}`);
      previous = ratio;
    }
  }
  r.changeTheme('dark'); standard();
  head.updateAppearance({faction:null}); standard();
});

test('DpSk canvas is independent, can follow the app and never signs or releases via SYS',t=>{
  const prefix='dsh-industrial-acid-skin:',saved={[prefix+'canvas']:'paper',[prefix+'palettes']:'{"day":{"text":"#191919"}}'};
  const r=harness({storage:saved});r.exports.apply(r.ctx);t.after(()=>r.dispose());
  const {head,change,control,find}=materialSettings(r);
  head.updateAppearance({faction:'dpsk'});assert.equal(control('canvas').value,'night');
  const pick=value=>find(r.slots.get('industrial.signature').Component({t:key=>key,wide:true}),a=>a[1]?.['data-appearance-option']===value)[1].onClick();
  pick('paper');assert.equal(r.attributes.get('data-acid-faction'),'dpsk');assert.equal(r.attributes.get('data-industrial-mode'),'day');
  change('canvas','adaptive');r.changeTheme('dark');assert.equal(head.useAppearance().mode,'night');
  r.changeTheme('light');assert.equal(head.useAppearance().mode,'day');
  assert.equal(r.storage.get(prefix+'dpsk-canvas'),'adaptive');
  const pair=[...r.layers.values()][0].tokens['--dsw-alias-bg-base'];assert.notEqual(pair.light,pair.dark);
  r.storage.set(prefix+'dpsk-canvas','night');r.notifyStorage(prefix+'dpsk-canvas');assert.equal(head.useAppearance().mode,'night');
  head.updateAppearance({faction:null});assert.equal(control('canvas').value,'paper');
  assert.deepEqual(Object.fromEntries(r.storage),{...saved,[prefix+'dpsk-canvas']:'night'});
  head.updateAppearance({faction:'dpsk'});assert.equal(control('canvas').value,'night');
});

test('the fork card sits below the six; clearance remains separate and the canvas picker uses its own key',t=>{
  const r=harness({lab:true});r.exports.apply(r.ctx);t.after(()=>r.dispose());
  const {find}=materialSettings(r),api=r.exports,events=[];
  const board=revealed=>api.ContractPanel({t:key=>key,selected:'dpsk',revealed,
    onSelect:key=>events.push(['select',key]),onLink:key=>events.push(['sign',key])});
  const cards=tree=>find(tree,node=>node[1]?.role==='listbox').slice(2).filter(Boolean).map(n=>n[1]['data-faction']);
  const panel=board(false);
  assert.deepEqual(cards(panel),[...api.FACTION_ORDER,'dpsk']);
  assert.deepEqual(cards(board(true)),[...api.FACTION_ORDER,'dpsk','uesc']);
  const card=find(panel,n=>n[1]?.['data-faction']==='dpsk');
  assert.equal(find(card,n=>n[1]?.className==='acid-contract-meta')[3][2],'FORK (FR0Z3) · paper / night');
  card[1].onClick();
  const link=find(panel,n=>n[1]?.className==='acid-contract-link');assert.equal(link[1].disabled,false);link[1].onClick();
  assert.deepEqual(events,[['select','dpsk'],['sign','dpsk']]);
  const picker=api.dpskModePicker(key=>key,'night',change=>events.push(Object.entries(change)));
  const paper=find(picker,n=>n[1]?.key==='paper');assert.equal(paper[1]['aria-pressed'],false);paper[1].onClick();
  assert.deepEqual(events.at(-1),[['dpskCanvas','paper']]);
});

test('the masthead receives an existing-session action distinct from workspace creation',t=>{
  const r=harness(),opened=[];r.ctx.uiWorkspace.openSession=id=>opened.push(id);
  r.ctx.uiWorkspace.openWorkspace=assert.fail;r.exports.apply(r.ctx);t.after(()=>r.dispose());
  const head=()=>r.slots.get('industrial.masthead').Component({})[1];
  head().openSession('active');assert.deepEqual(opened,['active']);
  delete r.ctx.uiWorkspace.openSession;assert.equal(head().openSession,null);
});

test('only local releases schedule a return; remote changes and teardown cancel the pending swap',()=>{
  const key='dsh-industrial-acid-skin:faction',r=harness({storage:{[key]:'cyac'}});
  r.exports.apply(r.ctx);const {head}=materialSettings(r),{frames,overlays,skip}=r.enableFilms();
  const release=()=>head.updateAppearance({faction:null});
  const sync=next=>{if(next)r.storage.set(key,next);else r.storage.delete(key);r.notifyStorage(key);};
  const clean=()=>{assert.equal(overlays().length,0);assert.equal(frames.size,0);};
  try{
    for(const faction of [...r.exports.FACTION_ORDER,...r.exports.FACTION_FORK,...r.exports.FACTION_HIDDEN]){
      head.updateAppearance({faction});clean();release();
      assert.equal(overlays().length,1);assert.equal(overlays()[0].dataset.faction,'custom');
      assert.equal(frames.size,1);assert.equal(r.storage.get(key),faction);
      skip();clean();assert.equal(r.storage.has(key),false);release();clean();
    }
    sync('mida');clean();sync(null);clean();sync('dpsk');release();sync('seki');clean();
    assert.equal(head.useAppearance().faction,'seki');assert.equal(r.storage.get(key),'seki');
    release();r.storage.set(key,'dpsk');r.notifyStorage('dsh-industrial-acid-skin:canvas');clean();
    assert.equal(head.useAppearance().faction,'dpsk','an unrelated storage event can arrive before the new faction');
    release();head.updateAppearance({motion:'off'});clean();assert.equal(head.useAppearance().faction,null);
    assert.equal(head.useAppearance().effectivePalettes,head.useAppearance().palettes);
    assert.equal(r.layers.size,1);assert.equal(r.attributes.get('data-industrial-mode'),head.useAppearance().mode);
    head.updateAppearance({motion:'full',faction:'dpsk'});release();assert.equal(overlays().length,1);
  }finally{r.dispose();}
  clean();assert.equal(r.storage.get(key),'dpsk');
});

test('six DpSk materials opt in separately; none recolour or activate the custom skin when disabled',t=>{
  const r=harness({lab:true});r.exports.apply(r.ctx);t.after(()=>r.dispose());
  const {change,head}=materialSettings(r),parts=['mark','hud','transition','flyout','dots','ground'];
  const before=JSON.stringify([...r.layers.values()][0].tokens);change('material-lab','on');
  for(const part of parts){assert.equal(r.exports.houseKey(part),null);change('lab-'+part,'dpsk');assert.equal(r.exports.houseKey(part),'dpsk');}
  assert.equal(r.exports.materialDirection(head.useAppearance(),'left-right'),'down-up');
  head.updateAppearance({faction:'cyac'});for(const part of parts)assert.equal(r.exports.houseKey(part),'cyac');
  head.updateAppearance({faction:null});for(const part of parts)assert.equal(r.exports.houseKey(part),'dpsk');
  change('material-lab','off');for(const part of parts)assert.equal(r.exports.houseKey(part),null);
  assert.equal(JSON.stringify([...r.layers.values()][0].tokens),before);assert.equal(r.attributes.has('data-acid-faction'),false);
});

test('provider preferences survive independent changes, storage events and remounts', () => {
  const key = 'dsh-industrial-acid-skin:';
  const runtime = harness();
  runtime.exports.apply(runtime.ctx, {});
  const appearance = target => target.slots.get('industrial.masthead').Component({})[1].useAppearance();
  const change = (name, value) => {
    const tree = runtime.slots.get('industrial.canvas').Component({ t: id => id });
    tree.flat(Infinity).find(props => props?.id === 'acid-' + name).onChange({ target: { value } });
  };
  change('model-list', 'flat');
  change('provider-stripe', 'off');
  change('sound', 'off');
  assert.equal(appearance(runtime).modelList, 'flat');
  assert.equal(appearance(runtime).providerStripe, 'off');
  runtime.storage.set(key + 'provider-colors', '{"demo":"#fd315a"}');
  runtime.notifyStorage(key + 'provider-colors');
  assert.equal(appearance(runtime).providerColors.demo, '#fd315a');
  runtime.notifyStorage(key + 'motion');
  const next = harness({ storage: Object.fromEntries(runtime.storage) });
  next.exports.apply(next.ctx, {});
  for (const target of [runtime, next]) {
    assert.equal(appearance(target).modelList, 'flat');
    assert.equal(appearance(target).providerStripe, 'off');
    assert.equal(appearance(target).providerColors.demo, '#fd315a');
    target.dispose();
  }
});
