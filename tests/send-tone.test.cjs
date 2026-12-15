const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'src', 'client.js'), 'utf8');
const bundle = fs.readFileSync(path.join(root, 'lib', 'client.js'), 'utf8');
const chrome = fs.readFileSync(path.join(root, 'src', 'chrome.css'), 'utf8');

test('a hand-picked confirm key is a fork-only option that only applies while it is chosen', () => {
  // The value, its storage key and the default all travel with the other appearance preferences.
  assert.ok(source.includes("const SEND_COLOR_PREF = 'dsh-industrial-acid-skin:send-color';"));
  assert.ok(source.includes("sendTone: 'contract', sendColor: '#C1FE04', ...readLab()"));
  assert.ok(source.includes('sendColor:SEND_COLOR_PREF'));
  assert.ok(source.includes("try { const raw = localStorage.getItem(SEND_COLOR_PREF); const hex = normalizeHex(raw, null); if (hex) preferences.sendColor = hex; } catch {}"));
  assert.ok(source.includes("sendTone: ['contract','marathon','paper','custom'].includes(next.sendTone)"));
  assert.ok(source.includes('sendColor: normalizeHex(next.sendColor, preferences.sendColor)'));
  // The `custom` value is what brings the picker in; no other tone shows or applies it.
  assert.ok(source.includes("'sendTone.custom'"));
  assert.ok(source.includes("state.sendTone==='custom'&&h('div'"));
  assert.ok(source.includes("field:'sendTone.color'"));
  // The chosen colour and its computed ink are painted with the palette sheet.
  assert.ok(bundle.includes("';--acid-send-color:' + preferences.sendColor + ';--acid-send-ink:' + foreground(preferences.sendColor)"));
});

test('the custom tone paints itself from the two palette variables and outranks every contract rule', () => {
  const rules = chrome.split('\n').filter(line => line.includes('[data-acid-send-tone=custom]'));
  assert.equal(rules.length, 2, 'the key and its hover state');
  assert.match(rules[0], /background:var\(--acid-send-color/);
  assert.match(rules[0], /color:var\(--acid-send-ink/);
  assert.match(rules[0], /border-color:var\(--acid-send-color/);
  assert.match(rules[1], /:hover/);
  // Three attributes on the root beat the per-contract rules' two.
  for (const line of rules) assert.ok(line.startsWith('html[data-acid-chrome=marathon][data-industrial-acid][data-acid-send-tone=custom]'));
});
