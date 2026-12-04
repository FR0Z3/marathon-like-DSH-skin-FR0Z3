// dsh-question-acid · probe v3: the skin's per-button .acid-fx layer vs the option text.
(() => {
  const cs = (el) => {
    if (!el) return '-';
    const s = getComputedStyle(el);
    return [s.color, s.backgroundColor, 'op' + s.opacity, 'vis' + s.visibility, 'z' + s.zIndex, 'pos' + s.position,
      'iso' + s.isolation, 'filt' + s.filter, 'fill' + s.webkitTextFillColor].join('/');
  };
  const anim = (el) => {
    if (!el) return '-';
    return el.getAnimations().map((a) => a.playState + '@' + Math.round(a.currentTime || 0)).join(',') || 'none';
  };
  const pseudo = (el, p) => {
    if (!el) return '-';
    const s = getComputedStyle(el, p);
    if (s.content === 'none') return 'none';
    return [s.content, 'op' + s.opacity, 'bg' + s.backgroundColor, 'bd' + s.borderTopWidth + ' ' + s.borderTopColor,
      'inset' + s.inset].join('/');
  };
  const grab = () => {
    const rows = [...document.querySelectorAll('[data-option-row]')];
    if (!rows.length) return 'ROWS=0';
    const card = document.querySelector('[data-question-key]');
    const slab = card && card.firstElementChild ? getComputedStyle(card.firstElementChild) : null;
    const head = 'skin=' + document.documentElement.hasAttribute('data-industrial-acid')
      + ' cardBg=' + (slab ? slab.backgroundColor : '-')
      + ' cardColor=' + (slab ? slab.color : '-');
    const lines = rows.map((r, i) => {
      const btn = r.querySelector('button');
      const copy = r.querySelector('span[class*="optionCopy"]');
      const fx = btn ? btn.querySelector(':scope > .acid-fx') : null;
      const fill = fx ? fx.querySelector('.acid-press-fill') : null;
      const outline = fx ? fx.querySelector('.acid-press-outline') : null;
      const corners = fx ? [...fx.querySelectorAll('.acid-hover-corner')].map((c) => getComputedStyle(c).opacity).join('') : '-';
      return i + ' "' + r.textContent.trim() + '"'
        + ' fb=' + (btn ? btn.dataset.acidFeedback : '-')
        + ' btn=' + cs(btn)
        + ' copy=' + cs(copy)
        + ' fx=' + cs(fx)
        + ' fill=' + cs(fill) + ' anim=' + anim(fill)
        + ' outline=' + cs(outline) + ' anim=' + anim(outline)
        + ' corners=' + corners
        + ' rowPS=' + pseudo(r, '::before') + '|' + pseudo(r, '::after')
        + ' btnPS=' + pseudo(btn, '::before') + '|' + pseudo(btn, '::after')
        + ' copyPS=' + pseudo(copy, '::before') + '|' + pseudo(copy, '::after');
    });
    return head + '\n' + lines.join('\n');
  };
  window.__grab3 = () => { const t = grab(); window.__probeLast3 = t; console.log(t); return t; };
  return 'grab3 ready';
})();
