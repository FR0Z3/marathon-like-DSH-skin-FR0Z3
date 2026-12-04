// dsh-question-acid · probe v4: are --q-acid / --q-ink a dark-on-dark pair?
(() => {
  const grab = () => {
    const card = document.querySelector('[data-question-key]');
    if (!card) return 'NO CARD';
    const st = getComputedStyle(card);
    const vars = ['--q-acid', '--q-ink', '--q-rule', '--acid-lime', '--acid-ink', '--acid-paper',
      '--acid-accent-display', '--acid-ws-context', '--acid-ws-context-fore', '--acid-accent-fore']
      .map((k) => k + '=' + (st.getPropertyValue(k).trim() || '(unset)')).join(' ');
    const rows = [...card.querySelectorAll('[data-option-row]')].map((r, i) => {
      const s = getComputedStyle(r);
      const b = getComputedStyle(r.querySelector('button') || r);
      const ac = r.querySelector('[aria-checked]');
      return i + ' "' + r.textContent.trim() + '" aria=' + (ac ? ac.getAttribute('aria-checked') : '-')
        + ' row=' + s.color + '/' + s.backgroundColor
        + ' btn=' + b.color + '/' + b.backgroundColor
        + ' bdT=' + s.borderTopColor + ' bdB=' + s.borderBottomColor;
    });
    return 'skin=' + document.documentElement.hasAttribute('data-industrial-acid') + '\n' + vars + '\n' + rows.join('\n');
  };
  window.__grab4 = () => { const t = grab(); window.__probeLast4 = t; console.log(t); return t; };
  return 'grab4 ready';
})();
