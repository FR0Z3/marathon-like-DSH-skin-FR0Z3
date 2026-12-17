const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const font = name => fs.readFileSync(path.join(root, 'assets/fonts', name)).toString('base64');
const css = (fs.readFileSync(path.join(root, 'src/skin.css'), 'utf8') + '\n' + fs.readFileSync(path.join(root,'src/planar.css'),'utf8') + '\n' + fs.readFileSync(path.join(root,'src/model-controls.css'),'utf8') + '\n' + fs.readFileSync(path.join(root,'src/accepted-motion.css'),'utf8') + '\n' + fs.readFileSync(path.join(root,'src/sidebar-next.css'),'utf8'))
  .concat('\n', fs.readFileSync(path.join(root, 'src/token-activity.css'), 'utf8'))
  .concat('\n', fs.readFileSync(path.join(root, 'src/marathon.css'), 'utf8'))
  .concat('\n', fs.readFileSync(path.join(root, 'src/chrome.css'), 'utf8'))
  // DSH 0.3's session panel, on the chrome tokens (so PAPER and the contracts follow).
  .concat('\n', fs.readFileSync(path.join(root, 'src/session-panel.css'), 'utf8'))
  // Every host menu as a Marathon sheet; DSH 0.3's model menu as square tiles.
  .concat('\n', fs.readFileSync(path.join(root, 'src/menus.css'), 'utf8'))
  // Every host key (Button, Switch, Checkbox, segmented controls, pills) re-cut as a Marathon key.
  .concat('\n', fs.readFileSync(path.join(root, 'src/buttons.css'), 'utf8'))
  // Day mode (PAPER) reuses the chrome's tokens with paper and ink swapped, so it follows chrome.css.
  .concat('\n', fs.readFileSync(path.join(root, 'src/paper.css'), 'utf8'))
  // Contract mode (合约) re-points the same chrome tokens per faction, so it follows PAPER.
  .concat('\n', fs.readFileSync(path.join(root, 'src/faction.css'), 'utf8'))
  // The contract's hold on the sidebar and the motion (faction.css is generated; this one is not).
  .concat('\n', fs.readFileSync(path.join(root, 'src/faction-house.css'), 'utf8'))
  // Picking a company and signing with it.
  .concat('\n', fs.readFileSync(path.join(root, 'src/house-link.css'), 'utf8'))
  // @fork echo-build
  .concat('\n', fs.readFileSync(path.join(root, 'src/dpsk.css'), 'utf8'))
  // @endfork
  // The question panel is authored as its own file so it can be tuned without touching the shell.
  // It is concatenated last on purpose: its rules are meant to win ties against the shell's
  // generic button/header rules, and it introduces no `Prefix_local` token for the hash rewriter.
  .concat('\n', fs.readFileSync(path.join(root, 'src/question-acid.css'), 'utf8'))
  // @fork material-lab-css — the lab's own layout rules; no media in the app.
  .concat('\n', fs.readFileSync(path.join(root, 'src/material-lab.css'), 'utf8'))
  // @endfork
  .replaceAll('__GRID_WOFF2__', font('eventide-grid.woff2'))
  .replaceAll('__SIGNAL_WOFF2__', font('eventide-signal.woff2'))
  .replaceAll('__CIPHER_OTF__', font('acid-cipher.otf'));
const svg = fs.readFileSync(path.join(root, 'assets/masthead.svg'), 'utf8');
const source = fs.readFileSync(path.join(root, 'src/client.js'), 'utf8')
  // @fork material-lab-build
  .replace('/*__MATERIAL_LAB__*/', () => fs.readFileSync(path.join(root,'src/material-lab.js'),'utf8'))
  // @endfork
  .replace('/*__WORKSPACE_CORE__*/', fs.readFileSync(path.join(root,'src/workspaces.js'),'utf8'))
  .replace('/*__MODULE_MAP__*/', () => fs.readFileSync(path.join(root, 'src/module-map.cjs'), 'utf8').replace(/^'use strict';\n/, ''))
  .replace('/*__MOTION_CORE__*/', fs.readFileSync(path.join(root,'src/accepted-motion.js'),'utf8') + '\n' + fs.readFileSync(path.join(root,'src/motion.js'),'utf8') + '\n' + fs.readFileSync(path.join(root,'src/dot-motion.js'),'utf8'))
  .replace('/*__SHELL_CORE__*/', fs.readFileSync(path.join(root,'src/shell.js'),'utf8'))
  .replace('/*__SIDEBAR_CORE__*/', fs.readFileSync(path.join(root,'src/sidebar-next.js'),'utf8'))
  .replace('/*__MODEL_CORE__*/', fs.readFileSync(path.join(root,'src/max-berserk.js'),'utf8') + '\n' + fs.readFileSync(path.join(root,'src/model-controls.js'),'utf8') + '\n' + fs.readFileSync(path.join(root,'src/model-core.js'),'utf8'))
  .replace('"__SYMBOL_SVG__"',JSON.stringify(fs.readFileSync(path.join(root,'assets/symbol.svg'),'utf8').replace(/^<svg[^>]*>|<\/svg>$/g,'')))
  .replace('/*__MARATHON_CORE__*/', () => ['marathon-core.js', 'marathon-stage.js', 'marathon.js'].map(name => fs.readFileSync(path.join(root, 'src', name), 'utf8')).join('\n'))
  // @fork echo-build
  .replace('/*__PALETTE_CORE__*/', () => [
    'palette', 'dpsk', 'faction', 'faction-house', 'house-line', 'house-link', 'house-films',
    'house-board', 'ground', 'ground-scenes', 'dpsk-echo', 'return-film', 'zone-intro', 'sound',
    // @fork relay-build
    'relay-intro'
    // @endfork
  ].map(name => fs.readFileSync(path.join(root, 'src', name + '.js'), 'utf8')).join('\n'))
  // @endfork
  .replace('/*__TOKEN_ACTIVITY_CORE__*/', fs.readFileSync(path.join(root, 'src/token-activity-core.js'), 'utf8').replace(/^export /gm, '') + '\n' + fs.readFileSync(path.join(root, 'src/token-activity.js'), 'utf8'))
  .replace('__INTERFACE_OGG__', () => fs.readFileSync(path.join(root, 'assets/interface.ogg')).toString('base64'))
  .replace('__ZONE_ENTRY_OGG__', () => fs.readFileSync(path.join(root, 'assets/zone-entry.ogg')).toString('base64'))
  // @fork relay-build
  .replace('__RELAY_B5_OGG__', () => fs.readFileSync(path.join(root, 'assets/relay-b5.ogg')).toString('base64'))
  .replace('__RELAY_B3_OGG__', () => fs.readFileSync(path.join(root, 'assets/relay-b3.ogg')).toString('base64'))
  // @endfork
  .replace('"__SKIN_CSS__"', JSON.stringify(css))
  .replace('"__MASTHEAD_SVG__"', JSON.stringify(svg));
// Every module prefix the stylesheet is authored against. The runtime refuses to paint a
// partial mapping, so it needs the complete expected set rather than "whatever resolved".
const authoredPrefixes = [...new Set([...css.matchAll(/\.((?:_?[A-Za-z0-9][A-Za-z0-9_-]*?)_[a-z][A-Za-z0-9]*)/g)]
  .map(match => match[1].slice(0, match[1].lastIndexOf('_'))))].sort();
// Modules that own the shell: the frame grid, the sidebar tree, the workspace list and the
// composer. Everything else (settings, plugin manager, deliverables) loads on demand, so making
// the paint wait for those would hold the skin back until the user opens that page.
const STRUCTURAL = new Set(['mP3x-q', 'wtg9ga', 'GAkraW', 'wnFoaW', 'RlGAzG', 'GRgSLq', 'Dc7zOa', 'WOwLGG', 'OUqwTW']);
const structuralPrefixes = authoredPrefixes.filter(prefix => STRUCTURAL.has(prefix));
fs.mkdirSync(path.join(root, 'lib'), { recursive: true });
// @fork atomic-bundle
// Write through a temp file and rename: writeFileSync truncates first, and a host that reads the
// bundle while it is being rebuilt sees a partial file, fails the import and falls back to the
// native controls until the next reload.
const bundle = source.replace('__AUTHORED_MODULES__', JSON.stringify(authoredPrefixes)).replace('__STRUCTURAL_MODULES__', JSON.stringify(structuralPrefixes));
const bundlePath = path.join(root, 'lib/client.js'), tempPath = bundlePath + '.tmp';
fs.writeFileSync(tempPath, bundle);
fs.renameSync(tempPath, bundlePath);
// @endfork
for (const name of ['token-activity-core.js', 'token-activity-host.js', 'subagents-host.js', 'desktop-icon-host.js', 'desktop-icon.ps1']) fs.copyFileSync(path.join(root, 'src', name), path.join(root, 'lib', name));
console.log(JSON.stringify({ clientBytes: Buffer.byteLength(source), fontsEmbedded: 3, harnessLetters: [...svg.matchAll(/data-harness-letter="([A-Z])"/g)].map(x => x[1]).join('') }));
