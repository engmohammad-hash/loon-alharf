/* Loon Al-Harf · product order form → WhatsApp.
   The form HTML is rendered from _build/products.json by _build/build_products.py.
   Hook for a live preview: listen to the "lh:order" event on the form;
   event.detail = { product, slug, values: { key: { k, label, value } } }.
   form.lhOrder() returns the same object at any time.
   preview.js (the live mockup + logo try-out) uses this hook and is fetched only when the form is near. */
(() => {
  'use strict';
  const WA = '966576724363';
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  $$('form[data-oform]').forEach(form => {
    const ar = (form.dataset.lang || document.documentElement.lang) !== 'en';
    const T = ar
      ? { pick: 'اختر ', type: 'اكتب ', name: 'اكتب اسمك', product: 'المنتج', nameL: 'الاسم', notes: 'ملاحظات', page: 'رابط المنتج:', w: 'العرض', h: 'الارتفاع', sep: '، ', logo: 'الشعار', logoV: 'جاهز عندي، رح أرسله هون بالمحادثة' }
      : { pick: 'Choose ', type: 'Enter ', name: 'Enter your name', product: 'Product', nameL: 'Name', notes: 'Notes', page: 'Product page:', w: 'Width', h: 'Height', sep: ', ', logo: 'Logo', logoV: 'ready, I will send it here in the chat' };
    const groups = $$('.ofs[data-key]', form);

    const visible = g => !g.hidden;
    const checked = g => $$('input[type=radio]:checked, input[type=checkbox]:checked', g);
    const moreOf = inp => inp.dataset.more ? form.querySelector('#' + inp.dataset.more) : null;

    const setBad = (g, bad, msg) => {
      g.classList.toggle('is-bad', bad);
      const err = g.querySelector('.ofs__err');
      if (err) { err.hidden = !bad; if (bad && msg) err.textContent = msg; }
      const rg = g.querySelector('[role=radiogroup],[role=group]');
      if (rg) rg.setAttribute('aria-invalid', String(bad));
    };

    /* value of one group for the message and for the preview */
    const valueOf = g => {
      const type = g.dataset.type;
      if (type === 'text' || type === 'number') {
        const i = g.querySelector('input,textarea'); const v = (i.value || '').trim();
        if (!v) return null;
        return { k: '', label: v, value: v + (g.dataset.unit ? ' ' + g.dataset.unit : '') };
      }
      const picked = checked(g);
      if (!picked.length) return null;
      const parts = picked.map(inp => {
        const label = inp.value;
        const box = moreOf(inp);
        if (!box) return label;
        const ins = $$('input', box).map(i => i.value.trim());
        if (inp.dataset.ctype === 'dims') {
          const [w, h] = ins;
          return (w || h) ? T.w + ' ' + (w || '?') + ' م × ' + T.h + ' ' + (h || '?') + ' م' : label;
        }
        if (inp.dataset.k === 'other') return ins[0] || label;
        return ins[0] ? label + ' (' + ins[0] + ')' : label;
      });
      if (!ar) parts.forEach((p, i) => { parts[i] = p.replace(/ م/g, ' m'); });
      return { k: picked.map(i => i.dataset.k).join(','), label: picked.map(i => i.value).join(T.sep), value: parts.join(T.sep) };
    };

    const state = () => {
      const values = {};
      groups.forEach(g => { if (visible(g)) { const v = valueOf(g); if (v) values[g.dataset.key] = v; } });
      return { product: form.dataset.product, slug: form.dataset.slug, values };
    };
    form.lhOrder = state;
    /* progress, chosen value next to each title, and the order summary */
    const bar = form.querySelector('[data-prog-bar]'), cnt = form.querySelector('[data-prog-n]'), tot = form.querySelector('[data-prog-total]');
    const sum = form.querySelector('[data-sum]'), sumEmpty = form.querySelector('[data-sum-empty]');
    const paint = s => {
      const req = groups.filter(g => visible(g) && g.hasAttribute('data-req'));
      const ok = req.filter(g => s.values[g.dataset.key]).length;
      if (tot) tot.textContent = req.length;
      if (cnt) cnt.textContent = ok;
      if (bar) bar.style.transform = 'scaleX(' + (req.length ? ok / req.length : 0) + ')';
      form.classList.toggle('is-complete', ok === req.length);
      groups.forEach(g => {
        const v = s.values[g.dataset.key];
        g.classList.toggle('is-set', !!v);
        const el = g.querySelector('.ofs__val'); if (el) el.textContent = v ? v.value : '';
      });
      if (sum) {
        sum.textContent = '';
        groups.forEach(g => {
          const v = s.values[g.dataset.key]; if (!v || g.dataset.key === 'notes') return;
          const dt = document.createElement('dt'); dt.textContent = g.dataset.label;
          const dd = document.createElement('dd'); dd.textContent = v.value;
          sum.append(dt, dd);
        });
        if (sumEmpty) sumEmpty.hidden = sum.childElementCount > 0;
      }
    };
    const emit = () => { const s = state(); paint(s); form.dispatchEvent(new CustomEvent('lh:order', { detail: s, bubbles: true })); };

    /* show/hide fields that depend on another choice (e.g. booklet pages) */
    const sync = () => {
      groups.forEach(g => {
        const dep = g.dataset.show; if (!dep) return;
        const [key, k] = dep.split(':');
        const on = !!form.querySelector('.ofs[data-key="' + key + '"] input[data-k="' + k + '"]:checked');
        if (g.hidden === !on) return;
        g.hidden = !on;
        if (!on) { $$('input', g).forEach(i => { if (i.type === 'radio' || i.type === 'checkbox') i.checked = false; else i.value = ''; }); setBad(g, false); }
      });
      $$('input[data-more]', form).forEach(inp => {
        const box = moreOf(inp); if (!box) return;
        box.hidden = !inp.checked;
        if (!inp.checked) $$('input', box).forEach(i => { i.value = ''; i.removeAttribute('aria-invalid'); });
      });
    };

    form.addEventListener('change', e => {
      const t = e.target;
      const g = t.closest('.ofs');
      if (t.type === 'checkbox' && t.checked && g) {
        if (t.dataset.none) checked(g).forEach(i => { if (i !== t) i.checked = false; });
        else checked(g).forEach(i => { if (i.dataset.none) i.checked = false; });
      }
      sync();
      if (g) setBad(g, false);
      if (t.dataset.more && t.checked) { const box = moreOf(t); const i = box && box.querySelector('input'); if (i) i.focus({ preventScroll: true }); }
      emit();
    });
    form.addEventListener('input', e => {
      const t = e.target;
      if (t.matches('input:not([type=radio]):not([type=checkbox]),textarea')) {
        t.removeAttribute('aria-invalid');
        const g = t.closest('.ofs'); if (g && g.classList.contains('is-bad')) setBad(g, false);
        emit();
      }
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      let first = null;
      const flag = (g, el, msg) => { setBad(g, true, msg); if (!first) first = el; };
      groups.forEach(g => {
        if (!visible(g)) return;
        const label = g.dataset.label;
        const type = g.dataset.type;
        if (type === 'one' || type === 'many') {
          const picked = checked(g);
          if (g.hasAttribute('data-req') && !picked.length) { flag(g, g.querySelector('input'), T.pick + label); return; }
          picked.forEach(inp => {
            const box = moreOf(inp);
            if (box && inp.dataset.creq) {
              $$('input', box).forEach(i => {
                const v = i.value.trim();
                const bad = !v || (i.type === 'number' && !(+v > 0));
                if (bad) { i.setAttribute('aria-invalid', 'true'); flag(g, i, T.type + (i.getAttribute('aria-label') || label)); }
              });
            }
          });
        } else if (g.hasAttribute('data-req')) {
          const i = g.querySelector('input,textarea');
          if (!i.value.trim()) { i.setAttribute('aria-invalid', 'true'); flag(g, i, g.dataset.key === 'name' ? T.name : T.type + label); }
        }
      });
      if (first) {
        first.focus({ preventScroll: true });
        (first.closest('.ofs') || first).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
        return;
      }
      const s = state();
      const lines = [form.dataset.intro, '', '*' + T.product + ':* ' + form.dataset.product];
      let tail = [];
      groups.forEach(g => {
        const v = s.values[g.dataset.key]; if (!v) return;
        const line = '*' + g.dataset.label + ':* ' + v.value;
        if (g.dataset.key === 'name' || g.dataset.key === 'notes') tail.push(line); else lines.push(line);
      });
      if (form.dataset.logo === '1') lines.push('*' + T.logo + ':* ' + T.logoV);
      if (tail.length) lines.push('', ...tail);
      if (form.dataset.url) lines.push('', T.page + ' ' + form.dataset.url);
      const url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n'));
      const w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (_) {} } else { location.href = url; }
      const done = form.querySelector('.oform__done'); if (done) done.hidden = false;
    });

    sync();
    paint(state());

    /* live preview: preview.js is fetched only when the form comes near the screen */
    const pvSrc = (document.querySelector('script[src*="order.js"]') || {}).src;
    if (pvSrc && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        io.disconnect();
        if (document.querySelector('script[data-lh-preview]')) return;
        const sc = document.createElement('script');
        sc.src = pvSrc.replace('order.js', 'preview.js'); sc.async = true; sc.dataset.lhPreview = '';
        document.head.appendChild(sc);
      }, { rootMargin: '800px 0px' });
      io.observe(form);
    }
  });
})();
