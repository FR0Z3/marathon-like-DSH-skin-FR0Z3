const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'src', 'menus.css'), 'utf8');
const client = fs.readFileSync(path.join(root, 'src', 'client.js'), 'utf8');
const bundle = fs.readFileSync(path.join(root, 'lib', 'client.js'), 'utf8');

test('menu decoration follows the host icon by default and stays an option', () => {
  // Auto (default, also when the attribute is not set yet): decoration only for rows without a host
  // SVG icon. Off hides it everywhere; On (no rule) keeps the pre-0.3.0 double mark.
  assert.ok(css.includes('html[data-acid-chrome=marathon][data-acid-menu-glyph=off]'));
  assert.ok(css.includes(':not([data-acid-menu-glyph=on]):not([data-acid-menu-glyph=off])'));
  assert.ok(css.includes(':has(svg):before{content:none!important}'));

  assert.ok(client.includes("MENU_GLYPH_PREF = 'dsh-industrial-acid-skin:menu-glyph'"));
  assert.ok(client.includes("'menuGlyph': '\u83dc\u5355\u88c5\u9970\u7b26\u53f7'"));
  assert.ok(client.includes("setAttribute('data-acid-menu-glyph', preferences.menuGlyph)"));
  assert.ok(client.includes("['auto','on','off']"));
  assert.ok(bundle.includes('data-acid-menu-glyph'));
});
