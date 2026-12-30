const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'src', 'menus.css'), 'utf8');
const bundle = fs.readFileSync(path.join(root, 'lib', 'client.js'), 'utf8');
const css = JSON.parse(bundle.match(/const CSS = ("(?:[^"\\]|\\.)*")/)?.[1] ?? '""');

test('menus.css is what the glyph script writes, and it ships in the bundle', () => {
  const before = source;
  execFileSync(process.execPath, [path.join(root, 'tools', 'menu-glyphs.cjs'), root]);
  assert.equal(fs.readFileSync(path.join(root, 'src', 'menus.css'), 'utf8'), before, 'regenerate src/menus.css with tools/menu-glyphs.cjs');
  assert.ok(css.includes(source.trim().slice(-120)));
});

test('every host menu is a graphite sheet in the chrome grey, its entries carry glyphs and invert under the pointer', () => {
  assert.match(source, /:is\(\[class\*="_surface"\]:has\(>\[class\*="_material"\]\),\[data-menu-material\]\)\{--dsw-alias-label-primary:var\(--mn-ink\)/);
  assert.match(source, /--mn-sheet:var\(--mf-panel\);--mn-ink:var\(--mf-text\);--mn-dim:var\(--mf-muted\);--mn-rule:var\(--mf-line-2\)/, 'the same grey as the chrome');
  assert.doesNotMatch(source, /C1FE04|--mn-lime|--mf-send/, 'black, white and grey only');
  assert.match(source, /\[class\*="_itemWrap"\]:nth-child\(8n\+1\)>:is\(\[role=menuitem\]/);
  assert.match(source, /:is\(:hover,:focus-visible,\[data-highlighted\]\):not\(:disabled\):not\(\[aria-disabled=true\]\)\{background:var\(--mn-ink\)!important;color:var\(--mn-sheet\)!important/);
});

test('the model menu is square tiles: settings, the plugin rows beside them, models and levels', () => {
  assert.match(source, /\[data-model-menu\]\[role=menu\]\[class\*="_settingsMenu"\]\{display:grid!important;grid-template-columns:repeat\(3,92px\)/);
  assert.ok(source.includes('[data-model-menu-pane]'), 'plugin rows such as the team switch are tiles too');
  assert.ok(source.includes('[data-model-menu] :is([data-slot],[data-slot-item]){display:contents}'), 'slot wrappers do not break the grid');
  assert.match(source, /aspect-ratio:1/);
  for (const tag of ["content:'TERMINAL'", "content:'LOADOUT'", "content:'CORE'", "content:'OPTION'"]) assert.ok(source.includes(tag), tag);
  assert.match(source, /padding:0 64px 0 10px;overflow:hidden;[^}]*text-overflow:ellipsis/, 'tag text keeps clear of the bar code');
});

test('choosing in the native menu plays the terminal sounds', () => {
  assert.match(bundle, /closest\?\.\('\[data-model-menu\] :is\(\[role=menuitem\],\[role=menuitemradio\]\)'\)/);
});

test('rows of menu-material lists (the composer / and @ menus) print in ink on the paper sheet, never in white', () => {
  const chrome = fs.readFileSync(path.join(root, 'src', 'chrome.css'), 'utf8');
  const rows = chrome.split('\n').filter(line => line.startsWith('html[data-acid-chrome=marathon] [data-menu-material]'));
  assert.ok(rows.length >= 5);
  assert.ok(!rows.some(line => line.includes('color:var(--mf-text)')), 'no white text in menu rows');
  assert.ok(rows.some(line => /\[role=option\]\)\{[^}]*color:var\(--mn-ink,#0B0C0D\)!important/.test(line)));
  assert.ok(rows.some(line => /:is\(:hover,:focus-visible,\[data-highlighted\]\)\{background:var\(--mn-ink,#0B0C0D\)!important;color:var\(--mn-sheet,#ECECE8\)!important/.test(line)));
  assert.match(source, /\[data-menu-material\]\)/, 'a surface marked as menu material is a paper sheet too');
});

test('the plus signs inside a shortcut are type, not menu rules, and stay clear of the sheet print', () => {
  assert.match(source, /\[class\*="_separator"\]:not\(kbd\)\{height:0/);
  assert.doesNotMatch(source, /\[class\*="_separator"\]\{/);
  assert.match(source, /\[class\*="_shortcutKeys"\]\{[^}]*background:var\(--mn-sheet\)/);
});

test('provider groups wrap the model tiles without breaking the three-column grid', () => {
  // DSH 0.4.0-rc.2 wraps each provider in a MenuGroup <section data-menu-group> with its own heading.
  // The tile grid must live on the section too, or the section itself becomes one grid cell and the
  // model buttons stack in one column.
  assert.match(source, /\[data-model-menu\]\[role=group\]:not\(\[class\*="_settingsMenu"\]\) \[class\*="_groups"\]\{display:grid!important;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(source, /\[class\*="_groups"\]>\[data-menu-group\]\{display:grid!important;grid-column:1\/-1;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(source, /\[data-menu-group\]>\[data-menu-group-heading\]\{grid-column:1\/-1\}/);
  assert.ok(source.includes('[data-menu-group]'), 'the rc.2 group wrapper is handled');
});

test('the WorkBuddy account list in the host native model menu stays a full-width stack of rows', () => {
  const marker = '[data-slot-item]:has(>button[role=menuitem]:not([data-model-menu-pane]))';
  assert.ok(source.includes(marker), 'the WorkBuddy multi-row slot item is detected');
  const rules = source.split('\n').filter(line => line.includes(marker));
  assert.ok(rules.some(line => line.includes('display:block!important;grid-column:1/-1')), 'the slot item spans the whole tile row');
  assert.ok(rules.some(line => line.includes('button[role=menuitemradio]') && line.includes('aspect-ratio:auto!important')), 'rows are full-width, not square tiles');
  assert.ok(rules.some(line => line.includes('small{display:block')), 'the served/credit small lines are styled');
  assert.ok(!rules.some(line => /\[data-slot-item\]\{display:block/.test(line)), 'slot items are not globally turned into blocks (agent-team keeps its tile)');
  assert.ok(!source.includes('[data-model-menu-pane]{display:block'), 'the agent-team summary is not targeted');
});

test('the native root model menu scrolls when tile head plus plugin rows exceed the host height cap', () => {
  // The host caps the menu at 360px with overflow:hidden. The skin's 92px tile head plus the
  // expanded WorkBuddy account list can exceed that, so the root pane must scroll instead of clipping.
  assert.match(source, /\[data-model-menu\]\[role=menu\]\[class\*="_settingsMenu"\]\{display:grid!important;grid-template-columns:repeat\(3,92px\);gap:6px;width:auto!important;overflow-y:auto!important/);
  assert.ok(source.includes('overscroll-behavior:contain'), 'the root pane keeps the wheel scroll contained');
});
