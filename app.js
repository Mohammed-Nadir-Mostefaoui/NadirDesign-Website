(() => {
const d = document, root = d.documentElement, $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
const T = JSON.parse($('#t').textContent), rtl = root.dir === 'rtl' ? -1 : 1;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Headlines rise line by line */
const h1 = $('h1');
if (h1 && !calm && root.classList.contains('js')) {
  const walk = (n) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) {
        const f = d.createDocumentFragment();
        c.data.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) f.append(' '); else { const s = d.createElement('span'); s.className = 'word'; s.textContent = p; f.append(s); } });
        c.replaceWith(f);
      } else if (c.nodeType === 1) walk(c);
    }
  };
  const go = () => {
    if (h1.classList.contains('split')) return;
    h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
    walk(h1);
    let top = null, line = -1;
    const words = $$('.word', h1), y = words.map((w) => w.offsetTop);
    words.forEach((w, i) => { if (y[i] !== top) { top = y[i]; line++; } w.style.setProperty('--l', line); });
    h1.classList.add('split');
  };
  Promise.race([d.fonts.ready, new Promise((r) => setTimeout(r, 400))]).then(go);
}

/* Draw things once, when they come into view */
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
$$('.seen:not(.slide),.up').forEach((e) => io.observe(e));

/* The header gets slimmer on scroll and never leaves, so language and theme stay one tap away */
const top = $('.top'), slim = () => top.classList.toggle('slim', scrollY > 16);
addEventListener('scroll', slim, { passive: true }); slim();

/* Theme */
$$('.mode').forEach((b) => b.addEventListener('click', () => {
  const set = () => { const t = root.dataset.theme === 'dark' ? 'light' : 'dark'; root.dataset.theme = t; try { localStorage.theme = t; } catch {} label(); };
  if (!d.startViewTransition || calm) return set();
  // The new theme opens as a circle from the button
  const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('flip');
  const v = d.startViewTransition(set);
  v.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 550, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  v.finished.finally(() => root.classList.remove('flip'));
}));
const label = () => { const dark = root.dataset.theme === 'dark'; $$('.mode').forEach((b) => b.setAttribute('aria-label', dark ? T.toLight : T.toDark)); $('meta[name=theme-color]').content = dark ? '#111315' : '#fafaf7'; };
label();

/* Changing language keeps your place in the page */
$$('a[hreflang]').forEach((a) => a.addEventListener('click', () => (a.hash = location.hash)));

/* Language list */
$$('.lang').forEach((l) => {
  const b = $('button', l), set = (o) => { l.classList.toggle('open', o); b.setAttribute('aria-expanded', o); };
  b.addEventListener('click', () => set(!l.classList.contains('open')));
  l.addEventListener('keydown', (e) => { if (e.key === 'Escape') { set(false); b.focus(); e.stopPropagation(); } });
  d.addEventListener('click', (e) => l.contains(e.target) || set(false));
  $('.shut', l).addEventListener('click', () => { set(false); b.focus(); });
  l.addEventListener('focusout', (e) => l.contains(e.relatedTarget) || set(false));
});

/* Phone menu */
const menu = $('.menu'), openB = $('.menu-btn');
if (menu) {
  const set = (o) => { menu.classList.toggle('open', o); openB.setAttribute('aria-expanded', o); d.body.style.overflow = o ? 'hidden' : ''; $$('main,footer').forEach((e) => (e.inert = o)); (o ? $('.close', menu) : openB).focus(); };
  openB.addEventListener('click', () => set(true));
  $('.close', menu).addEventListener('click', () => set(false));
  menu.addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
  matchMedia('(min-width:1001px)').addEventListener('change', (e) => e.matches && menu.classList.contains('open') && set(false));
}

/* The long way round */
const rail = $('.rail');
if (rail) {
  const slides = $$('.slide', rail), tabs = $$('.tabs button'), [prev, next] = $$('.round'), count = $('.ctrl span');
  let at = 0, goal = null;
  const x = (i) => slides[i].offsetLeft - slides[0].offsetLeft;
  const show = (i) => {
    at = i; count.textContent = T.of.replace('{i}', i + 1).replace('{n}', slides.length); prev.disabled = !i; next.disabled = i === slides.length - 1;
    tabs.forEach((t, k) => (k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
  };
  const to = (i) => { i = Math.max(0, Math.min(slides.length - 1, i)); goal = i; show(i); rail.scrollTo({ left: x(i), behavior: calm ? 'auto' : 'smooth' }); };
  prev.addEventListener('click', () => to(at - 1));
  next.addEventListener('click', () => to(at + 1));
  tabs.forEach((t, i) => t.addEventListener('click', () => to(i)));
  rail.addEventListener('keydown', (e) => { if (e.target !== rail) return; const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); to(at + k * rtl); } });
  let raf = 0;
  const near = () => { raf = 0; const l = rail.scrollLeft; let b = 0; slides.forEach((s, i) => { if (Math.abs(x(i) - l) < Math.abs(x(b) - l)) b = i; }); if (goal === null) b !== at && show(b); else if (b === goal) goal = null; };
  rail.addEventListener('scroll', () => (raf ||= requestAnimationFrame(near)), { passive: true });
  rail.addEventListener('pointerdown', () => (goal = null)); rail.addEventListener('wheel', () => (goal = null), { passive: true });
  $$('[data-slide]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); $('#story').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); to(+a.dataset.slide); }));

  /* A drawing plays in full once its slide has stopped moving and is really in view. It plays again on the next visit. */
  const view = (s) => $('.art', s) || s;
  let held = false, wait = 0;
  const part = (a, b, size) => Math.max(0, Math.min(b, size) - Math.max(a, 0)) / (b - a || 1);
  const play = () => {
    if (held) return;
    let n = 0;
    slides.forEach((s) => {
      const e = view(s), r = e.getBoundingClientRect(), across = part(r.left, r.right, innerWidth), down = part(r.top, r.bottom, innerHeight);
      if (across < 0.05) s.classList.remove('in');
      else if (across > 0.8 && down > (e === s ? 0.3 : 0.6) && !s.classList.contains('in')) { s.style.setProperty('--w', n++ * 0.35 + 's'); s.classList.add('in'); }
    });
  };
  const settle = () => { clearTimeout(wait); wait = setTimeout(play, 110); };
  rail.addEventListener('scroll', settle, { passive: true });
  rail.addEventListener('touchstart', () => (held = true), { passive: true });
  ['touchend', 'touchcancel'].forEach((t) => rail.addEventListener(t, (e) => { held = e.touches.length > 0; settle(); }, { passive: true }));
  rail.addEventListener('scrollend', () => { held = false; settle(); });
  const si = new IntersectionObserver(settle, { threshold: [0.3, 0.62] });
  slides.forEach((s) => si.observe(view(s)));
}

/* Contact form */
const form = $('form');
if (form) {
  const rules = {
    name: (v) => (v ? '' : T.name),
    email: (v) => (!v ? T.email : !v.includes('@') ? T.at : /^\S+@\S+\.\S+$/.test(v) ? '' : T.bad),
    message: (v) => (v ? '' : T.message),
  };
  const check = (n) => { const f = form.elements[n], m = rules[n](f.value.trim()); m ? f.setAttribute('aria-invalid', 'true') : f.removeAttribute('aria-invalid'); $('#e-' + n).textContent = m; return !m; };
  Object.keys(rules).forEach((n) => { const f = form.elements[n]; f.addEventListener('input', () => f.hasAttribute('aria-invalid') && check(n)); f.addEventListener('blur', () => f.value && check(n)); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = Object.keys(rules).filter((n) => !check(n));
    if (bad.length) return form.elements[bad[0]].focus();
    const v = Object.fromEntries(new FormData(form)), note = $('#e-form'), b = $('button', form);
    if (!form.dataset.endpoint) {
      location.href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent(T.subject.replace('{name}', v.name))}&body=${encodeURIComponent(v.message + '\n\n' + v.name + '\n' + v.email)}`;
      note.textContent = T.app.replace('{mail}', form.dataset.mail);
      return;
    }
    b.disabled = true;
    try {
      const r = await fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(v) });
      if (!r.ok) throw 0;
      const t = $('#sent').content.cloneNode(true); form.replaceWith(t); $('.sent').focus({ preventScroll: true });
    } catch { note.textContent = T.failed.replace('{mail}', form.dataset.mail); b.disabled = false; }
  });
}
})();
