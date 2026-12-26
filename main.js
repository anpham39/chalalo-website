const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Nav: solid background once scrolled
const nav = document.getElementById('nav');
const toTop = document.getElementById('to-top');
const onScroll = () => {
  nav.classList.toggle('nav--solid', scrollY > 24);
  toTop.classList.toggle('to-top--show', scrollY > innerHeight * 0.8); // shown after the hero
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Phone menu: toggle, close on link tap, Escape, or when leaving phone width
const toggle = document.getElementById('menu-toggle');
const setMenu = (open) => {
  nav.classList.toggle('nav--open', open);
  document.documentElement.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('nav--open')));
document.getElementById('menu').addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
matchMedia('(min-width: 761px)').addEventListener('change', () => setMenu(false));

// Moments: full-screen button per tile (shown on phones via CSS)
const lightbox = document.getElementById('lightbox');
const lightboxImg = lightbox.querySelector('img');
const expandIcon = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2h4v4M6 14H2v-4M14 2 9.5 6.5M2 14l4.5-4.5"/></svg>';
for (const tile of document.querySelectorAll('.mosaic .tile')) {
  const video = tile.querySelector('video');
  const img = tile.querySelector('img');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'tile__expand';
  btn.setAttribute('aria-label', video ? 'Play video full screen' : 'View photo full screen');
  btn.innerHTML = expandIcon;
  btn.addEventListener('click', () => {
    if (video) {
      // iPhone Safari only offers webkitEnterFullscreen, and only on <video>
      if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
      else if (video.webkitEnterFullscreen) {
        // throws before metadata is loaded, and the videos use preload="none"
        const enter = () => { try { video.webkitEnterFullscreen(); } catch {} };
        if (video.readyState >= 1) enter();
        else video.addEventListener('loadedmetadata', enter, { once: true });
      }
      video.play().catch(() => {});
    } else {
      lightboxImg.src = img.currentSrc || img.src;
      lightboxImg.alt = img.alt;
      lightbox.showModal();
    }
  });
  tile.append(btn);
}
lightbox.addEventListener('click', () => lightbox.close()); // tap anywhere to close

// Crossfader: 0 = Duc (deck A), 1 = Tung (deck B)
const decks = document.getElementById('decks');
const fader = document.getElementById('crossfader');
fader.addEventListener('input', () => decks.style.setProperty('--mix', fader.value / 100));

// Scroll reveal + stat count-up
const countUp = (el) => {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || '';
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min((now - start) / 1400, 1);
    const eased = 1 - Math.pow(1 - t, 4);
    el.textContent = Math.round(target * eased).toLocaleString('en-US') + suffix;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const io = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('in');
    const stat = entry.target.querySelector('[data-count]');
    if (stat && !reduceMotion) countUp(stat);
    io.unobserve(entry.target);
  }
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// Hero waveform: mirrored bars driven by layered sines, amber on the left fading to mint
const canvas = document.getElementById('wave');
const ctx = canvas.getContext('2d');
let bars = 0;
const resize = () => {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  bars = Math.floor(canvas.clientWidth / 7);
};
const draw = (time) => {
  const w = canvas.clientWidth, h = canvas.clientHeight, t = time / 1000;
  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#ffc95c');
  grad.addColorStop(0.5, '#b44dff');
  grad.addColorStop(1, '#a5f2e7');
  ctx.fillStyle = grad;
  const beat = Math.pow(Math.abs(Math.sin(t * Math.PI * 1.05)), 6); // kick pulse
  for (let i = 0; i < bars; i++) {
    const x = i / bars;
    const level =
      0.32 + 0.28 * Math.sin(x * 21 + t * 2.1) * Math.sin(x * 7.3 - t * 1.3) +
      0.2 * Math.sin(x * 53 + t * 4.7) + 0.22 * beat * Math.sin(x * Math.PI);
    const bh = Math.max(2, Math.min(1, Math.abs(level)) * h);
    ctx.globalAlpha = 0.35 + 0.65 * (bh / h);
    ctx.fillRect(i * 7, (h - bh) / 2, 3, bh);
  }
  ctx.globalAlpha = 1;
};
let running = false;
const loop = (time) => { if (!running) return; draw(time); requestAnimationFrame(loop); };
resize();
draw(0);
addEventListener('resize', () => { resize(); draw(performance.now()); });
if (!reduceMotion) {
  new IntersectionObserver(([entry]) => {
    const visible = entry.isIntersecting;
    if (visible && !running) { running = true; requestAnimationFrame(loop); }
    else if (!visible) running = false;
  }).observe(canvas);
}
