/* ==========================================================================
   شركة لون الحرف للطباعة — main.js
   No libraries. Opening sheet (glass exit), films, dark mode, scroll-down reveal (data-anim),
   count-up numbers, WhatsApp forms, opening hours, menu, gallery, filters.
   Works for Arabic (rtl) and English (ltr) pages.
   ========================================================================== */
(() => {
  'use strict';
  window.__lh = true;
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const EN = root.lang === 'en';
  const RTL = root.dir !== 'ltr';
  const WA = '966576724363';
  const TZ = 'Asia/Riyadh';
  const tr = (ar, en) => (EN ? en : ar);
  const store = {
    get: (s, k) => { try { return window[s].getItem(k); } catch (_) { return null; } },
    set: (s, k, v) => { try { window[s].setItem(k, v); } catch (_) {} }
  };

  /* ---------- dark mode ---------- */
  const themeBtn = $('.theme-tog');
  const syncTheme = () => { if (themeBtn) themeBtn.setAttribute('aria-pressed', String(root.dataset.theme === 'dark')); };
  syncTheme();
  if (themeBtn) themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    store.set('localStorage', 'lh-theme', next);
    syncTheme();
  });


  /* ---------- sky: twinkling stars (dark) / twinkling ink dots (light) ---------- */
  const sky = $('.sky');
  if (sky && sky.getContext) {
    const ctx = sky.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const INK = ['0,160,220', '226,0,122', '255,209,0', '201,162,74', '201,162,74'];
    let W = 0, H = 0, dpr = 1, dots = [], dark = false, raf = 0, last = 0;
    const build = () => {
      dpr = 1;
      W = innerWidth; H = innerHeight;
      sky.width = Math.round(W * dpr); sky.height = Math.round(H * dpr);
      dark = root.dataset.theme === 'dark';
      const n = Math.round(W * H / (dark ? 5200 : 8500));
      dots = Array.from({ length: n }, () => {
        const big = Math.random() < (dark ? .07 : .05);
        return {
          x: Math.random() * W, y: Math.random() * H, big,
          r: dark ? (big ? 1.3 + Math.random() * .9 : .45 + Math.random() * .85) : (big ? 2.4 + Math.random() * 1.2 : .9 + Math.random() * 1.4),
          c: dark ? (Math.random() < .3 ? '197,204,216' : '255,255,255') : INK[Math.floor(Math.random() * INK.length)],
          a: dark ? .35 + Math.random() * .4 : .16 + Math.random() * .26,
          amp: dark ? .25 + Math.random() * .35 : .1 + Math.random() * .18,
          s: .45 + Math.random() * 1.5, p: Math.random() * 6.283
        };
      });
    };
    /* Drawing is batched by colour and brightness level: no gradients and only a
       handful of fill calls per frame, so it stays cheap on laptops whose canvas
       runs without GPU help. */
    const LV = 6;
    const draw = t => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const k = t / 1000;
      const buckets = new Map();
      const get = (c, a) => {
        const l = Math.max(1, Math.min(LV, Math.round(a * LV)));
        const key = c + l;
        let b = buckets.get(key);
        if (!b) { b = { c, l, rects: [], path: new Path2D(), arcs: 0 }; buckets.set(key, b); }
        return b;
      };
      for (const d of dots) {
        const a = Math.max(0, Math.min(1, d.a + d.amp * Math.sin(k * d.s + d.p)));
        if (a < .06) continue;
        const b = get(d.c, a);
        if (d.r < 1) b.rects.push(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
        else { b.path.moveTo(d.x + d.r, d.y); b.path.arc(d.x, d.y, d.r, 0, 6.283); b.arcs++; }
        if (d.big) {
          const h = get(d.c, a * (dark ? .2 : .16));
          h.path.moveTo(d.x + d.r * 2.6, d.y); h.path.arc(d.x, d.y, d.r * 2.6, 0, 6.283); h.arcs++;
          if (dark) {
            const L = d.r * 4.2 * (.6 + a * .5), sp = get(d.c, a * .75);
            sp.rects.push(d.x - L, d.y - .35, L * 2, .7, d.x - .35, d.y - L, .7, L * 2);
          }
        }
      }
      buckets.forEach(b => {
        ctx.fillStyle = 'rgba(' + b.c + ',' + (b.l / LV).toFixed(2) + ')';
        for (let i = 0; i < b.rects.length; i += 4) ctx.fillRect(b.rects[i], b.rects[i + 1], b.rects[i + 2], b.rects[i + 3]);
        if (b.arcs) ctx.fill(b.path);
      });
    };
    let scrolling = 0;
    addEventListener('scroll', () => { scrolling = performance.now(); }, { passive: true });
    const loop = t => {
      raf = requestAnimationFrame(loop);
      if (t - last < 50 || t - scrolling < 180) return;
      last = t; draw(t);
    };
    const start = () => { cancelAnimationFrame(raf); build(); if (still) draw(0); else raf = requestAnimationFrame(loop); };
    start();
    let rt, lw = innerWidth, lh = innerHeight;
    addEventListener('resize', () => {
      if (innerWidth === lw && Math.abs(innerHeight - lh) < 140) return;
      lw = innerWidth; lh = innerHeight;
      clearTimeout(rt); rt = setTimeout(start, 200);
    });
    new MutationObserver(start).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }

  /* ---------- scroll-down animation + count-up ---------- */
  const countUp = el => {
    const end = +el.dataset.count;
    if (!end || el.dataset.done) return;
    el.dataset.done = '1';
    const t0 = performance.now(), dur = 1600;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };
  const startReveal = () => {
    if (!root.classList.contains('anim')) return;
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('[data-count]', e.target).forEach(countUp);
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    $$('[data-anim]').forEach(el => {
      const items = el.dataset.anim === 'group' ? [...el.children] : [el];
      items.forEach((it, i) => {
        it.classList.add('anim-item');
        if (items.length > 1) it.style.setProperty('--i', i % 8);
        io.observe(it);
      });
    });
  };

  /* ---------- opening sheet: first visit of a session only (html.intro, set in <head>) ----------
     The entrance is CSS. Here: the bar follows the page's real loading, then the finished sheet is painted onto a
     canvas, struck above the logo, cracks run out, and it breaks into shards that fly towards the viewer and fall
     away, uncovering the page. Every moving part is transform / opacity. */
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let revealed = false;
  const reveal = () => { if (!revealed) { revealed = true; startReveal(); } };
  const ld = $('#ld');
  if (ld && root.classList.contains('intro')) intro(ld);
  else { if (ld) ld.remove(); reveal(); }

  function intro(ld) {
    const d = document, NS = 'http://www.w3.org/2000/svg';
    const READY = 3610, EXIT = 3680, BAR0 = 2640, BAR1 = 3540, LATEST = 9000;
    const pct = $('.ld-pct', ld), bar = $('.ld-bar i', ld);
    const glow = $('.ld-glow', ld), a0 = glow.getAnimations ? glow.getAnimations()[0] : null;
    const t0 = performance.now() - (a0 && a0.currentTime ? +a0.currentTime : 0);   // when the entrance began
    const now = () => performance.now() - t0;
    const css = n => getComputedStyle(ld).getPropertyValue(n).trim();
    // ripples sit on the centres of the four dots
    $$('.ld-dot', ld).forEach(dot => {
      const b = dot.getBBox(), c = d.createElementNS(NS, 'circle');
      c.setAttribute('cx', b.x + b.width / 2); c.setAttribute('cy', b.y + b.height / 2); c.setAttribute('r', b.width / 2);
      c.setAttribute('class', 'ld-rip ' + [...dot.classList].find(k => /^k\d$/.test(k)));
      dot.before(c);
    });
    // the bar: the entrance's own timing, held back by the page's real loading
    const imgs = $$('img').filter(i => i.loading !== 'lazy');
    let got = imgs.filter(i => i.complete).length;
    imgs.forEach(i => { if (!i.complete) ['load', 'error'].forEach(ev => i.addEventListener(ev, () => { got++; }, { once: true })); });
    const real = () => document.readyState === 'complete' ? 1 : .2 + .7 * (imgs.length ? got / imgs.length : 1);
    const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    let shown = 0, raf = 0, phase = 0;
    const tick = () => {
      const t = now();
      const want = Math.min(ease(Math.min(1, Math.max(0, (t - BAR0) / (BAR1 - BAR0)))), t > LATEST ? 1 : real());
      shown = Math.max(shown, shown + (want - shown) * .25);
      if (want - shown < .002) shown = want;
      bar.style.transform = 'scaleX(' + shown.toFixed(4) + ')';
      pct.textContent = Math.round(shown * 100) + '%';
      if (!phase && t >= READY && shown >= 1) { phase = 1; prep(); }
      if (phase < 2) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const load = svg => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    const NOISE = "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .45 0 0 0 0 .38 0 0 0 .09 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>";
    const clear = (x, c) => { x.fillStyle = c; const s = x.fillStyle; return /^#/.test(s) ? s + '00' : s.replace(/[\d.]+\)$/, '0)'); };
    const rand = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    // every text run of an element, drawn where the browser laid it out
    const words = (x, el) => {
      const w = d.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) {
        const txt = n.data.trim(); if (!txt) continue;
        const host = n.parentElement, s = getComputedStyle(host), rg = d.createRange(); rg.selectNodeContents(n);
        const b = rg.getBoundingClientRect(), rtl = s.direction === 'rtl';
        x.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
        x.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
        x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left'; x.textBaseline = 'alphabetic';
        const m = x.measureText(txt), y = b.top + m.fontBoundingBoxAscent;
        if (host.tagName === 'EM') {   // the gold (or silver) words carry their own gradient
          const g = x.createLinearGradient(b.left, 0, b.right, 0);
          (css('--metal-t').match(/#[0-9a-f]{6}\s+[\d.]+%/gi) || []).forEach(st => { const p = st.split(/\s+/); g.addColorStop(parseFloat(p[1]) / 100, p[0]); });
          x.fillStyle = g;
        } else x.fillStyle = s.color;
        x.fillText(txt, rtl ? b.right : b.left, y);
      }
    };
    // the finished sheet, painted onto a canvas (device pixels, at most 2x)
    const snap = () => {
      const W = innerWidth, H = innerHeight, r = Math.min(2, devicePixelRatio || 1);
      const cv = d.createElement('canvas'); cv.width = Math.round(W * r); cv.height = Math.round(H * r);
      const x = cv.getContext('2d'); x.scale(r, r);
      const mark = $('.ld-mark', ld), word = $('.ld-word', ld), mr = mark.getBoundingClientRect(), wr = word.getBoundingClientRect();
      const inkN = css('--ink-n'), inkS = css('--ink-s'), ser = new XMLSerializer();
      const m = mark.cloneNode(true);
      $$('.ld-ghost,.ld-rip,defs,[clip-path]', m).forEach(e => e.remove());
      $$('.n,.s', m).forEach(e => e.setAttribute('fill', e.classList.contains('n') ? inkN : inkS));
      [m, ...$$('*', m)].forEach(e => { e.removeAttribute('class'); e.removeAttribute('style'); });
      m.setAttribute('width', mr.width); m.setAttribute('height', mr.height); m.setAttribute('xmlns', NS);
      const sym = d.getElementById('lh-word'), w = word.cloneNode(false);
      w.innerHTML = sym.innerHTML; w.setAttribute('viewBox', sym.getAttribute('viewBox'));
      w.removeAttribute('class'); w.removeAttribute('style'); w.setAttribute('width', wr.width); w.setAttribute('height', wr.height); w.setAttribute('xmlns', NS);
      const ws = ser.serializeToString(w).replace(/var\(--lw-n[^)]*\)/g, inkN).replace(/var\(--lw-s[^)]*\)/g, inkS);
      return Promise.all([load(ser.serializeToString(m)), load(ws), load(NOISE)]).then(im => {
        const cx = W / 2, cy = H * .46, rx = W * .75, ry = H * .85;   // the paper: radial-gradient(75% 85% at 50% 46%)
        x.save(); x.translate(cx, cy); x.scale(1, ry / rx);
        let g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, css('--paper')); g.addColorStop(.34, css('--paper')); g.addColorStop(1, css('--paper-2'));
        x.fillStyle = g; x.fillRect(-cx, -cy * rx / ry, W, H * rx / ry); x.restore();
        x.fillStyle = x.createPattern(im[2], 'repeat'); x.fillRect(0, 0, W, H);
        const gl = glow.getBoundingClientRect(), gr = gl.width / 2, gx = gl.left + gr, gy = gl.top + gl.height / 2;
        g = x.createRadialGradient(gx, gy, 0, gx, gy, gr); g.addColorStop(0, css('--glow')); g.addColorStop(1, clear(x, css('--glow')));
        x.fillStyle = g; x.fillRect(gl.left, gl.top, gl.width, gl.height);
        ['o', 'i'].forEach(k => {   // the two frames, rounded: each is drawn half on each door, one rectangle on the sheet
          const els = $$('.ld-rule.' + k, ld), rs = els.map(e => e.getBoundingClientRect());
          if (!rs.length) return;
          const st = getComputedStyle(els[0], '::before'), l = Math.min(...rs.map(r => r.left)), r = Math.max(...rs.map(r => r.right));
          const rr = Math.max(parseFloat(st.borderTopLeftRadius) || 0, parseFloat(st.borderTopRightRadius) || 0);
          x.strokeStyle = st.borderTopColor; x.lineWidth = 1; x.beginPath();
          if (x.roundRect) x.roundRect(l + .5, rs[0].top + .5, r - l - 1, rs[0].height - 1, rr); else x.rect(l + .5, rs[0].top + .5, r - l - 1, rs[0].height - 1);
          x.stroke();
        });
        x.drawImage(im[0], mr.left, mr.top, mr.width, mr.height);
        x.drawImage(im[1], wr.left, wr.top, wr.width, wr.height);
        words(x, $('.ld-tag', ld));
        const bb = $('.ld-bar', ld).getBoundingClientRect();
        x.fillStyle = getComputedStyle($('.ld-bar', ld)).backgroundColor; x.fillRect(bb.left, bb.top, bb.width, bb.height);
        g = x.createLinearGradient(bb.right, 0, bb.left, 0);
        [[0, '--c'], [.3, '--m'], [.58, '--y'], [1, '--ink-s']].forEach(s => g.addColorStop(s[0], css(s[1])));
        x.fillStyle = g; x.fillRect(bb.left, bb.top, bb.width, bb.height);
        words(x, pct);
        words(x, $('.ld-latin', ld));
        return cv;
      });
    };
    let X = null;   // the exit's parts: cracks, shards and the flash
    const prepGlass = cv => {
      const W = innerWidth, H = innerHeight, r = cv.width / W, small = W < 700, rnd = rand(11);
      const px = W * .5, py = H * (small ? .36 : .42);   // where it is struck: just above the logo's middle
      const R = Math.hypot(Math.max(px, W - px), Math.max(py, H - py));
      const N = small ? 11 : 15, RING = [0, .05, .12, .21, .33, .48, .68, .9, 1.4];
      const A = []; let i, k;
      for (i = 0; i < N; i++) A.push((i + (rnd() - .5) * .75) / N * Math.PI * 2 - Math.PI / 2);
      const P = A.map(a => RING.map((f, k) => {
        if (!k) return [px, py];
        const j = k === RING.length - 1 ? 1 : 1 + (rnd() - .5) * .26, aa = a + (rnd() - .5) * .1;
        return [px + Math.cos(aa) * f * R * j, py + Math.sin(aa) * f * R * j];
      }));
      const svg = d.createElementNS(NS, 'svg'); svg.setAttribute('class', 'ld-crack'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      const lines = [];
      const path = (pts, delay, dur) => {
        const dd = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
        ['w', 'k'].forEach(c => {
          const e = d.createElementNS(NS, 'path'); e.setAttribute('d', dd); e.setAttribute('class', c); e.setAttribute('pathLength', '1');
          e.style.strokeDasharray = '1 1'; e.style.strokeDashoffset = '1'; svg.appendChild(e); lines.push([e, delay, dur]);
        });
      };
      for (i = 0; i < N; i++) path(P[i].slice(0, RING.length - 1), rnd() * 40, 170 + rnd() * 90);
      for (k = 1; k < RING.length - 2; k++) for (i = 0; i < N; i++) if (k < 3 || rnd() < .72) path([P[i][k], P[(i + 1) % N][k]], 90 + k * 34 + rnd() * 30, 70);
      const box = d.createElement('div'); box.className = 'ld-shards'; box.style.perspectiveOrigin = px + 'px ' + py + 'px';
      const polys = [];
      for (i = 0; i < N; i++) {
        const a = P[i], b = P[(i + 1) % N];
        for (k = 1; k < RING.length; k++) {
          if (k === 1) { polys.push([a[0], a[1], b[1]]); continue; }
          const q = [a[k - 1], a[k], b[k], b[k - 1]];
          if (k >= 3 && rnd() < .6) { if (rnd() < .5) polys.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); else polys.push([q[0], q[1], q[3]], [q[1], q[2], q[3]]); }
          else polys.push(q);
        }
      }
      const edge = css('--edge'), edge2 = css('--edge-2'), shards = [];
      polys.forEach(pl => {
        const xs = pl.map(p => p[0]), ys = pl.map(p => p[1]);
        const bx = Math.max(-2, Math.floor(Math.min(...xs))), by = Math.max(-2, Math.floor(Math.min(...ys)));
        const bw = Math.min(W + 2, Math.ceil(Math.max(...xs))) - bx, bh = Math.min(H + 2, Math.ceil(Math.max(...ys))) - by;
        if (bw < 2 || bh < 2) return;
        const c = d.createElement('canvas'); c.width = Math.ceil(bw * r); c.height = Math.ceil(bh * r);
        c.style.cssText = 'left:' + bx + 'px;top:' + by + 'px;width:' + bw + 'px;height:' + bh + 'px';
        const x = c.getContext('2d'); x.scale(r, r); x.translate(-bx, -by);
        x.beginPath(); pl.forEach((p, j) => x[j ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath();
        x.save(); x.clip(); x.drawImage(cv, 0, 0, W, H);
        x.lineWidth = 2.2; x.strokeStyle = edge2; x.stroke();   // the cut edge of the glass: a dark line and a light one
        x.lineWidth = 1.1; x.strokeStyle = edge; x.stroke();
        x.restore();
        const gx = xs.reduce((s, v) => s + v, 0) / xs.length, gy = ys.reduce((s, v) => s + v, 0) / ys.length;
        c.style.transformOrigin = (gx - bx).toFixed(1) + 'px ' + (gy - by).toFixed(1) + 'px';
        box.appendChild(c);
        shards.push({ el: c, x: gx, y: gy });
      });
      const flash = d.createElement('span'); flash.className = 'ld-flash'; flash.style.left = px + 'px'; flash.style.top = py + 'px';
      X = { svg, box, flash, lines, shards, px, py, R, small, rnd: rand(29) };
    };
    const goGlass = () => {
      const o = (el, kf, opt) => el.animate(kf, Object.assign({ fill: 'both' }, opt));
      ld.append(X.svg, X.box, X.flash);
      const BREAK = 400;
      // the blow: a flash where it lands and a short shudder
      o(X.flash, [{ opacity: 0, transform: 'scale(.15)' }, { opacity: 1, transform: 'scale(.7)', offset: .18 }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 520, easing: 'ease-out' });
      o(ld, [{ transform: 'none' }, { transform: 'translate(-5px,3px)' }, { transform: 'translate(4px,-3px)' }, { transform: 'translate(-2px,2px)' }, { transform: 'translate(1px,-1px)' }, { transform: 'none' }], { duration: 260, fill: 'none' });
      X.lines.forEach(l => o(l[0], [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: l[2], delay: l[1], easing: 'cubic-bezier(.2,.6,.3,1)' }));
      // the sheet's own layers give way to the shards in one frame
      const swap = (el, a, b) => o(el, [{ opacity: a }, { opacity: b }], { duration: 1, delay: BREAK });
      $$('.ld-door,.ld-center,.ld-seam', ld).forEach(el => swap(el, 1, 0));
      swap(X.svg, 1, 0); swap(X.box, 0, 1);
      const rnd = X.rnd, G = X.small ? 1900 : 2600; let last = 0;
      X.shards.forEach(s => {
        const dx = s.x - X.px, dy = s.y - X.py, dist = Math.hypot(dx, dy) || 1, ux = dx / dist, uy = dy / dist, near = Math.exp(-dist / (X.R * .35));
        const sp = (X.small ? 160 : 260) + (X.small ? 520 : 900) * near + rnd() * 160;
        const vx = ux * sp, vy = uy * sp - (120 + rnd() * 180) * near, vz = 180 + 760 * near + rnd() * 160;
        const wx = (rnd() - .5) * 520 * (.4 + near), wy = (rnd() - .5) * 520 * (.4 + near), wz = (rnd() - .5) * 200;
        const dur = 1250 + rnd() * 250, kf = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14 * dur / 1000;
          kf.push({ transform: 'translate3d(' + (vx * t).toFixed(1) + 'px,' + (vy * t + G * t * t / 2).toFixed(1) + 'px,' + Math.min(900, vz * t).toFixed(1) + 'px) rotateX(' + (wx * t).toFixed(1) + 'deg) rotateY(' + (wy * t).toFixed(1) + 'deg) rotateZ(' + (wz * t).toFixed(1) + 'deg)' });
        }
        const delay = BREAK + dist * .16;
        last = Math.max(last, delay + dur);
        o(s.el, kf, { duration: dur, delay, easing: 'linear' });
      });
      const first = $('main') && $('main').firstElementChild;   // the page settles as the glass falls away
      if (first) first.animate([{ transform: 'scale(1.03)' }, { transform: 'none' }], { duration: 1500, delay: BREAK, easing: 'cubic-bezier(.16,1,.3,1)' });
      return last;
    };
    const done = () => { ld.remove(); root.classList.remove('intro', 'intro-out'); reveal(); };
    let gone = false;
    const go = () => {
      if (gone) return;
      gone = true; phase = 2; cancelAnimationFrame(raf);
      bar.style.transform = 'none'; pct.textContent = '100%';
      ld.style.right = 'auto'; ld.style.width = innerWidth + 'px';   // the scrollbar comes back now: the sheet keeps its width
      root.classList.add('intro-out');
      if (!X) { done(); return; }
      const end = goGlass();
      setTimeout(reveal, 450);
      setTimeout(done, end + 80);
    };
    const prep = () => {
      const at = () => setTimeout(go, Math.max(0, EXIT - now()));
      snap().then(prepGlass).then(at, at);   // if painting fails, the sheet simply goes
    };
    setTimeout(() => { if (phase < 2) { phase = 1; go(); } }, LATEST + 3000);   // never keep anyone waiting
  }

  /* ---------- header + back to top ---------- */
  const top = $('.top'), totop = $('.totop');
  const onScroll = () => {
    if (top) top.classList.toggle('is-scrolled', scrollY > 10);
    if (totop) {
      const h = document.documentElement.scrollHeight - innerHeight;
      totop.style.setProperty('--p', h > 0 ? (scrollY / h).toFixed(3) : 0);
      totop.classList.toggle('is-on', scrollY > 600);
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (totop) totop.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- WhatsApp ---------- */
  const waUrl = msg => 'https://wa.me/' + WA + (msg ? '?text=' + encodeURIComponent(msg) : '');
  $$('[data-wa]').forEach(a => { a.href = waUrl(a.dataset.wa); });

  /* ---------- opening hours (always Riyadh time) ---------- */
  let HOURS = {};
  try { HOURS = JSON.parse(($('#lh-hours') || {}).textContent || '{}'); } catch (_) {}
  const DAYS = EN ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const riyadh = () => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const g = t => (p.find(x => x.type === t) || {}).value;
    return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday')), min: (+g('hour') % 24) * 60 + +g('minute') };
  };
  const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const clock = s => { let [h, m] = s.split(':').map(Number); const pm = h >= 12; h = h % 12 || 12; return h + ':' + String(m).padStart(2, '0') + ' ' + (pm ? tr('م', 'PM') : tr('ص', 'AM')); };
  const status = () => {
    const { day, min } = riyadh();
    const today = HOURS[day] || [];
    const now = today.find(([a, b]) => min >= toMin(a) && min < toMin(b));
    if (now) return { open: true, text: tr('مفتوح الآن · يغلق ', 'Open now · closes ') + clock(now[1]), day };
    const later = today.find(([a]) => toMin(a) > min);
    if (later) return { open: false, text: tr('مغلق الآن · يفتح ', 'Closed · opens ') + clock(later[0]), day };
    for (let i = 1; i <= 7; i++) {
      const d = (day + i) % 7, r = HOURS[d];
      if (r && r.length) return { open: false, text: tr('مغلق الآن · يفتح ', 'Closed · opens ') + (i === 1 ? tr('غداً', 'tomorrow') : DAYS[d]) + ' ' + clock(r[0][0]), day };
    }
    return { open: false, text: tr('مغلق الآن', 'Closed'), day };
  };
  const paintStatus = () => {
    const s = status();
    $$('[data-status]').forEach(el => {
      el.classList.toggle('is-open', s.open);
      el.classList.toggle('is-closed', !s.open);
      const t = $('span', el); if (t) t.textContent = s.text;
    });
    $$('[data-day]').forEach(el => el.classList.toggle('is-today', +el.dataset.day === s.day));
  };
  paintStatus();
  setInterval(paintStatus, 60000);

  // Arabic-Indic and Persian digits typed on an Arabic keyboard become 0-9
  const digits = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0);

  /* ---------- quote forms → WhatsApp (window.open runs synchronously) ---------- */
  $$('form[data-wa-form]:not([data-order])').forEach(form => {
    const req = $$('[required]', form);
    req.forEach(f => f.addEventListener('input', () => f.removeAttribute('aria-invalid')));
    form.addEventListener('submit', e => {
      e.preventDefault();
      let first = null;
      req.forEach(f => {
        if (f.type === 'tel') f.value = digits(f.value);
        const v = f.value.trim();
        const bad = !v || (f.type === 'tel' && !/^[+\d\s()-]{8,}$/.test(v));
        f.setAttribute('aria-invalid', String(bad));
        if (bad && !first) first = f;
      });
      if (first) { first.focus(); return; }
      const lines = [form.dataset.waForm];
      $$('[data-label]', form).forEach(f => { const v = f.value.trim(); if (v) lines.push('• ' + f.dataset.label + ': ' + v); });
      const url = waUrl(lines.join('\n'));
      const w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (_) {} } else { location.href = url; }
      const done = $('.form__done', form); if (done) done.hidden = false;
    });
  });

  /* ---------- product order form: options as chips, a live "proof" of the order, sent as one WhatsApp message ---------- */
  $$('form[data-order]').forEach(form => {
    const sets = $$('.ofs[data-f]', form);
    const req = $$('[required]', form);
    const sep = tr('، ', ', ');
    const value = fs => {
      if (!$('.ochips', fs)) {   // a box the client types in
        const box = $('.oin__box', fs), u = $('.oin__unit', fs), v = box ? box.value.trim() : '';
        return v ? v + (u ? ' ' + u.textContent : '') : '';
      }
      return $$('input:checked', fs).map(i => {
        if (!i.hasAttribute('data-custom')) return i.value;
        const x = $('.ofs__more .oin__box', fs), t = x ? x.value.trim() : '';
        return t ? i.value + ': ' + t : i.value;
      }).join(sep);
    };
    const picked = (f, i) => {
      const src = sets.find(x => x.dataset.f === f);
      const inp = src && $('input[data-i="' + i + '"]', src);
      return !!(inp && inp.checked);
    };
    // the numbers follow what is on screen: a hidden field leaves no gap
    const number = () => $$('.ofs', form).filter(fs => !fs.hidden).forEach((fs, k) => { const n = $('.ofs__n', fs); if (n) n.textContent = String(k + 1).padStart(2, '0'); });
    const sync = () => { sets.forEach(fs => {
      const row =$('[data-row="' + fs.dataset.f + '"]', form);
      if (fs.dataset.show) {
        const [f, i] = fs.dataset.show.split(':');
        fs.hidden = !picked(f, i);
        if (row) row.hidden = fs.hidden;
      }
      const more = $('.ofs__more', fs);
      if (more) {
        const open = !!$('input[data-custom]:checked', fs);
        if (more.hidden === open) { more.hidden = !open; if (open) $('input', more).focus({ preventScroll: true }); }
      }
      const dd = row && $('dd', row);
      if (dd) { const v = fs.hidden ? '' : value(fs); dd.textContent = v || '—'; dd.toggleAttribute('data-empty', !v); }
    }); number(); };
    form.addEventListener('change', e => {
      const t = e.target;
      if (t.type === 'checkbox' && t.checked) {   // "none" clears the other extras, and any extra clears "none"
        $$('input[type=checkbox]', t.closest('.ofs')).forEach(o => { if (o !== t && (t.hasAttribute('data-none') || o.hasAttribute('data-none'))) o.checked = false; });
      }
      sync();
    });
    const done = $('.form__done', form), count = $('.obar [data-count]', form);
    const tally = () => {
      if (!count) return;
      const shown = sets.filter(fs => !fs.hidden);
      count.textContent = shown.filter(fs => value(fs)).length + ' / ' + shown.length;
    };
    const showErr = (f, bad) => {
      f.setAttribute('aria-invalid', String(bad));
      const err = document.getElementById(f.getAttribute('aria-describedby') || '');
      if (err) err.hidden = !bad;
    };
    form.addEventListener('input', e => {
      const t = e.target;
      if (t.getAttribute('aria-invalid') === 'true') showErr(t, false);
      if (done) done.hidden = true;
      sync(); tally();
    });
    form.addEventListener('change', () => { if (done) done.hidden = true; tally(); });
    sync(); tally();
    form.addEventListener('submit', e => {
      e.preventDefault();
      let first = null;
      req.forEach(f => {
        if (f.type === 'tel') f.value = digits(f.value);
        const v = f.value.trim();
        const bad = !v || (f.type === 'tel' && !/^[+\d\s()-]{8,}$/.test(v));
        showErr(f, bad);
        if (bad && !first) first = f;
      });
      if (first) { first.focus(); return; }
      const lines = [form.dataset.waForm];
      sets.forEach(fs => { if (fs.hidden) return; const v = value(fs); if (v) lines.push('• ' + fs.dataset.label + ': ' + v); });
      $$('.ofs--you [data-label]', form).forEach(f => { const v = f.value.trim(); if (v) lines.push('• ' + f.dataset.label + ': ' + v); });
      lines.push(tr('• صفحة المنتج: ', '• Product page: ') + location.href.split('#')[0]);
      const url = waUrl(lines.join('\n'));
      const w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (_) {} if (done) done.hidden = false; } else { location.href = url; }
    });
    // phones: while the form is on screen, a bar keeps the proof's count and the send button in reach
    const bar = $('.obar', form);
    if (bar && 'IntersectionObserver' in window) {
      const peek = $('.obar__peek', bar), osum = $('.osum', form);
      peek.addEventListener('click', () => osum.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }));
      new IntersectionObserver(es => {
        const on = es[0].isIntersecting;
        root.classList.toggle('in-order', on);
        bar.setAttribute('aria-hidden', String(!on));
        $$('button', bar).forEach(b => { b.tabIndex = on ? 0 : -1; });
      }, { rootMargin: '0px 0px -35% 0px' }).observe($('.oform__fields', form));
    }
  });

  /* ---------- mobile menu ---------- */
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = open => {
    root.classList.toggle('menu-open', open);
    if (burger) { burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? tr('إغلاق القائمة', 'Close menu') : tr('فتح القائمة', 'Open menu')); }
    if (menu) menu.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  if (burger) burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  if (menu) $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('resize', () => { if (innerWidth > 1100 && root.classList.contains('menu-open')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); if (burger) burger.focus(); } });

  /* ---------- home page: the logo scrolls back to the top instead of reloading ---------- */
  if (document.body.dataset.page === 'index') {
    $$('.brand').forEach(a => a.addEventListener('click', e => {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // keep "open in new tab"
      e.preventDefault();
      if (root.classList.contains('menu-open')) setMenu(false);
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    }));
  }

  /* ---------- testimonials: buttons + mouse drag ---------- */
  $$('.quotes').forEach(q => {
    const track = $('.quotes__track', q);
    const step = () => (track.firstElementChild ? track.firstElementChild.offsetWidth : 300) + 20;
    const dir = RTL ? -1 : 1;
    const prev = $('[data-q="prev"]', q), next = $('[data-q="next"]', q);
    if (prev) prev.addEventListener('click', () => track.scrollBy({ left: -dir * step(), behavior: 'smooth' }));
    if (next) next.addEventListener('click', () => track.scrollBy({ left: dir * step(), behavior: 'smooth' }));
    let down = false, sx = 0, sl = 0, moved = false;
    track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 4) { moved = true; track.classList.add('is-drag'); }
      track.scrollLeft = sl - dx;
    });
    addEventListener('pointerup', () => { if (!down) return; down = false; track.classList.remove('is-drag'); });
    track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  });

  /* ---------- lightbox ---------- */
  const lightbox = (() => {
    const el = document.createElement('div');
    el.className = 'lb';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', tr('معرض الصور', 'Image gallery'));
    const ico = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    const right = 'M9 6l6 6-6 6', left = 'M15 6l-6 6 6 6';
    el.innerHTML = '<div class="lb__bar"><span class="lb__count ltr"></span><button class="lb__btn lb__close" type="button" aria-label="' + tr('إغلاق المعرض', 'Close gallery') + '">' + ico('M6 6l12 12M18 6L6 18') + '</button></div>'
      + '<div class="lb__stage"><img alt="" decoding="async">'
      + '<button class="lb__btn lb__prev" type="button" aria-label="' + tr('الصورة السابقة', 'Previous image') + '">' + ico(RTL ? right : left) + '</button>'
      + '<button class="lb__btn lb__next" type="button" aria-label="' + tr('الصورة التالية', 'Next image') + '">' + ico(RTL ? left : right) + '</button></div>'
      + '<p class="lb__cap" aria-live="polite"></p>';
    document.body.appendChild(el);
    const img = $('img', el), cap = $('.lb__cap', el), count = $('.lb__count', el), stage = $('.lb__stage', el);
    let items = [], i = 0, back = null, shut = 0;
    const show = n => {
      i = (n + items.length) % items.length;
      const it = items[i];
      img.src = it.href; img.alt = it.alt; cap.textContent = it.cap; count.textContent = (i + 1) + ' / ' + items.length;
    };
    const close = () => { el.classList.remove('is-open'); shut = performance.now(); document.body.style.overflow = $('dialog[open]') ? 'hidden' : ''; if (back) back.focus(); };
    const open = (list, n, from) => {
      items = list; back = from;
      const host = (from && from.closest('dialog')) || document.body;
      if (el.parentNode !== host) host.appendChild(el);
      show(n);
      el.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      $('.lb__close', el).focus();
    };
    $('.lb__close', el).addEventListener('click', close);
    $('.lb__prev', el).addEventListener('click', () => show(i - 1));
    $('.lb__next', el).addEventListener('click', () => show(i + 1));
    el.addEventListener('click', e => { if (e.target === el || e.target === stage) close(); });
    document.addEventListener('keydown', e => {
      if (!el.classList.contains('is-open')) return;
      const fwd = RTL ? 'ArrowLeft' : 'ArrowRight', bwd = RTL ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === fwd) show(i + 1);
      else if (e.key === bwd) show(i - 1);
      else if (e.key === 'Tab') { const f = $$('button', el); const k = f.indexOf(document.activeElement); e.preventDefault(); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    });
    let sx = null;
    stage.addEventListener('pointerdown', e => { sx = e.clientX; });
    stage.addEventListener('pointerup', e => {
      if (sx === null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 50) show((dx > 0) === RTL ? i + 1 : i - 1);
    });
    return { open, busy: () => el.classList.contains('is-open') || performance.now() - shut < 200 };
  })();
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-gallery] a[data-lb]');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const links = $$('a[data-lb]', a.closest('[data-gallery]')).filter(l => !l.closest('[hidden]'));
    const dark = root.dataset.theme === 'dark';   // a picture with a dark version (data-dark) opens in the current theme
    const list = links.map(l => { const im = $('img', l); return { href: (dark && l.dataset.dark) || l.getAttribute('href'), alt: im ? im.alt : '', cap: l.dataset.cap || (im ? im.alt : '') }; });
    lightbox.open(list, Math.max(0, links.indexOf(a)), a);
  });

  /* ---------- films: the hero's, and the products' "how it's made" ----------
     Posters show first; nothing plays for visitors who asked for reduced motion or to save data. Each film comes in a
     light and a dark version ({t} in its data-* address), like the rest of the site. */
  const quiet = still || !!(navigator.connection && navigator.connection.saveData);
  const theme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');
  const play = v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  const onLoad = fn => { if (document.readyState === 'complete') setTimeout(fn, 150); else addEventListener('load', () => setTimeout(fn, 150), { once: true }); };

  // the hero: a 24 s seamless loop; on a change of theme or layout a second film takes over at the same moment
  const heroVid = $('.hero__vid');
  if (heroVid && !quiet) {
    const narrow = matchMedia('(max-width:900px)');
    const pick = () => (narrow.matches ? heroVid.dataset.mobile : heroVid.dataset.desktop).replace('{t}', theme());
    let vid = heroVid, seen = true, want = '';
    const show = v => v.addEventListener('playing', () => {
      v.classList.add('is-on');
      if (v !== vid) { const old = vid; vid = v; setTimeout(() => old.remove(), 1000); }
    }, { once: true });
    const load = () => {
      const src = pick();
      if (src === want) return;
      want = src;
      if (!vid.getAttribute('src')) { vid.preload = 'auto'; vid.src = src; show(vid); if (seen) play(vid); return; }
      const nv = vid.cloneNode(false);
      nv.classList.remove('is-on'); nv.preload = 'auto'; nv.src = src;
      nv.addEventListener('loadedmetadata', () => { try { nv.currentTime = (vid.currentTime + .25) % (nv.duration || 24); } catch (_) {} }, { once: true });
      show(nv); vid.after(nv);
      if (seen) play(nv);
    };
    const all = () => $$('.hero__vid');
    new IntersectionObserver(es => { seen = es[0].isIntersecting; all().forEach(v => { if (seen && v.getAttribute('src')) play(v); else v.pause(); }); }).observe($('.hero'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) all().forEach(v => v.pause()); else if (seen) all().forEach(v => { if (v.getAttribute('src')) play(v); }); });
    onLoad(() => {
      load();
      new MutationObserver(load).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      if (narrow.addEventListener) narrow.addEventListener('change', load);
    });
  }

  // a product film: loads its theme's version on demand, plays from the top, rests on its last frame (= the poster)
  const film = v => {
    const src = () => v.dataset.film.replace('{t}', theme());
    const prime = () => { const s = src(); if (v.dataset.cur !== s) { v.dataset.cur = s; v.preload = 'auto'; v.src = s; v.classList.remove('is-on'); } };
    v.addEventListener('playing', () => v.classList.add('is-on'));
    return {
      prime,
      start() { prime(); try { v.currentTime = 0; } catch (_) {} play(v); },
      stop() { v.classList.remove('is-on'); setTimeout(() => { if (!v.classList.contains('is-on')) v.pause(); }, 360); },
      retheme() { if (v.dataset.cur && v.dataset.cur !== src()) { v.pause(); v.classList.remove('is-on'); v.removeAttribute('src'); delete v.dataset.cur; v.load(); } }
    };
  };
  const films = [];
  new MutationObserver(() => films.forEach(f => f.retheme())).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  // in the cards: with a mouse, it plays while the pointer is on the card; on touch, each time the card comes into view
  const cardVids = quiet ? [] : $$('.pcard__vid');
  if (cardVids.length) {
    const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.__film.prime(); near.unobserve(e.target); } }), { rootMargin: '300px 0px' });
    const view = new IntersectionObserver(es => es.forEach(e => { const f = e.target.__film; if (e.intersectionRatio >= .6) f.start(); else f.stop(); }), { threshold: [0, .6] });
    onLoad(() => cardVids.forEach(v => {
      const f = v.__film = film(v); films.push(f);
      const card = v.closest('.pcard');
      if (!mouse) near.observe(v);
      if (mouse) { card.addEventListener('mouseenter', f.start); card.addEventListener('mouseleave', f.stop); }
      else view.observe(v);
    }));
  }

  // the works film (window or product page): plays once when shown; the button plays it again
  const worksFilm = fig => {
    const v = $('.wk__vid', fig), f = film(v);
    films.push(f);
    v.addEventListener('ended', () => fig.classList.add('is-done'));
    const run = () => { fig.classList.remove('is-done'); f.start(); };
    $('.wk__replay', fig).addEventListener('click', run);
    if (quiet) fig.classList.add('is-done');
    return { run: () => { if (!quiet) run(); }, stop: () => v.pause() };
  };
  $$('.wk-inline .wk__film').forEach(fig => {
    const w = worksFilm(fig);
    let shown = false;
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !shown) { shown = true; w.run(); } else if (!e.isIntersecting) { shown = false; w.stop(); } }), { threshold: .5 }).observe(fig);
  });

  /* the product page's "how it's made": pinned while the visitor scrolls through it; the scroll drives the film.
     Asking a <video> to jump shows one picture per wheel notch (about 8 a second on an old laptop), so the film is
     unpacked here instead (WebCodecs): its pictures are decoded a group of ten at a time, a little ahead of where the
     scroll is going, kept for both directions, and drawn one after the other on a canvas while the film glides to the
     scroll position. Browsers without WebCodecs move the <video>, with the same glide. */
  const films_ = new Map();   // address -> the opened file (both themes stay at hand)
  const openFilm = url => {
    if (!films_.has(url)) films_.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(unpack).catch(e => { films_.delete(url); throw e; }));
    return films_.get(url);
  };
  // a plain MP4 (one H.264 track, no re-ordered pictures: what product_films.py writes) -> where each picture's data is
  function unpack(buf) {
    const d = new DataView(buf), u32 = o => d.getUint32(o);
    const find = (name, a, b) => {
      for (let o = a; o + 8 <= b;) {
        let n = u32(o), h = 8;
        if (n === 1) { n = u32(o + 8) * 4294967296 + u32(o + 12); h = 16; } else if (!n) n = b - o;
        if (String.fromCharCode(d.getUint8(o + 4), d.getUint8(o + 5), d.getUint8(o + 6), d.getUint8(o + 7)) === name) return [o + h, o + n];
        o += n;
      }
      return null;
    };
    const need = (name, r) => { const x = find(name, r[0], r[1]); if (!x) throw new Error('no ' + name); return x; };
    const stbl = ['moov', 'trak', 'mdia', 'minf', 'stbl'].reduce((r, n) => need(n, r), [0, buf.byteLength]);
    if (find('ctts', stbl[0], stbl[1])) throw new Error('re-ordered pictures');
    const e = need('stsd', stbl)[0] + 8, c = need('avcC', [e + 86, e + u32(e)]);
    const desc = new Uint8Array(buf, c[0], c[1] - c[0]);
    const sz = need('stsz', stbl)[0], n = u32(sz + 8), same = u32(sz + 4);
    const size = Array.from({ length: n }, (_, i) => same || u32(sz + 12 + i * 4));
    const co = need('stco', stbl)[0], sc = need('stsc', stbl)[0], runs = u32(sc + 4), at = [];
    for (let k = 0, i = 0; k < u32(co + 4); k++) {
      let r = 0; while (r + 1 < runs && u32(sc + 8 + (r + 1) * 12) <= k + 1) r++;
      for (let q = u32(sc + 12 + r * 12), o = u32(co + 8 + k * 4); q-- && i < n; i++) { at.push(o); o += size[i]; }
    }
    const ss = need('stss', stbl)[0], gops = Array.from({ length: u32(ss + 4) }, (_, i) => u32(ss + 8 + i * 4) - 1);
    return {
      n, at, size, gops, data: new Uint8Array(buf),
      config: { codec: 'avc1.' + [1, 2, 3].map(i => desc[i].toString(16).padStart(2, '0')).join(''), codedWidth: d.getUint16(e + 32), codedHeight: d.getUint16(e + 34), description: desc, optimizeForLatency: true }
    };
  }
  // the unpacked pictures around the film's current place, and the canvas they are drawn on
  const reel = (cv, ready, failed) => {
    const g = cv.getContext('2d', { alpha: false }), pics = new Map(), full = new Set();
    let F = null, dec = null, busy = false, near = 0, dir = 1, copies = false, run = 0;
    const gop = i => { let k = F.gops.length - 1; while (k && F.gops[k] > i) k--; return k; };
    const empty = () => { pics.forEach(p => p.close()); pics.clear(); full.clear(); };
    const stop = () => { run++; busy = false; empty(); if (dec && dec.state !== 'closed') { try { dec.close(); } catch (_) {} } dec = null; };
    // some phones lend only a few decoded pictures at a time: the first stall switches to copies, a second one gives up
    const trouble = my => { if (my !== run) return; stop(); if (copies) { F = null; failed(); } else { copies = true; pump(); } };
    const start = () => {
      const my = run, put = (i, p) => { if (my !== run) { p.close(); return; } if (pics.has(i)) pics.get(i).close(); pics.set(i, p); ready(); };
      dec = new VideoDecoder({
        output: f => { const i = Math.round(f.timestamp / 1000); if (copies) createImageBitmap(f).then(b => { f.close(); put(i, b); }, () => f.close()); else put(i, f); },
        error: () => trouble(my)
      });
      dec.configure(F.config);
    };
    const next = () => {
      const c = gop(near), last = F.gops.length - 1;
      return [c, c + dir, c + 2 * dir, c - dir, c + 3 * dir].find(k => k >= 0 && k <= last && !full.has(k));
    };
    const tidy = () => {
      const c = gop(near), lo = c - (dir > 0 ? 2 : 4), hi = c + (dir > 0 ? 4 : 2);
      pics.forEach((p, i) => { const k = gop(i); if (k < lo || k > hi) { p.close(); pics.delete(i); full.delete(k); } });
    };
    function pump() {
      if (busy || !F) return;
      const k = next(); if (k === undefined) return;
      const my = run; let guard = 0;
      busy = true;
      try {
        if (!dec) start();
        const a = F.gops[k], b = k + 1 < F.gops.length ? F.gops[k + 1] : F.n;
        for (let i = a; i < b; i++) dec.decode(new EncodedVideoChunk({ type: i === a ? 'key' : 'delta', timestamp: i * 1000, data: F.data.subarray(F.at[i], F.at[i] + F.size[i]) }));
        guard = setTimeout(() => trouble(my), 2500);
        dec.flush().then(() => { clearTimeout(guard); if (my !== run) return; full.add(k); busy = false; tidy(); pump(); }, () => { clearTimeout(guard); trouble(my); });
      } catch (_) { clearTimeout(guard); trouble(my); }
    }
    return {
      open(f) { stop(); F = f; cv.width = f.config.codedWidth; cv.height = f.config.codedHeight; },
      get n() { return F ? F.n : 0; },
      aim(i, way) { near = i; dir = way; pump(); },
      // the picture asked for or, while it is being unpacked, the closest one on the way to it
      reach(from, to) { if (from < 0) return pics.has(to) ? to : -1; for (let j = to, s = Math.sign(from - to); j !== from; j += s) if (pics.has(j)) return j; return from; },
      draw(i) { g.drawImage(pics.get(i), 0, 0, cv.width, cv.height); },
      rest: stop
    };
  };
  const canUnpack = async f => {
    for (const hw of ['prefer-software', 'no-preference']) {
      const c = Object.assign({}, f.config, { hardwareAcceleration: hw });
      try { if ((await VideoDecoder.isConfigSupported(c)).supported) { f.config = c; return true; } } catch (_) {}
    }
    return false;
  };
  $$('[data-scrub]').forEach(sec => {
    const v = $('.scrub__vid', sec), pin = $('.scrub__pin', sec), stage = $('.scrub__stage', sec), bar = $('.scrub__bar i', sec);
    const steps = $$('.scrub__steps li', sec), lines = steps.map(li => $('i', li));
    const src = () => v.dataset.film.replace('{t}', theme());
    let lit = -1;
    const mark = p => {   // the step on screen, how far along it is, and the bar under the film
      const i = Math.min(steps.length - 1, Math.floor(p * steps.length));
      if (i !== lit) { lit = i; steps.forEach((li, k) => li.classList.toggle('is-on', k === i)); }
      lines.forEach((l, k) => { if (l) l.style.transform = 'scaleX(' + Math.min(1, Math.max(0, p * steps.length - k)).toFixed(3) + ')'; });
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    };

    if (quiet || !('IntersectionObserver' in window)) {   // a still, every step listed, and a button to play the film
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'scrub__play'; b.setAttribute('aria-label', tr('شغّل الفيلم', 'Play the film'));
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
      let t = 0;
      const follow = () => { mark(Math.min(1, v.currentTime / (v.duration || 6))); if (!v.paused && !v.ended) t = requestAnimationFrame(follow); };
      b.addEventListener('click', () => { const s = src(); if (v.dataset.cur !== s) { v.dataset.cur = s; v.src = s; } sec.classList.add('is-playing'); play(v); });
      v.addEventListener('playing', () => { v.classList.add('is-on'); cancelAnimationFrame(t); follow(); });
      v.addEventListener('ended', () => { mark(1); sec.classList.remove('is-playing'); });
      new MutationObserver(() => { if (v.dataset.cur && v.dataset.cur !== src()) { v.pause(); v.classList.remove('is-on'); sec.classList.remove('is-playing'); delete v.dataset.cur; } }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      stage.appendChild(b);
      return;
    }

    sec.classList.add('is-live');
    const HEAD = 76, touch = matchMedia('(pointer: coarse)').matches, GLIDE = touch ? 80 : 150;   // ms: how softly the film follows
    const cv = document.createElement('canvas'); cv.className = 'scrub__cv'; cv.setAttribute('aria-hidden', 'true');
    v.after(cv);
    let R = null, mode = '', url = '', on = false, raf = 0, last = 0, pos = -1, shown = -1, grown = '';
    const tick = () => { if (on && !raf) raf = requestAnimationFrame(frame); };
    const place = () => {   // the film starts while the section is still coming up, and ends just before it lets go
      const top = sec.getBoundingClientRect().top - HEAD, run = sec.offsetHeight - pin.offsetHeight, lead = (innerHeight - HEAD) * .4;
      const up = Math.min(1, Math.max(0, 1 - top / (innerHeight - HEAD))), s = (.94 + .06 * up * (2 - up)).toFixed(4);
      if (s !== grown) { grown = s; stage.style.transform = s === '1.0000' ? '' : 'scale(' + s + ')'; }
      return run > 0 ? Math.min(1, Math.max(0, (lead - top) / (lead + run * .95))) : 0;
    };
    function frame(now) {
      raf = 0;
      const dt = Math.min(200, last ? now - last : 16), want = place(); last = now;
      if (pos < 0) pos = want;
      const way = want >= pos ? 1 : -1;
      let p = pos + (want - pos) * (1 - Math.exp(-dt / GLIDE));
      if (Math.abs(want - p) < .0008) p = want;
      if (Math.abs(want - p) > .3) p = want - way * .3;   // a long jump: glide only the last part
      if (mode === 'reel') {
        const end = R.n - 1, to = Math.round(p * end);
        R.aim(to, way);
        const j = to === shown ? shown : R.reach(shown, to);
        if (j !== shown) { R.draw(j); shown = j; cv.classList.add('is-on'); }
        if (j !== to && shown >= 0 && Math.abs(to - shown) < 40) p = shown / end;   // the film waits for its pictures, it never skips them
      } else if (mode === 'seek' && !v.seeking) {
        const t = p * ((v.duration || 6) - .04);
        if (Math.abs(v.currentTime - t) > .02) { try { v.currentTime = t; } catch (_) {} }
      }
      pos = p; mark(p);
      if (p !== want || (mode === 'reel' && shown !== Math.round(p * (R.n - 1)))) tick(); else last = 0;
    }
    const seekInstead = () => {
      mode = ''; cv.classList.remove('is-on');
      v.preload = 'auto'; v.src = url;
    };
    v.addEventListener('loadeddata', () => {
      // some phones only paint a sought picture once the film has played: start it and stop it at once
      const go = () => { v.pause(); mode = 'seek'; v.classList.add('is-on'); tick(); };
      const p = v.play(); if (p && p.then) p.then(go, go); else go();
    });
    v.addEventListener('seeked', tick);
    const load = async () => {
      const s = src(); if (s === url) return;
      url = s;
      if (!('VideoDecoder' in window) || mode === 'seek') { seekInstead(); return; }
      try {
        const f = await openFilm(s);
        if (s !== url) return;
        if (!await canUnpack(f)) throw new Error('codec');
        if (s !== url) return;
        if (!R) R = reel(cv, tick, seekInstead);
        R.open(f); shown = -1; mode = 'reel'; tick();
      } catch (_) { if (s === url) seekInstead(); }
    };
    addEventListener('scroll', tick, { passive: true });
    addEventListener('resize', tick);
    onLoad(load);
    new IntersectionObserver(es => { if (es[0].isIntersecting) load(); else if (mode === 'reel') { R.rest(); shown = -1; } }, { rootMargin: '900px 0px' }).observe(sec);
    new IntersectionObserver(es => { on = es[0].isIntersecting; tick(); }).observe(sec);
    new MutationObserver(() => { if (url) load(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    sec.__film = { shown: () => (mode === 'reel' ? shown / Math.max(1, R.n - 1) : pos), mode: () => mode };
    mark(0);
  });

  /* ---------- "browse our work": the product's film, then photos of real jobs ---------- */
  const wk = $('dialog.wk');
  if (wk && wk.showModal) {
    const body = $('.wk__body', wk), title = $('#wk-title', wk), panel = $('.wk__panel', wk);
    let back = null, cur = null, timer = 0;
    const open = (slug, from) => {
      const tpl = document.getElementById('wk-' + slug);
      if (!tpl) return false;
      clearTimeout(timer); wk.classList.remove('is-closing');
      title.textContent = tpl.dataset.title;
      body.replaceChildren(tpl.content.cloneNode(true));
      $$('[data-wa]', body).forEach(a => { a.href = waUrl(a.dataset.wa); });
      const fig = $('.wk__film', body);
      cur = fig ? worksFilm(fig) : null;
      back = from;
      if (!wk.open) wk.showModal();
      panel.scrollTop = 0;
      document.body.style.overflow = 'hidden';
      if (cur) cur.run();
      return true;
    };
    const close = () => {
      if (!wk.open || wk.classList.contains('is-closing')) return;
      wk.classList.add('is-closing');
      timer = setTimeout(() => wk.close(), still ? 0 : 230);
    };
    wk.addEventListener('close', () => {
      wk.classList.remove('is-closing');
      if (cur) cur.stop();
      cur = null; body.replaceChildren();
      document.body.style.overflow = '';
      if (back && back.isConnected) back.focus();
    });
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-works]');
      if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (open(a.dataset.works, a)) e.preventDefault();
    });
    $('.wk__close', wk).addEventListener('click', close);
    wk.addEventListener('cancel', e => { e.preventDefault(); if (!lightbox.busy()) close(); });
    wk.addEventListener('click', e => {
      if (e.target === wk) { close(); return; }
      const a = e.target.closest('a[href]');
      if (a && !a.hasAttribute('data-lb') && a.target !== '_blank') close();   // a link that leaves the window
    });
  }

  /* ---------- filters ---------- */
  $$('[data-filter-for]').forEach(group => {
    const chips = $$('.chip', group);
    const box = document.getElementById(group.dataset.filterFor);
    if (!box) return;
    const items = $$('[data-cat]', box), groups = $$('[data-cat-group]', box);
    const apply = chip => {
      const f = chip.dataset.filter;
      chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
      items.forEach(it => { it.hidden = !(f === 'all' || it.dataset.cat.split(' ').includes(f)); });
      groups.forEach(g => { g.hidden = !$$('[data-cat]', g).some(it => !it.hidden); });
    };
    chips.forEach(chip => chip.addEventListener('click', () => apply(chip)));
    // products.html#office (from the home page's group links) opens with that group picked
    const fromHash = () => { const c = chips.find(x => '#' + x.dataset.filter === location.hash); if (c) apply(c); };
    fromHash();
    addEventListener('hashchange', fromHash);
  });
})();
