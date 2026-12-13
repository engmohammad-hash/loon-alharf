/* Loon Al-Harf · live order preview (photo edition).
   Loaded by order.js only when the order form comes near the screen.
   Each product has a few pre-rendered 3D studio photos (WebP, assets/img/pv/) and, for every printable
   surface, a light map (shading + occlusion) and a perspective grid. The customer's logo (read and shrunk
   on their device with FileReader + canvas, never uploaded) is drawn into the artwork, bent onto the
   surface along the grid and lit by the light map, so it looks printed on the real product.
   The photo follows the finger or mouse with a small 3D tilt. Saves a PNG. */
(() => {
  'use strict';
  const form = document.querySelector('form[data-oform]');
  if (!form || form.dataset.pv) return;
  form.dataset.pv = '1';

  const ar = form.dataset.lang !== 'en';
  const slug = form.dataset.slug;
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const me = document.querySelector('script[data-lh-preview]') || document.currentScript;
  const IMG = (me && me.src ? me.src.replace(/js\/preview\.js.*$/, '') : 'assets/') + 'img/pv/';
  const T = ar ? {
    title: 'معاينة طلبك', approx: 'صورة توضيحية تقريبية', upload: 'جرّب شعارك', change: 'غيّر الشعار',
    remove: 'إزالة الشعار', download: 'حمّل الصورة', privacy: 'الشعار بيضل على جهازك، ما بينرفع لأي مكان.',
    bad: 'ما قدرنا نقرأ هالملف، جرّب صورة PNG أو JPG.', note: 'الألوان والمقاسات تقريبية، والبروفة النهائية بتوصلك قبل الطباعة.',
    saved: 'صورة توضيحية تقريبية · لون الحرف', ph: 'شعارك', load: 'عم نجهّز الصورة…'
  } : {
    title: 'Your order preview', approx: 'Approximate illustration', upload: 'Try your logo', change: 'Change logo',
    remove: 'Remove logo', download: 'Download image', privacy: 'Your logo stays on your device and is never uploaded.',
    bad: 'We couldn\'t read that file. Try a PNG or JPG.', note: 'Colours and sizes are approximate; you get a final proof before printing.',
    saved: 'Approximate illustration · Loon Al-Harf', ph: 'Your logo', load: 'Preparing the image…'
  };
  const FONT = 'IBM Plex Sans Arabic, Tahoma, Arial, sans-serif';
  const NAVY = '#1A2D56';

  /* ---------- UI ---------- */
  const box = document.createElement('section');
  box.className = 'pv';
  box.setAttribute('aria-label', T.title);
  box.innerHTML =
    '<div class="pv__head"><p class="pv__t">' + T.title + '</p><span class="pv__badge">' + T.approx + '</span></div>' +
    '<div class="pv__stage is-loading"><div class="pv__tilt"><canvas class="pv__cv" width="1200" height="900" role="img" aria-label="' + T.approx + ': ' + form.dataset.product + '"></canvas><i class="pv__glare" aria-hidden="true"></i></div><span class="pv__wait">' + T.load + '</span></div>' +
    '<div class="pv__bar">' +
      '<label class="pv__btn pv__up"><input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0l-5 5m5-5l5 5M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3"/></svg><span>' + T.upload + '</span></label>' +
      '<button type="button" class="pv__btn pv__rm" hidden>' + T.remove + '</button>' +
      '<button type="button" class="pv__btn pv__dl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12m0 0l-5-5m5 5l5-5M4 20h16"/></svg><span>' + T.download + '</span></button>' +
    '</div>' +
    '<p class="pv__note">' + T.privacy + ' ' + T.note + '</p>' +
    '<p class="pv__err" role="alert" hidden>' + T.bad + '</p>';
  const stage = box.querySelector('.pv__stage');
  const tilt = box.querySelector('.pv__tilt');
  const cv = box.querySelector('canvas');
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const fileIn = box.querySelector('input[type=file]');
  const upTxt = box.querySelector('.pv__up span');
  const rmBtn = box.querySelector('.pv__rm');
  const err = box.querySelector('.pv__err');

  /* desktop: sticky beside the form; phone: right before the order summary */
  const wrap = form.closest('.order');
  const side = wrap && wrap.firstElementChild !== form ? wrap.firstElementChild : null;
  const wide = matchMedia('(min-width: 901px)');
  const place = () => {
    if (wide.matches && side) { side.appendChild(box); wrap.classList.add('order--pv'); }
    else { const sum = form.querySelector('.oform__sum'); form.insertBefore(box, sum || form.lastElementChild); if (wrap) wrap.classList.remove('order--pv'); }
  };
  place();
  wide.addEventListener ? wide.addEventListener('change', place) : wide.addListener(place);

  /* ---------- small 3D tilt that follows the finger or mouse ---------- */
  if (!still) {
    let raf = 0, tx = 0, ty = 0;
    const set = () => { raf = 0; tilt.style.setProperty('--rx', ty.toFixed(2) + 'deg'); tilt.style.setProperty('--ry', tx.toFixed(2) + 'deg'); };
    const move = e => {
      const r = stage.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      tx = (px - 0.5) * 9; ty = (0.5 - py) * 7;
      tilt.style.setProperty('--gx', (px * 100).toFixed(1) + '%'); tilt.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      stage.classList.add('is-tilt');
      if (!raf) raf = requestAnimationFrame(set);
    };
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerdown', move);
    const reset = () => { tx = ty = 0; stage.classList.remove('is-tilt'); if (!raf) raf = requestAnimationFrame(set); };
    stage.addEventListener('pointerleave', reset);
    stage.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') reset(); });
    stage.addEventListener('pointercancel', reset);
  }

  /* ---------- logo (stays on the device) ---------- */
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  let logo = null, accent = NAVY;
  const placeholder = () => {
    const c = canvas(400, 400), x = c.getContext('2d');
    x.strokeStyle = NAVY; x.lineWidth = 26; x.beginPath(); x.arc(200, 150, 112, 0, Math.PI * 2); x.stroke();
    x.fillStyle = NAVY; x.beginPath(); x.moveTo(200, 78); x.lineTo(262, 192); x.lineTo(138, 192); x.closePath(); x.fill();
    x.font = '700 64px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = ar ? 'rtl' : 'ltr';
    x.fillText(T.ph, 200, 340);
    return c;
  };
  let PH = placeholder();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { PH = placeholder(); if (!logo) draw(); });
  /* the logo's main colour, used for bands and backgrounds in the artwork */
  const pickAccent = c => {
    try {
      const s = canvas(48, 48), x = s.getContext('2d'); x.drawImage(c, 0, 0, 48, 48);
      const d = x.getImageData(0, 0, 48, 48).data, bins = {};
      let best = null;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 160) continue;
        const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const sat = mx ? (mx - mn) / mx : 0;
        if (mx < 40 || mn > 215 || sat < 0.25) continue;
        const k = (r >> 5) + ',' + (g >> 5) + ',' + (b >> 5);
        const e = bins[k] || (bins[k] = { w: 0, n: 0, r: 0, g: 0, b: 0 });
        e.w += 1 + sat; e.n++; e.r += r; e.g += g; e.b += b;
        if (!best || e.w > best.w) best = e;
      }
      if (!best) return NAVY;
      return 'rgb(' + Math.round(best.r / best.n) + ',' + Math.round(best.g / best.n) + ',' + Math.round(best.b / best.n) + ')';
    } catch (_) { return NAVY; }
  };
  /* cut empty margins and, for logos on a plain white background, make that white transparent */
  const trim = c => {
    const x = c.getContext('2d'), w = c.width, h = c.height;
    const im = x.getImageData(0, 0, w, h), d = im.data;
    const white = i => d[i + 3] > 250 && d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240;
    if (white(0) && white((w - 1) * 4) && white((h - 1) * w * 4) && white(((h - 1) * w + w - 1) * 4)) {
      for (let i = 0; i < d.length; i += 4) {
        const m = Math.min(d[i], d[i + 1], d[i + 2]);
        if (m > 232) d[i + 3] = Math.round(d[i + 3] * Math.max(0, (255 - m) / 23));
      }
      x.putImageData(im, 0, 0);
    }
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) if (d[(y * w + xx) * 4 + 3] > 12) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return c;
    const o = canvas(x1 - x0 + 1, y1 - y0 + 1);
    o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  };
  const readLogo = file => {
    err.hidden = true;
    if (!file || !/^image\//.test(file.type) || file.size > 15e6) { err.hidden = false; return; }
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const w0 = img.naturalWidth || 512, h0 = img.naturalHeight || 512;
        const k = Math.min(1, 640 / Math.max(w0, h0));
        const c = canvas(w0 * k, h0 * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        try { logo = trim(c); } catch (_) { err.hidden = false; return; }
        accent = pickAccent(logo);
        form.dataset.logo = '1';
        upTxt.textContent = T.change; rmBtn.hidden = false;
        draw();
      };
      img.onerror = () => { err.hidden = false; };
      img.src = fr.result;
    };
    fr.onerror = () => { err.hidden = false; };
    fr.readAsDataURL(file);
  };
  fileIn.addEventListener('change', () => { readLogo(fileIn.files && fileIn.files[0]); fileIn.value = ''; });
  rmBtn.addEventListener('click', () => {
    logo = null; accent = NAVY; delete form.dataset.logo;
    upTxt.textContent = T.upload; rmBtn.hidden = true; draw();
  });

  /* ---------- artwork for each printable surface ---------- */
  const fitBox = (img, cx0, cy0, mw, mh) => { const k = Math.min(mw / img.width, mh / img.height); const w = img.width * k, h = img.height * k; return [img, cx0 - w / 2, cy0 - h / 2, w, h]; };
  const fit = (x, img, cx0, cy0, mw, mh) => x.drawImage(...fitBox(img, cx0, cy0, mw, mh));
  const rr = (x, a, b, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); };
  const bars = (x, x0, y0, w, n, gap, h, col) => {
    x.fillStyle = col || '#D6DBE3';
    for (let i = 0; i < n; i++) { const ww = i === n - 1 ? w * 0.62 : (i % 3 === 2 ? w * 0.86 : w); rr(x, ar ? x0 + w - ww : x0, y0 + i * gap, ww, h, h / 2); x.fill(); }
  };
  const cmyk = (x, y, w, h) => { const q = w / 4; ['#1E1E24', '#F2C200', '#E5197E', '#19A3DD'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * q, y, q, h); }); };
  /* a single-ink version of the logo (its darker parts printed in `col`) */
  const mono = (img, col) => {
    const c = canvas(img.width, img.height), x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const im = x.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
      d[i + 3] = Math.round(d[i + 3] * Math.min(1, Math.max(0, (0.94 - l) / 0.5)));
    }
    x.putImageData(im, 0, 0);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    return c;
  };
  /* white die-cut border around the logo shape */
  const outline = (x, r, t) => {
    const m = canvas(r[3] + 2 * t, r[4] + 2 * t), mx = m.getContext('2d');
    for (let a = 0; a < 16; a++) mx.drawImage(r[0], t + Math.cos(a / 8 * Math.PI) * t, t + Math.sin(a / 8 * Math.PI) * t, r[3], r[4]);
    mx.globalCompositeOperation = 'source-in'; mx.fillStyle = '#FFFFFF'; mx.fillRect(0, 0, m.width, m.height);
    x.drawImage(m, r[1] - t, r[2] - t);
  };
  const ART = {
    logo(w, h, o) { const c = canvas(w, h), x = c.getContext('2d'); fit(x, o.img, w / 2, h * (o.cy || 0.5), w * (o.k || 0.62), h * (o.k || 0.62)); return c; },
    card(w, h, o) { const c = canvas(w, h), x = c.getContext('2d'); fit(x, o.img, w / 2, h * 0.48, w * 0.5, h * 0.52); return c; },
    sheet(w, h, o) {
      const c = canvas(w, h), x = c.getContext('2d'), m = w * 0.08;
      fit(x, o.img, ar ? w - m - w * 0.12 : m + w * 0.12, h * 0.075, w * 0.24, h * 0.075);
      x.fillStyle = o.acc; x.fillRect(m, h * 0.135, w - 2 * m, Math.max(2, h * 0.0025));
      if (o.kind === 'invoice') {
        x.fillStyle = o.acc; x.fillRect(0, 0, w, h * 0.022);
        if (o.num) { x.font = '600 ' + Math.round(h * 0.028) + 'px IBM Plex Mono, monospace'; x.fillStyle = '#C62B2B'; x.direction = 'ltr'; x.textAlign = ar ? 'left' : 'right'; x.textBaseline = 'middle'; x.fillText('No. 000125', ar ? m : w - m, h * 0.075); }
        x.fillStyle = 'rgba(26,45,86,.08)'; x.fillRect(m, h * 0.2, w - 2 * m, h * 0.04);
        x.strokeStyle = '#D3D8E1'; x.lineWidth = Math.max(1, h * 0.0016);
        for (let i = 0; i <= 12; i++) { x.beginPath(); x.moveTo(m, h * (0.24 + i * 0.045)); x.lineTo(w - m, h * (0.24 + i * 0.045)); x.stroke(); }
        x.beginPath(); x.moveTo(ar ? w * 0.36 : w * 0.64, h * 0.2); x.lineTo(ar ? w * 0.36 : w * 0.64, h * 0.78); x.stroke();
        bars(x, m, h * 0.84, w * 0.36, 2, h * 0.03, h * 0.011);
      } else if (o.kind === 'notepad') {
        x.strokeStyle = '#D9DEE6'; x.lineWidth = Math.max(1, h * 0.0018);
        for (let i = 0; i < 17; i++) { x.beginPath(); x.moveTo(m, h * (0.2 + i * 0.045)); x.lineTo(w - m, h * (0.2 + i * 0.045)); x.stroke(); }
      } else {
        bars(x, m, h * 0.2, w - 2 * m, 4, h * 0.026, h * 0.009, '#C9CFD9');
        bars(x, m, h * 0.34, w - 2 * m, 14, h * 0.026, h * 0.009);
        x.fillStyle = o.acc; x.fillRect(0, h * 0.955, w, h * 0.045);
        if (o.full) cmyk(x, h * 0.948, w, h * 0.007);
      }
      return c;
    },
    envelope(w, h, o) {
      const c = canvas(w, h), x = c.getContext('2d'), m = h * 0.1;
      fit(x, o.img, ar ? w - m - h * 0.25 : m + h * 0.25, m + h * 0.16, h * 0.5, h * 0.32);
      bars(x, ar ? m : w * 0.52, h * 0.56, w * 0.42, 3, h * 0.1, h * 0.035, '#C7CDD7');
      return c;
    },
    calendar(w, h, o) {
      const c = canvas(w, h), x = c.getContext('2d');
      fit(x, o.img, w / 2, h * 0.17, w * 0.42, h * 0.22);
      x.fillStyle = o.acc; x.fillRect(w * 0.08, h * 0.33, w * 0.84, h * 0.06);
      const cw = w * 0.84 / 7, ch = h * 0.085;
      for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) {
        x.fillStyle = (r * 7 + k) % 9 === 4 ? o.acc : (k === (ar ? 1 : 5) ? '#E7C5C5' : '#E6E9EF');
        rr(x, w * 0.08 + k * cw + cw * 0.12, h * 0.42 + r * ch * 1.1, cw * 0.76, ch * 0.8, 3); x.fill();
      }
      return c;
    },
    stamp(w, h, o) {
      const c = canvas(w, h), x = c.getContext('2d'), s = Math.min(w, h), ink = o.inkc;
      x.strokeStyle = ink; x.fillStyle = ink;
      const lg = mono(o.img, ink);
      if (o.shape === 'round' || o.shape === 'oval') {
        const ex = o.shape === 'oval' ? w * 0.47 : s * 0.47, ey = o.shape === 'oval' ? h * 0.45 : s * 0.47;
        x.lineWidth = s * 0.045; x.beginPath(); x.ellipse(w / 2, h / 2, ex, ey, 0, 0, Math.PI * 2); x.stroke();
        x.lineWidth = s * 0.016; x.beginPath(); x.ellipse(w / 2, h / 2, ex * 0.82, ey * 0.82, 0, 0, Math.PI * 2); x.stroke();
        fit(x, lg, w / 2, h / 2, ex * 1.05, ey * 1.05);
      } else {
        x.lineWidth = s * 0.05; rr(x, w * 0.04, h * 0.08, w * 0.92, h * 0.84, s * 0.06); x.stroke();
        fit(x, lg, ar ? w * 0.78 : w * 0.22, h / 2, w * 0.3, h * 0.62);
        x.font = '700 ' + Math.round(h * 0.2) + 'px IBM Plex Mono, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'ltr';
        const d = new Date();
        x.fillText(d.getFullYear() + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0'), ar ? w * 0.4 : w * 0.6, h / 2);
      }
      /* uneven ink */
      x.globalCompositeOperation = 'destination-out';
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 320; i++) { x.globalAlpha = rnd() * 0.55; x.beginPath(); x.arc(rnd() * w, rnd() * h, rnd() * s * 0.022, 0, 7); x.fill(); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      return c;
    },
    sign(w, h, o) {
      const c = canvas(w, h), x = c.getContext('2d');
      x.fillStyle = o.bg; x.fillRect(0, 0, w, h);
      const fg = o.fg, b = Math.min(w, h) * 0.05;
      x.strokeStyle = fg; x.lineWidth = b * 0.35; rr(x, b, b, w - 2 * b, h - 2 * b, b); x.stroke();
      const txt = (o.text || '').trim();
      const img = o.bg === '#FFFFFF' ? o.img : mono(o.img, fg);
      if (txt) {
        fit(x, img, w / 2, h * 0.3, w * 0.5, h * 0.3);
        x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = ar ? 'rtl' : 'ltr';
        const lines = txt.split(/\n/).slice(0, 3);
        let fs = Math.round(h * (lines.length > 1 ? 0.12 : 0.16));
        x.font = '700 ' + fs + 'px ' + FONT;
        while (fs > 10 && Math.max(...lines.map(l => x.measureText(l).width)) > w * 0.84) { fs -= 2; x.font = '700 ' + fs + 'px ' + FONT; }
        lines.forEach((l, i) => x.fillText(l, w / 2, h * 0.66 + (i - (lines.length - 1) / 2) * fs * 1.25));
      } else fit(x, img, w / 2, h / 2, w * 0.6, h * 0.6);
      return c;
    },
    poster(w, h, o) {
      /* roll-ups, pop-ups, banners: brand colour field, logo, a few text lines */
      const c = canvas(w, h), x = c.getContext('2d'), tall = h > w;
      const g = x.createLinearGradient(0, 0, tall ? 0 : w, tall ? h : 0);
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#EEF1F6');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = o.acc;
      if (tall) {
        x.beginPath(); x.moveTo(0, h * 0.64); x.quadraticCurveTo(w * 0.5, h * 0.56, w, h * 0.61); x.lineTo(w, h); x.lineTo(0, h); x.fill();
        fit(x, o.img, w / 2, h * 0.22, w * 0.68, h * 0.2);
        bars(x, w * 0.14, h * 0.42, w * 0.72, 3, h * 0.03, h * 0.012, '#C9CFD9');
        x.fillStyle = 'rgba(255,255,255,.85)'; rr(x, w * 0.14, h * 0.82, w * 0.72, h * 0.035, h * 0.018); x.fill();
      } else {
        const sw = w * 0.34;
        x.beginPath();
        if (ar) { x.moveTo(0, 0); x.lineTo(sw, 0); x.lineTo(sw * 0.8, h); x.lineTo(0, h); } else { x.moveTo(w, 0); x.lineTo(w - sw, 0); x.lineTo(w - sw * 0.8, h); x.lineTo(w, h); }
        x.fill();
        fit(x, o.img, ar ? w * 0.64 : w * 0.36, h * 0.42, w * 0.4, h * 0.52);
        bars(x, ar ? w * 0.42 : w * 0.14, h * 0.76, w * 0.44, 2, h * 0.08, h * 0.035, '#C9CFD9');
      }
      return c;
    },
    flag(w, h, o) {
      const c = canvas(w, h), x = c.getContext('2d');
      x.fillStyle = o.acc; x.fillRect(0, 0, w, h);
      if (h > w * 1.4) {
        x.fillStyle = 'rgba(255,255,255,.97)'; rr(x, w * 0.1, h * 0.06, w * 0.8, w * 0.8, w * 0.08); x.fill();
        fit(x, o.img, w / 2, h * 0.06 + w * 0.4, w * 0.62, w * 0.62);
        bars(x, w * 0.16, h * 0.06 + w * 0.98, w * 0.68, 3, w * 0.12, w * 0.045, 'rgba(255,255,255,.75)');
      } else {
        x.fillStyle = 'rgba(255,255,255,.97)'; x.fillRect(0, 0, w * 0.62, h);
        fit(x, o.img, w * 0.31, h / 2, w * 0.5, h * 0.7);
      }
      return c;
    },
    brochure(w, h, o) {
      const c = canvas(w, h), x = c.getContext('2d');
      x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h);
      const g = x.createLinearGradient(0, 0, w, h * 0.55); g.addColorStop(0, o.acc); g.addColorStop(1, '#0E1A36');
      x.fillStyle = g; x.fillRect(0, 0, w, h * 0.5);
      x.globalAlpha = 0.16; x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(w * 0.82, h * 0.08, w * 0.46, 0, 7); x.fill(); x.globalAlpha = 1;
      fit(x, o.img, w / 2, h * 0.64, w * 0.56, h * 0.16);
      bars(x, w * 0.14, h * 0.78, w * 0.72, 3, h * 0.03, h * 0.012);
      cmyk(x, h * 0.985, w, h * 0.015);
      return c;
    },
    label(w, h, o) {
      const c = canvas(w, h), x = c.getContext('2d'), s = Math.min(w, h);
      x.fillStyle = '#FFFFFF';
      if (o.shape === 'round') { x.beginPath(); x.arc(w / 2, h / 2, s * 0.48, 0, 7); x.fill(); fit(x, o.img, w / 2, h / 2, s * 0.62, s * 0.62); }
      else if (o.shape === 'square') { rr(x, w / 2 - s * 0.47, h / 2 - s * 0.47, s * 0.94, s * 0.94, s * 0.08); x.fill(); fit(x, o.img, w / 2, h / 2, s * 0.68, s * 0.68); }
      else if (o.shape === 'contour') { const r = fitBox(o.img, w / 2, h / 2, s * 0.8, s * 0.8); outline(x, r, s * 0.045); x.drawImage(...r); }
      else { rr(x, w / 2 - s * 0.62, h / 2 - s * 0.36, s * 1.24, s * 0.72, s * 0.06); x.fill(); fit(x, o.img, w / 2, h / 2, s * 0.9, s * 0.5); }
      return c;
    }
  };

  /* ---------- per product: which photo, and how each surface is printed ---------- */
  const one = k => k === '1c';
  const fin = g => g === 'gold' ? 'foil' : g === 'spot-uv' ? 'uv' : 'print';
  const lam = g => g === 'gloss' ? 1.6 : g === 'matte' ? 0.35 : 0.7;
  const CFG = {
    'business-cards': g => ({ v: 'base', s: { front: { art: 'card', mode: g('finish') === 'gold' || g('type') === 'foil' ? 'foil' : 'print', gloss: g('type') === 'uv' ? 1.8 : lam(g('finish')) } } }),
    'bristol-cards': g => ({ v: 'base', s: { front: { art: 'card', mode: 'print', gloss: lam(g('finish')) } } }),
    letterhead: g => ({ v: 'base', s: { front: { art: 'sheet', mode: 'print', mono: one(g('colors')), full: g('colors') === 'full' } } }),
    invoices: g => ({ v: 'base', s: { front: { art: 'sheet', kind: 'invoice', mode: 'print', mono: one(g('colors')), num: g('numbering') !== 'no' } } }),
    notepads: g => ({ v: g('binding') === 'spiral' ? 'spiral' : 'glue', s: { front: { art: 'sheet', kind: 'notepad', mode: 'print' } } }),
    folders: g => ({ v: 'base', s: { front: { art: 'logo', k: 0.5, cy: 0.42, mode: fin(g('finish')), gloss: lam(g('finish')) } } }),
    calendars: g => ({ v: g('type') === 'wall' ? 'wall' : 'desk', s: { front: { art: 'calendar', mode: 'print' } } }),
    envelopes: g => ({ v: g('paper') === 'kraft' ? 'kraft' : 'white', s: { front: { art: 'envelope', mode: 'print', mono: one(g('colors')) } } }),
    'packaging-boxes': g => ({ v: g('material') === 'kraft' ? 'kraft' : g('material') === 'corrugated' ? 'corrugated' : 'board', s: { top: { art: 'logo', k: 0.56, mode: fin(g('finish')), gloss: lam(g('finish')) } } }),
    'paper-bags': g => {
      const m = g('material') || 'kraft', dark = m === 'board';
      return { v: m, s: { front: { art: 'logo', k: 0.66, cy: 0.42, mode: g('finish') === 'gold' ? 'foil' : 'print', mono: one(g('colors')) || dark && !logo, ink: dark ? '#FFFFFF' : NAVY, opaque: dark || m === 'fabric', gloss: lam(g('finish')) } } };
    },
    'paper-cups': g => ({ v: g('sleeve') === 'sleeve' ? 'sleeve' : g('lid') === 'black' ? 'black' : g('lid') === 'none' ? 'nolid' : 'white', s: { wall: { art: 'logo', k: 0.64, cy: 0.46, mode: 'print', mono: one(g('colors')) }, sleeve: { art: 'logo', k: 0.72, mode: 'print', mono: one(g('colors')) } } }),
    'stickers-labels': g => ({ v: 'base', s: { label: { art: 'label', shape: g('shape') || 'round', mode: 'print', opaque: true, gloss: g('surface') === 'matte' ? 0.3 : 1.5 } } }),
    banners: () => ({ v: 'base', s: { front: { art: 'poster', mode: 'print', opaque: true } } }),
    signage: g => ({ v: g('type') === 'office' ? 'office' : 'post', s: { front: g('type') === 'office' || g('type') === 'project' ? { art: 'sign', bg: '#FFFFFF', fg: NAVY, mode: 'print', opaque: true } : { art: 'sign', bg: '#0E5AA7', fg: '#FFFFFF', mode: 'print', opaque: true } } }),
    acrylic: g => {
      const c = g('color'), v = c === 'black' ? 'black' : c === 'mirror' ? 'mirror' : c === 'opal' ? 'opal' : 'clear';
      return { v, s: { front: { art: 'logo', k: 0.6, mode: g('print') === 'laser' ? (v === 'black' || v === 'mirror' ? 'etchlight' : 'frost') : 'print', opaque: true, glow: g('led') === 'yes' } } };
    },
    'steel-engraving': g => ({ v: g('material') === 'brass' ? 'brass' : 'steel', s: { front: { art: 'logo', k: 0.62, mode: g('method') === 'deep' ? 'fill' : 'etch' } } }),
    stamps: g => ({ v: 'base', s: { imprint: { art: 'stamp', shape: g('shape') || 'round', inkc: { blue: '#2140A8', black: '#1B1B1F', red: '#C0202A', green: '#16794A' }[g('ink')] || '#2140A8', mode: 'ink' } } }),
    flags: g => ({ v: g('type') === 'desk' || g('type') === 'hand' ? 'desk' : 'beach', s: { front: { art: 'flag', mode: 'print', opaque: true } } }),
    'rollups-banners': () => ({ v: 'base', s: { front: { art: 'poster', mode: 'print', opaque: true } } }),
    'popup-stands': () => ({ v: 'base', s: { front: { art: 'poster', mode: 'print', opaque: true } } }),
    'shop-signs': g => {
      const lit = g('light') && g('light') !== 'none';
      return { v: lit ? 'night' : 'day', s: { front: { art: 'logo', k: 0.72, mode: lit ? 'glow' : 'print', opaque: true } } };
    },
    'brochures-flyers': g => ({ v: g('type') === 'trifold' || g('type') === 'bifold' ? 'trifold' : 'flyer', s: { front: { art: 'brochure', mode: 'print', gloss: lam(g('finish')) } } }),
    'promotional-gifts': g => {
      const m = g('method');
      return { v: 'base', s: { mug: { art: 'logo', k: 0.5, mode: m === 'foil' ? 'foil' : m === 'laser' ? 'etch' : 'print' }, book: { art: 'logo', k: 0.5, mode: m === 'foil' ? 'foil' : m === 'laser' ? 'deboss' : 'print', opaque: true } } };
    }
  };
  const cfgOf = CFG[slug] || (() => ({ v: 'base', s: {} }));

  /* ---------- loading the photo set ---------- */
  const cache = {};
  const loadImg = src => cache[src] || (cache[src] = new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; }));
  let data = null;
  const dataP = fetch(IMG + slug + '.json?v=1').then(r => r.ok ? r.json() : null).catch(() => null);
  const big = () => (stage.clientWidth || 400) * (window.devicePixelRatio || 1) > 820;

  /* ---------- compositing ---------- */
  /* draw `src` onto ctx bent along grid g (rows of [x,y] in ctx pixels), two affine triangles per cell */
  const warp = (ctx, src, g) => {
    const rows = g.length - 1, cols = g[0].length - 1, sw = src.width / cols, sh = src.height / rows;
    const tri = (s0, s1, s2, d0, d1, d2) => {
      const mx = (d0[0] + d1[0] + d2[0]) / 3, my = (d0[1] + d1[1] + d2[1]) / 3;
      const gr = p => { const dx = p[0] - mx, dy = p[1] - my, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * 0.7, p[1] + dy / l * 0.7]; };
      const D0 = gr(d0), D1 = gr(d1), D2 = gr(d2);
      const den = s0[0] * (s1[1] - s2[1]) + s1[0] * (s2[1] - s0[1]) + s2[0] * (s0[1] - s1[1]);
      if (!den) return;
      const a = (d0[0] * (s1[1] - s2[1]) + d1[0] * (s2[1] - s0[1]) + d2[0] * (s0[1] - s1[1])) / den;
      const b = (d0[1] * (s1[1] - s2[1]) + d1[1] * (s2[1] - s0[1]) + d2[1] * (s0[1] - s1[1])) / den;
      const c = (d0[0] * (s2[0] - s1[0]) + d1[0] * (s0[0] - s2[0]) + d2[0] * (s1[0] - s0[0])) / den;
      const d = (d0[1] * (s2[0] - s1[0]) + d1[1] * (s0[0] - s2[0]) + d2[1] * (s1[0] - s0[0])) / den;
      const e = (d0[0] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[0] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[0] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
      const f = (d0[1] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[1] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[1] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
      ctx.save();
      ctx.beginPath(); ctx.moveTo(D0[0], D0[1]); ctx.lineTo(D1[0], D1[1]); ctx.lineTo(D2[0], D2[1]); ctx.closePath(); ctx.clip();
      ctx.setTransform(a, b, c, d, e, f);
      ctx.drawImage(src, 0, 0);
      ctx.restore();
    };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const s00 = [i * sw, j * sh], s10 = [(i + 1) * sw, j * sh], s01 = [i * sw, (j + 1) * sh], s11 = [(i + 1) * sw, (j + 1) * sh];
      const d00 = g[j][i], d10 = g[j][i + 1], d01 = g[j + 1][i], d11 = g[j + 1][i + 1];
      tri(s00, s10, s11, d00, d10, d11);
      tri(s00, s11, s01, d00, d11, d01);
    }
  };
  const GOLD = [0.84, 0.67, 0.34], GOLD2 = [1.0, 0.9, 0.62];
  const textVal = () => { const t = form.querySelector('[data-key="text"] textarea, [data-key="text"] input'); return t ? t.value : ''; };

  const surface = (W, H, sf, light, conf) => {
    const bx = Math.round(sf.box[0] * W), by = Math.round(sf.box[1] * H);
    const bw = Math.min(W - bx, Math.round(sf.box[2] * W)), bh = Math.min(H - by, Math.round(sf.box[3] * H));
    if (bw < 2 || bh < 2) return;
    /* artwork */
    const asp = sf.aspect || 1, AW = asp >= 1 ? 1000 : Math.round(1000 * asp), AH = asp >= 1 ? Math.round(1000 / asp) : 1000;
    let img = logo || PH;
    if (conf.mono) img = mono(img, conf.ink || NAVY);
    const o = Object.assign({ img, acc: accent, text: textVal() }, conf);
    const art = (ART[conf.art] || ART.logo)(AW, AH, o);
    /* bend it onto the surface */
    const lay = canvas(bw, bh), lx = lay.getContext('2d', { willReadFrequently: true });
    warp(lx, art, sf.grid.map(r => r.map(p => [p[0] * W - bx, p[1] * H - by])));
    const A = lx.getImageData(0, 0, bw, bh).data;
    const lc = canvas(bw, bh).getContext('2d', { willReadFrequently: true }); lc.drawImage(light, 0, 0, bw, bh);
    const Lm = lc.getImageData(0, 0, bw, bh).data;
    const base = cx.getImageData(bx, by, bw, bh), B = base.data;
    const alb = sf.albedo || 0.9, gl = conf.gloss == null ? 0.7 : conf.gloss, mode = conf.mode || 'print';
    const dk = mode === 'etch' || mode === 'fill' || mode === 'frost' || mode === 'etchlight' || mode === 'deboss';
    const row = bw * 4;
    for (let y = 0, p = 0; y < bh; y++) {
      const sweep = 0.5 + 0.5 * Math.sin((y / bh) * 5.2 + 1.3);
      for (let x = 0; x < bw; x++, p += 4) {
        const cov = Lm[p + 3] / 255;
        let a = A[p + 3] / 255 * cov;
        if (dk) a *= Math.min(1, Math.max(0, (0.94 - (A[p] * 0.3 + A[p + 1] * 0.59 + A[p + 2] * 0.11) / 255) / 0.5));
        if (a <= 0.003) continue;
        const l = Lm[p] / 255;
        const br = B[p] / 255, bg = B[p + 1] / 255, bb = B[p + 2] / 255;
        const bl = br * 0.2126 + bg * 0.7152 + bb * 0.0722;
        const sp = Math.max(0, bl - l * alb);
        const ar0 = A[p] / 255, ag0 = A[p + 1] / 255, ab0 = A[p + 2] / 255;
        let r, gg, b;
        if (mode === 'foil') {
          const s2 = (0.5 + 0.7 * l) * (0.82 + 0.3 * Math.sin((x / bw) * 5.5 + (y / bh) * 2.6 + 0.6) * sweep);
          r = GOLD[0] * s2 + sp * 1.5 * GOLD2[0]; gg = GOLD[1] * s2 + sp * 1.5 * GOLD2[1]; b = GOLD[2] * s2 + sp * 1.1 * GOLD2[2];
        } else if (mode === 'ink') {
          r = br * (0.2 + 0.8 * ar0); gg = bg * (0.2 + 0.8 * ag0); b = bb * (0.2 + 0.8 * ab0);
        } else if (mode === 'etch') {
          r = br * 0.42 + 0.02; gg = bg * 0.42 + 0.02; b = bb * 0.44 + 0.025;
        } else if (mode === 'fill') {
          r = gg = b = 0.06 * l + sp * 0.35;
        } else if (mode === 'frost') {
          r = Math.min(1, br * 0.35 + 0.62 * l + 0.05); gg = Math.min(1, bg * 0.35 + 0.62 * l + 0.05); b = Math.min(1, bb * 0.35 + 0.64 * l + 0.05);
        } else if (mode === 'etchlight') {
          r = br * 0.45 + 0.42 * l; gg = bg * 0.45 + 0.42 * l; b = bb * 0.45 + 0.44 * l;
        } else if (mode === 'deboss') {
          const up = y > 3 && x > 3 ? A[p - 3 * row - 12 + 3] / 255 : 0, dn = y < bh - 4 && x < bw - 4 ? A[p + 3 * row + 12 + 3] / 255 : 0;
          const h = (dn - up) * 0.4 - 0.08;
          r = br * (1 + h); gg = bg * (1 + h); b = bb * (1 + h);
        } else if (mode === 'uv') {
          r = br * 0.96 + sp * 2.2 + 0.05 * sweep; gg = bg * 0.96 + sp * 2.2 + 0.05 * sweep; b = bb * 0.96 + sp * 2.2 + 0.06 * sweep;
        } else if (mode === 'glow') {
          r = ar0 * 1.1 + 0.08; gg = ag0 * 1.1 + 0.08; b = ab0 * 1.1 + 0.08;
        } else {
          const m = conf.opaque ? l : l * alb;
          r = ar0 * m; gg = ag0 * m; b = ab0 * m;
          if (!conf.opaque) { /* ink takes the colour of the stock it sits on (kraft, cream) */
            const k = l * alb > 0.04 ? 1 / (l * alb) : 0;
            r *= Math.min(1.15, br * k + 0.0); gg *= Math.min(1.15, bg * k); b *= Math.min(1.15, bb * k);
          }
          r += sp * gl; gg += sp * gl; b += sp * gl;
        }
        B[p] = 255 * (br + (Math.min(1, r) - br) * a);
        B[p + 1] = 255 * (bg + (Math.min(1, gg) - bg) * a);
        B[p + 2] = 255 * (bb + (Math.min(1, b) - bb) * a);
        B[p + 3] = Math.max(B[p + 3], 255 * a);
      }
    }
    cx.putImageData(base, bx, by);
    if (mode === 'glow' || conf.glow) {
      /* light spilling around lit letters */
      const sp = canvas(bw, bh), sx = sp.getContext('2d');
      sx.drawImage(lay, 0, 0);
      sx.globalCompositeOperation = 'destination-in'; sx.drawImage(lc.canvas, 0, 0);
      cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.5;
      if ('filter' in cx) cx.filter = 'blur(' + Math.round(W / 80) + 'px)';
      cx.drawImage(sp, bx, by); cx.restore();
    }
  };

  /* ---------- render ---------- */
  let queued = false, last = null, ver = 0;
  const draw = s => {
    if (s) last = s;
    if (queued) return;
    queued = true;
    requestAnimationFrame(async () => {
      queued = false;
      const my = ++ver;
      if (!data) data = await dataP;
      if (!data || !data.v) { box.hidden = true; if (wrap) wrap.classList.remove('order--pv'); return; }
      const st = last || (form.lhOrder ? form.lhOrder() : { values: {} });
      const g = key => ((st.values || {})[key] || {}).k || '';
      let conf; try { conf = cfgOf(g); } catch (_) { conf = { v: 'base', s: {} }; }
      const v = data.v[conf.v] || data.v.base || data.v[Object.keys(data.v)[0]];
      const sz = big() ? 'l' : 'm';
      try {
        const photo = await loadImg(IMG + v.files[sz]);
        const lights = await Promise.all(v.s.map(sf => loadImg(IMG + sf.files[sz])));
        if (my !== ver) return;
        if (cv.width !== photo.naturalWidth || cv.height !== photo.naturalHeight) { cv.width = photo.naturalWidth; cv.height = photo.naturalHeight; }
        cx.clearRect(0, 0, cv.width, cv.height);
        cx.drawImage(photo, 0, 0);
        v.s.forEach((sf, i) => { const c = conf.s[sf.id]; if (c) surface(cv.width, cv.height, sf, lights[i], c); });
        stage.classList.remove('is-loading', 'is-off');
        stage.classList.toggle('is-night', conf.v === 'night');
      } catch (e) { stage.classList.add('is-off'); }
    });
  };
  form.addEventListener('lh:order', e => draw(e.detail));
  form.addEventListener('input', e => { if (e.target.closest('[data-key="text"]')) draw(); });
  draw();

  /* ---------- download as PNG ---------- */
  box.querySelector('.pv__dl').addEventListener('click', () => {
    const W = cv.width, H = cv.height, F = Math.round(H * 0.093);
    const c = canvas(W, H + F), x = c.getContext('2d');
    const dark = root.getAttribute('data-theme') === 'dark';
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, dark ? '#1B2A52' : '#F6F7FA'); g.addColorStop(1, dark ? '#0E1834' : '#E3E7EE');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.drawImage(cv, 0, 0);
    x.fillStyle = NAVY; x.fillRect(0, H, W, F);
    x.fillStyle = '#FFFFFF'; x.font = '600 ' + Math.round(F * 0.36) + 'px ' + FONT; x.textBaseline = 'middle';
    x.direction = ar ? 'rtl' : 'ltr'; x.textAlign = ar ? 'right' : 'left';
    x.fillText(form.dataset.product + ' · ' + T.saved, ar ? W - F * 0.5 : F * 0.5, H + F / 2);
    c.toBlob(b => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = 'loon-alharf-' + slug + '-preview.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  });
})();
