// dsh-question-acid · blank-row probe (read-only: writes no CSS, changes no DOM).
// Card open + blank row selected in Elements ($0) -> paste this in Console -> paste back the JSON.
(() => {
  const KEEP = /^(color|background.*|opacity|visibility|display|text-fill-color|-webkit-text-fill-color|text-shadow|filter|mix-blend-mode|font-family|font-size|line-height|font-weight|letter-spacing|text-transform|text-indent|position|z-index|overflow.*|height|max-height|min-height|transform|clip-path|content|pointer-events)$/;

  const decls = (st) => {
    const a = [];
    for (let i = 0; i < st.length; i += 1) {
      const p = st[i];
      if (KEEP.test(p)) a.push(p + ':' + st.getPropertyValue(p).replace(/\s+/g, ' '));
    }
    return a.join(';');
  };

  const rulesFor = (el) => {
    const hits = [];
    const walk = (list, prefix) => {
      for (const rule of list) {
        try {
          if (rule.selectorText !== undefined) {
            if (el.matches(rule.selectorText)) {
              const body = decls(rule.style);
              if (body) hits.push(prefix + rule.selectorText.replace(/\s+/g, ' ') + '{' + body + '}');
            }
          } else if (rule.cssRules) {
            if (rule.media && !matchMedia(rule.media.mediaText).matches) continue;
            walk(rule.cssRules, prefix + (rule.media ? '@media ' + rule.media.mediaText + ' ' : ''));
          }
        } catch (e) { /* keep going: one bad rule must not hide the rest */ }
      }
    };
    for (const sheet of document.styleSheets) {
      try { walk(sheet.cssRules, ''); } catch (e) { hits.push('[sheet locked ' + (sheet.href || 'inline') + ']'); }
    }
    return hits;
  };

  const textRects = (el) => {
    const out = [];
    const it = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = it.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      out.push({
        t: n.nodeValue.trim().replace(/\s+/g, ' '),
        p: n.parentElement.tagName + '.' + [...n.parentElement.classList].join('.'),
        r: [...r.getClientRects()].map((x) => [Math.round(x.left), Math.round(x.top), Math.round(x.width), Math.round(x.height)]),
      });
    }
    return out;
  };

  const cs = (el, pseudo) => {
    const st = getComputedStyle(el, pseudo || null);
    return {
      color: st.color, bg: st.backgroundColor, op: st.opacity, vis: st.visibility,
      disp: st.display, h: st.height, font: st.fontFamily + '/' + st.fontSize,
      fill: st.webkitTextFillColor, z: st.zIndex,
    };
  };

  const box = (el) => {
    const r = el.getBoundingClientRect();
    return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
  };

  const who = (el) => (el ? el.tagName + '.' + [...el.classList].join('.') : 'null');

  const up = (el, stop) => {
    const out = [];
    let c = el.parentElement;
    for (let i = 0; c && c !== stop && i < 8; i += 1, c = c.parentElement) {
      const st = getComputedStyle(c);
      out.push(who(c) + '{h:' + st.height + ';ov:' + st.overflowY + ';pos:' + st.position + '}');
    }
    return out;
  };

  const card = document.querySelector('[data-question-key]');
  const rows = [...document.querySelectorAll('[data-option-row]')];
  const sel = typeof $0 !== 'undefined' && $0 ? $0 : null;
  const selRow = sel && sel.closest ? sel.closest('[data-option-row]') : null;

  const vars = {};
  if (card) {
    const st = getComputedStyle(card);
    for (const k of ['--q-acid', '--q-ink', '--q-rule', '--acid-lime', '--acid-ink', '--acid-mono',
      '--acid-ws-context', '--acid-ws-context-fore', '--dsw-alias-bg-layer-1', '--dsw-alias-label-primary']) {
      vars[k] = st.getPropertyValue(k).replace(/\s+/g, ' ');
    }
  }

  const out = {
    skin: document.documentElement.hasAttribute('data-industrial-acid'),
    acidStyles: [...document.querySelectorAll('style')].filter((s) => s.textContent.includes('data-question-key')).length,
    picked: selRow ? rows.indexOf(selRow) : -1,
    focusRow: document.activeElement && document.activeElement.closest
      ? rows.indexOf(document.activeElement.closest('[data-option-row]')) : -1,
    vars,
    rows: rows.map((r, i) => {
      const b = box(r);
      const hit = document.elementFromPoint(b[0] + b[2] / 2, b[1] + b[3] / 2);
      return {
        i,
        t: r.textContent.replace(/\s+/g, ' ').trim(),
        box: b,
        self: cs(r),
        after: cs(r, '::after').content,
        clip: { clientH: r.clientHeight, scrollH: r.scrollHeight, scrollTop: r.scrollTop, up: up(r, card) },
        texts: textRects(r),
        checked: [...r.querySelectorAll('[aria-checked]')].map((e) => who(e) + '=' + e.getAttribute('aria-checked')),
        onTop: hit ? who(hit) + ' inRow=' + r.contains(hit) : 'none',
        rules: rulesFor(r),
        lineRules: r.querySelector('[data-option-line]') ? rulesFor(r.querySelector('[data-option-line]')) : [],
      };
    }),
  };

  window.__qp = out;
  const json = JSON.stringify(out, null, 1);
  if (typeof copy === 'function') { copy(json); console.log('__qp 已复制到剪贴板 (' + json.length + ' 字符)'); }
  console.log(out);
  return out;
})();
