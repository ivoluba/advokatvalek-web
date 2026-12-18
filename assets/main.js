(() => {
  'use strict';

  const LANG = (document.documentElement.lang || 'sk').slice(0, 2);
  let T = {
    sk: { fill: 'Prosím, vyplňte všetky polia a potvrďte, že ste sa oboznámili s informáciami o osobných údajoch.', sending: 'Odosielam…', ok: 'Ďakujem. Správa bola odoslaná — ozvem sa vám čo najskôr.',
          err: 'Správu sa nepodarilo odoslať. Napíšte mi, prosím, priamo na <a href="mailto:podatelna@advokatvalek.com">podatelna@advokatvalek.com</a> alebo zavolajte na <a href="tel:+421911938203">+421 911 938 203</a>.' },
    cs: { fill: 'Prosím, vyplňte všechna pole a potvrďte, že jste se seznámili s informacemi o osobních údajích.', sending: 'Odesílám…', ok: 'Děkuji. Zpráva byla odeslána — ozvu se vám co nejdříve.',
          err: 'Zprávu se nepodařilo odeslat. Napište mi, prosím, přímo na <a href="mailto:podatelna@advokatvalek.com">podatelna@advokatvalek.com</a> nebo zavolejte na <a href="tel:+421911938203">+421 911 938 203</a>.' },
    en: { fill: 'Please fill in all fields and confirm that you have read the information on personal data.', sending: 'Sending…', ok: 'Thank you. Your message has been sent — I will get back to you as soon as possible.',
          err: 'The message could not be sent. Please write to me directly at <a href="mailto:podatelna@advokatvalek.com">podatelna@advokatvalek.com</a> or call <a href="tel:+421911938203">+421 911 938 203</a>.' }
  }; T = T[LANG] || T.sk;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const GOLD = '163,149,119';
  const IVORY = '237,234,226';

  /* ---------- intro ---------- */
  const finishIntro = () => {
    document.body.classList.remove('is-loading');
    requestAnimationFrame(() => document.body.classList.add('is-ready'));
  };
  window.addEventListener('load', () => setTimeout(finishIntro, reduce ? 0 : 1300));
  setTimeout(finishIntro, 4000); // safety net

  /* ---------- header ---------- */
  const header = document.querySelector('.header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger = document.querySelector('.burger');
  const mnav = document.querySelector('.mobile-nav');
  const toggleNav = (open) => {
    burger.setAttribute('aria-expanded', open);
    mnav.classList.toggle('is-open', open);
    mnav.setAttribute('aria-hidden', !open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => toggleNav(burger.getAttribute('aria-expanded') !== 'true'));
  mnav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggleNav(false)));

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* ---------- manifest: word-by-word on scroll ---------- */
  const mt = document.querySelector('[data-words]');
  if (mt) {
    const wrapWords = (node) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) wrapWords(n);
      });
    };
    wrapWords(mt);
    const words = mt.querySelectorAll('.w');
    const upd = () => {
      const r = mt.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      const n = reduce ? words.length : Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    };
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  }

  /* ---------- helpers ---------- */
  const fit = (cv) => {
    const r = cv.getBoundingClientRect();
    cv.width = Math.max(1, r.width * DPR);
    cv.height = Math.max(1, r.height * DPR);
    const ctx = cv.getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return { ctx, w: r.width, h: r.height };
  };
  const visible = new WeakMap();
  const visIO = new IntersectionObserver(es => es.forEach(e => visible.set(e.target, e.isIntersecting)));

  /* ---------- HERO: echo rings + listening waveform ---------- */
  const hero = document.querySelector('.hero__canvas');
  if (hero) {
    let S = fit(hero);
    visIO.observe(hero);
    const mouse = { x: S.w * 0.72, y: S.h * 0.5, tx: S.w * 0.72, energy: 0 };
    let last = { x: 0, y: 0 };
    const rings = [];
    let t = 0, spawn = 0;

    const origin = () => ({
      x: S.w > 900 ? S.w * 0.74 : S.w * 0.82,
      y: S.w > 900 ? S.h * 0.46 : S.h * 0.14
    });

    window.addEventListener('resize', () => { S = fit(hero); });
    hero.parentElement.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      mouse.tx = e.clientX - r.left; mouse.y = e.clientY - r.top;
      const d = Math.hypot(e.clientX - last.x, e.clientY - last.y);
      mouse.energy = Math.min(1, mouse.energy + d / 400);
      last = { x: e.clientX, y: e.clientY };
    });

    const draw = () => {
      const { ctx, w, h } = S;
      ctx.clearRect(0, 0, w, h);
      const o = origin();
      const maxR = Math.hypot(w, h) * 0.75;

      // static faint concentric rings
      for (let i = 1; i <= 9; i++) {
        const r = i * Math.min(w, h) * 0.075;
        ctx.beginPath();
        ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${IVORY},${0.045 - i * 0.003})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // expanding echo rings
      if (t >= spawn) { rings.push({ r: 8, a: 0.55 }); spawn = t + 110 - mouse.energy * 50; }
      for (let i = rings.length - 1; i >= 0; i--) {
        const g = rings[i];
        g.r += 1.1 + g.r * 0.004;
        const life = 1 - g.r / maxR;
        if (life <= 0) { rings.splice(i, 1); continue; }
        ctx.beginPath();
        // slightly wobbly ring: the sound is never perfect
        const seg = 120;
        for (let k = 0; k <= seg; k++) {
          const ang = (k / seg) * Math.PI * 2;
          const wob = Math.sin(ang * 6 + t * 0.02 + g.r * 0.01) * (1.5 + g.r * 0.006);
          const x = o.x + Math.cos(ang) * (g.r + wob);
          const y = o.y + Math.sin(ang) * (g.r + wob);
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.strokeStyle = `rgba(${GOLD},${g.a * life * life})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // core glow
      const grd = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, 120);
      grd.addColorStop(0, `rgba(${GOLD},0.16)`);
      grd.addColorStop(1, `rgba(${GOLD},0)`);
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.arc(o.x, o.y, 120, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(o.x, o.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${GOLD},0.9)`; ctx.fill();

      // listening waveform across the bottom — reacts to pointer
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.energy *= 0.965;
      const baseY = h - (w > 900 ? 95 : 70);
      const lines = 5;
      for (let l = 0; l < lines; l++) {
        ctx.beginPath();
        const amp = (10 + mouse.energy * 55) * (1 - l * 0.16);
        for (let x = 0; x <= w; x += 3) {
          const env = Math.exp(-Math.pow((x - mouse.x) / (w * 0.18), 2));
          const idle = Math.exp(-Math.pow((x - w * 0.5) / (w * 0.45), 2)) * 0.35;
          const y = baseY
            + Math.sin(x * 0.018 + t * 0.045 + l * 0.9) * amp * (env + idle) * Math.sin(x * 0.004 + l)
            + Math.sin(x * 0.051 - t * 0.03 + l) * amp * 0.35 * env;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.strokeStyle = l === 0 ? `rgba(${GOLD},0.55)` : `rgba(${IVORY},${0.12 - l * 0.02})`;
        ctx.lineWidth = l === 0 ? 1.2 : 1;
        ctx.stroke();
      }
    };

    const loop = () => {
      if (visible.get(hero) !== false) { t++; draw(); }
      if (!reduce) requestAnimationFrame(loop);
    };
    if (reduce) { for (let i = 0; i < 400; i++) { t++; if (t >= spawn) { rings.push({ r: 8, a: .55 }); spawn = t + 110; } rings.forEach(g => g.r += 1.1 + g.r * .004); } draw(); }
    else loop();
  }

  /* ---------- STEP waveforms: amplitude grows I → III ---------- */
  const steps = [...document.querySelectorAll('.step__wave')].map(el => {
    const cv = el.querySelector('canvas');
    visIO.observe(cv);
    return { cv, amp: parseFloat(el.dataset.amp) || 0.5, S: fit(cv), hover: 0, el };
  });
  steps.forEach(s => {
    const card = s.el.closest('.step');
    card.addEventListener('pointerenter', () => s.hoverT = 1);
    card.addEventListener('pointerleave', () => s.hoverT = 0);
  });
  window.addEventListener('resize', () => steps.forEach(s => s.S = fit(s.cv)));
  let st = 0;
  const drawSteps = () => {
    st++;
    steps.forEach(s => {
      if (visible.get(s.cv) === false) return;
      s.hover += ((s.hoverT || 0) - s.hover) * 0.08;
      const { ctx, w, h } = s.S;
      ctx.clearRect(0, 0, w, h);
      const bars = Math.floor(w / 6);
      for (let i = 0; i < bars; i++) {
        const x = i * 6 + 1;
        const n = Math.sin(i * 0.35 + st * 0.05) * 0.5 + Math.sin(i * 0.13 - st * 0.03) * 0.35 + Math.sin(i * 0.9 + st * 0.08) * 0.15;
        const env = Math.sin((i / bars) * Math.PI);
        const a = Math.max(0.04, Math.abs(n) * env * (s.amp + s.hover * 0.35));
        const bh = Math.max(1, a * h * 0.9);
        ctx.fillStyle = `rgba(${GOLD},${0.25 + a * 0.75})`;
        ctx.fillRect(x, (h - bh) / 2, 2, bh);
      }
    });
    if (!reduce) requestAnimationFrame(drawSteps);
  };
  drawSteps();

  /* ---------- STANCE: field of sound lines that build up ---------- */
  const sc = document.querySelector('.stance__canvas');
  if (sc) {
    let S = fit(sc);
    visIO.observe(sc);
    window.addEventListener('resize', () => { S = fit(sc); });
    let k = 0;
    const draw = () => {
      const { ctx, w, h } = S;
      ctx.clearRect(0, 0, w, h);
      const r = sc.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, 1 - r.top / window.innerHeight));
      const rows = 26;
      for (let i = 0; i < rows; i++) {
        const y = (i + 0.5) * (h / rows);
        const rowAmp = (4 + prog * 26) * Math.pow(Math.sin((i / rows) * Math.PI), 2);
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const cx = w * 0.78;
          const env = Math.exp(-Math.pow((x - cx) / (w * 0.22), 2));
          const yy = y + Math.sin(x * 0.02 + k * 0.025 + i * 0.5) * rowAmp * env
                       + Math.sin(x * 0.007 - k * 0.012 + i) * rowAmp * 0.4 * env;
          x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
        }
        ctx.strokeStyle = i === rows - 4 ? `rgba(${GOLD},0.5)` : `rgba(${IVORY},0.07)`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };
    const loop = () => {
      if (visible.get(sc)) { k++; draw(); }
      if (!reduce) requestAnimationFrame(loop);
    };
    reduce ? draw() : loop();
  }

  /* ---------- click echo (fine pointers only) ---------- */
  if (!reduce && window.matchMedia('(pointer:fine)').matches) {
    document.addEventListener('pointerdown', (e) => {
      if (e.target.closest('input,textarea,label')) return;
      const d = document.createElement('span');
      d.className = 'echo';
      d.style.left = e.clientX + 'px';
      d.style.top = e.clientY + 'px';
      document.body.appendChild(d);
      setTimeout(() => d.remove(), 1500);
    });
  }

  /* ---------- contact form → FormSubmit (formsubmit.co) → podatelna@ ---------- */
  const form = document.getElementById('contactForm');
  if (form) {
    const note = form.querySelector('.form-note');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let ok = true;
      form.querySelectorAll('[required]').forEach(f => {
        const bad = f.type === 'checkbox' ? !f.checked : !f.value.trim();
        (f.closest('.field') || f.closest('.check')).classList.toggle('is-error', bad);
        if (bad) ok = false;
      });
      if (!ok) { note.textContent = T.fill; return; }
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true; form.classList.add('is-sending');
      note.textContent = T.sending;
      try {
        const res = await fetch(form.getAttribute('action'), {
          method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' }
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !(data.ok || data.success === true || data.success === 'true')) throw new Error(data.message || 'send');
        form.reset();
        form.classList.add('is-sent');
        note.textContent = T.ok;
      } catch (err) {
        note.innerHTML = T.err;
      } finally {
        btn.disabled = false; form.classList.remove('is-sending');
      }
    });
    form.addEventListener('input', (e) => {
      const p = e.target.closest('.field, .check');
      if (p) p.classList.remove('is-error');
    });
  }

  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
