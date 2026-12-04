// dsh-question-acid · probe v2: what paints over the blank row, and where the text really sits.
(() => {
  const describe = (e) => {
    const s = getComputedStyle(e);
    return e.tagName + '.' + [...e.classList].join('.')
      + '{z' + s.zIndex + ',pos:' + s.position + ',bg:' + s.backgroundColor + ',op:' + s.opacity + ',pe:' + s.pointerEvents + '}';
  };
  const grab = () => {
    const rows = [...document.querySelectorAll('[data-option-row]')];
    if (!rows.length) return '';
    const card = document.querySelector('[data-question-key]');
    const slab = card && card.firstElementChild ? getComputedStyle(card.firstElementChild) : null;
    const head = 'skin=' + document.documentElement.hasAttribute('data-industrial-acid')
      + ' cardBg=' + (slab ? slab.backgroundColor : '-')
      + ' cardColor=' + (slab ? slab.color : '-')
      + ' focus=' + (document.activeElement ? describe(document.activeElement) : '-');
    const lines = rows.map((r, i) => {
      const b = r.getBoundingClientRect();
      const s = getComputedStyle(r);
      const rng = document.createRange();
      rng.selectNodeContents(r);
      const text = [...rng.getClientRects()].map((x) => [Math.round(x.left), Math.round(x.top), Math.round(x.width), Math.round(x.height)]);
      const widest = text.slice().sort((a, z) => z[2] - a[2])[0];
      const px = widest ? widest[0] + widest[2] / 2 : b.left + b.width / 2;
      const py = widest ? widest[1] + widest[3] / 2 : b.top + b.height / 2;
      const stack = document.elementsFromPoint(Math.round(px), Math.round(py));
      const line = r.querySelector('[data-option-line]');
      const ls = line ? getComputedStyle(line) : null;
      return i + ' "' + r.textContent.trim() + '" box=' + [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)].join(',')
        + ' hover=' + r.matches(':hover')
        + ' text=' + JSON.stringify(text)
        + ' paint=' + s.color + '/' + s.backgroundColor + '/op' + s.opacity + '/fill' + s.webkitTextFillColor
        + ' font=' + s.fontFamily + '@' + s.fontSize + '/ls' + s.letterSpacing + '/sh' + s.textShadow
        + ' line=' + (ls ? ls.color + '@' + ls.opacity : '-')
        + ' top=' + (stack[0] ? describe(stack[0]) : '-')
        + ' topInRow=' + (stack[0] ? r.contains(stack[0]) : '-')
        + ' stack=' + stack.slice(0, 5).map(describe).join(' > ');
    });
    return head + '\n' + lines.join('\n');
  };
  if (window.__w) clearInterval(window.__w);
  if (window.__w2) clearInterval(window.__w2);
  window.__grab2 = () => { const t = grab() || 'ROWS=0'; window.__probeLast2 = t; console.log(t); return t; };
  window.__w2 = setInterval(() => {
    if (!document.querySelectorAll('[data-option-row]').length) return;
    clearInterval(window.__w2);
    window.__w2 = 0;
    setTimeout(window.__grab2, 300);
  }, 100);
  return 'watcher2 armed';
})();
