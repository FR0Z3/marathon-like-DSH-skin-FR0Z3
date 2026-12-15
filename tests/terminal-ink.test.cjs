const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'src', 'skin.css'), 'utf8');
const bundle = fs.readFileSync(path.join(root, 'lib', 'client.js'), 'utf8');

test('the run-command terminal keeps readable ink in day mode', () => {
  // The host paints the terminal card dark in every mode and colours its text with
  // --dsw-alias-label-primary. The skin's day mode makes that dark ink, so the output vanished on the
  // dark card. The terminal gets its own light ink and dark surface, like the markdown code block.
  const rule = /html\[data-industrial-acid\] \[data-terminal\]\{([^}]+)\}/.exec(css);
  assert.ok(rule, 'the terminal rule exists');
  const body = rule[1];
  for (const token of [
    '--dsw-alias-markdown-code-block:#121711',
    '--dsw-alias-label-primary:#f0f0e6',
    '--dsw-alias-label-secondary:#cbd5bf',
    '--dsw-alias-label-tertiary:#a4b397',
  ]) {
    assert.ok(body.includes(token), token);
  }
  // The built client carries the rule too.
  assert.ok(bundle.includes('[data-terminal]{--dsw-alias-markdown-code-block:#121711'));
});
