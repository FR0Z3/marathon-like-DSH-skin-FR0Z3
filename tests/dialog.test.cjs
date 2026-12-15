const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'src', 'shell.js'), 'utf8');
const planar = fs.readFileSync(path.join(root, 'src', 'planar.css'), 'utf8');
const bundle = fs.readFileSync(path.join(root, 'lib', 'client.js'), 'utf8');

test('the colour dialogs leave the masthead drag region, so their close key clicks', () => {
  // The masthead is the window drag region (-webkit-app-region: drag). A dialog rendered inside it
  // started under that strip, so its heading dragged the window instead of clicking; a double click
  // there maximized the window, and only then did the close key work. The dialog is portalled to
  // <body> and additionally marked no-drag.
  assert.ok(planar.includes('-webkit-app-region:drag'), 'the masthead still owns window dragging');
  assert.match(planar, /\.acid-dialog\{-webkit-app-region:no-drag\}/);
  assert.ok(shell.includes('// @fork dialog-portal'));
  assert.ok(shell.includes("createPortal(h('dialog',"));
  assert.ok(shell.includes(',document.body);'), 'the portal target is the document body');
  const layer = shell.slice(shell.indexOf('// @fork dialog-portal'), shell.indexOf('// @endfork', shell.indexOf('// @fork dialog-portal')));
  assert.ok(layer.includes("className:'acid-dialog '"), 'the same dialog element is portalled');
  assert.ok(layer.includes('acid-dialog-heading'), 'the heading and its close key move with it');
  // The built client carries the portal, not just the source.
  assert.ok(bundle.includes("createPortal(h('dialog',"));
});
