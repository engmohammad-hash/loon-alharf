/* Product page: the product film follows the scroll.
   The section is generic: the film is picked from the page's own address, and the second step quotes the page's key specs,
   so the same markup works on every product page (and survives pages built from a template).
   Smooth on phones: all-key-frame films (any frame shows at once), one requestAnimationFrame loop that runs only while
   the section is on screen, and only transform/opacity change. Reduced motion or saved data: a still section. */
(() => {
  'use strict';
  const sec = document.querySelector('[data-pscroll]');
  if (!sec) return;
  const FILMS = ['business-cards', 'invoices', 'letterhead', 'notepads', 'folders', 'calendars', 'bristol-cards', 'envelopes',
    'packaging-boxes', 'paper-bags', 'paper-cups', 'stickers-labels', 'banners', 'signage', 'acrylic', 'steel-engraving',
    'stamps', 'flags', 'rollups-banners', 'popup-stands', 'shop-signs', 'brochures-flyers', 'promotional-gifts'];
  const VER = 1;
  const m = location.pathname.match(/product-([a-z0-9-]+)\.html/);
  const slug = m && m[1];
  if (!slug || FILMS.indexOf(slug) < 0) { sec.remove(); return; }

  const root = document.documentElement;
  const base = sec.dataset.base || '';
  const stage = sec.querySelector('.pscroll__stage');
  const img = stage.querySelector('img');
  const v = stage.querySelector('video');
  const steps = [...sec.querySelectorAll('.pscroll__step')];
  const dots = [...sec.querySelectorAll('.pscroll__dots i')];
  const track = sec.querySelector('.pscroll__track');
  const theme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');
  const poster = () => `${base}assets/img/scroll/${slug}-${theme()}.jpg?v=${VER}`;
  const film = () => `${base}assets/video/scroll/${slug}-${theme()}.mp4?v=${VER}`;

  // the page's own specs in step two
  const specs = [...document.querySelectorAll('.phero .keyspecs li')].map(li => li.textContent.trim()).filter(Boolean);
  const sp = sec.querySelector('[data-pscroll-specs]');
  if (sp && specs.length) sp.textContent = specs.join(' · ');

  img.src = poster();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection && navigator.connection.saveData);

  let loaded = false, ready = false, at = -1, waiting = false;
  const reveal = () => {
    ready = true; v.classList.add('is-on');
    if (still) { try { v.currentTime = Math.max(0, v.duration - .05); } catch (e) {} return; }
    if (at >= 0) { try { v.currentTime = at; } catch (e) {} at = -1; } else seek(true);
  };
  // iPhones fetch no frames (and paint no seeked frame) until the film has played: start it muted and stop it at once.
  // With Low Power Mode the start is refused until the visitor touches the page, so the first touch starts it.
  const wake = () => {
    const p = v.play();
    if (!p || !p.then) { v.pause(); reveal(); return; }
    p.then(() => { v.pause(); reveal(); }).catch(() => {
      if (v.readyState >= 2) { reveal(); return; }
      if (waiting) return; waiting = true;
      const tap = () => { removeEventListener('touchend', tap); removeEventListener('click', tap); waiting = false; if (!ready) wake(); };
      addEventListener('touchend', tap, { passive: true }); addEventListener('click', tap);
    });
  };
  const start = () => { ready = false; v.classList.remove('is-on'); v.preload = 'auto'; v.src = film(); v.load(); wake(); };
  const load = () => { if (loaded) return; loaded = true; start(); };

  // theme change: same frame, other film
  new MutationObserver(() => {
    img.src = poster();
    if (!loaded) return;
    at = v.currentTime; start();
  }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  // load when close
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { load(); near.disconnect(); } }, { rootMargin: '800px 0px' });
    near.observe(sec);
  } else load();

  if (still) { steps.forEach(s => s.classList.add('is-on')); return; }
  sec.classList.remove('is-static');

  let target = 0, cur = 0, raf = 0, on = false, idx = -1;
  const clamp = x => (x < 0 ? 0 : x > 1 ? 1 : x);
  const sticky = sec.querySelector('.pscroll__sticky');
  // 0 when the stage pins under the header, 1 when it lets go
  const progress = () => {
    const r = track.getBoundingClientRect();
    const top = parseFloat(getComputedStyle(sticky).top) || 0;
    const run = r.height - sticky.offsetHeight;
    return clamp((top - r.top) / (run > 1 ? run : 1));
  };
  const show = p => {
    sec.style.setProperty('--p', p.toFixed(4));
    sec.style.setProperty('--in', clamp(p * 6).toFixed(3));
    const i = p < .34 ? 0 : p < .68 ? 1 : 2;
    if (i !== idx) {
      idx = i;
      steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
      dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
    }
  };
  const seek = force => {
    if (!ready || !v.duration) return;
    const t = cur * (v.duration - .04);
    if (force || (!v.seeking && Math.abs(v.currentTime - t) > .012)) { try { v.currentTime = t; } catch (e) {} }
  };
  const tick = () => {
    raf = 0;
    cur += (target - cur) * .16;
    if (Math.abs(target - cur) < .0008) cur = target;
    show(cur); seek(false);
    if (on && cur !== target) raf = requestAnimationFrame(tick);
  };
  const kick = () => { target = progress(); if (!raf) raf = requestAnimationFrame(tick); };

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => {
      on = es.some(e => e.isIntersecting);
      if (on) { addEventListener('scroll', kick, { passive: true }); kick(); }
      else { removeEventListener('scroll', kick); if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    }).observe(sec);
  } else { on = true; addEventListener('scroll', kick, { passive: true }); }
  addEventListener('resize', kick, { passive: true });
  target = cur = progress(); show(cur);
})();
