document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const toggle = document.querySelector('.nav-toggle');
  const list = document.getElementById('nav-list');
  const setOpen = (open) => {
    list.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(!list.classList.contains('open')));
  list.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && list.classList.contains('open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  const menu = document.querySelector('.has-menu');
  const menuBtn = menu.querySelector('.menu-btn');
  const setMenu = (open) => {
    menu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  };
  menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      menuBtn.focus();
    }
  });

  const chapters = [...document.querySelectorAll('.chapter[id]')];
  if (chapters.length) {
    const stars = document.createElement('ol');
    stars.className = 'starnav';
    stars.setAttribute('aria-hidden', 'true');
    const links = chapters.map((chapter) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${chapter.id}`;
      a.tabIndex = -1;
      a.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 0l2.400 9.600L24 12l-9.600 2.400L12 24l-2.400-9.600L0 12l9.600-2.400z"/></svg>';
      li.append(a);
      stars.append(li);
      return a;
    });
    document.body.append(stars);
    const mark = () => {
      const mid = innerHeight / 2;
      chapters.forEach((chapter, n) => {
        const r = chapter.getBoundingClientRect();
        links[n].classList.toggle('here', r.top <= mid && r.bottom > mid);
      });
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
  }

  // A launch played backwards: far out in space at the top of the page, back on the pad at the bottom.
  // Scrolling up plays it forwards.
  const rocket = document.createElement('div');
  rocket.className = 'rocket';
  rocket.setAttribute('aria-hidden', 'true');
  rocket.innerHTML = `
    <svg viewBox="0 0 120 560">
      <defs>
        <linearGradient id="rk-hull" x1="0" x2="1">
          <stop offset="0" stop-color="#dfe3ea"/><stop offset="0.3" stop-color="#ffffff"/>
          <stop offset="0.68" stop-color="#a9b0bd"/><stop offset="1" stop-color="#565d6a"/>
        </linearGradient>
        <linearGradient id="rk-dark" x1="0" x2="1">
          <stop offset="0" stop-color="#3d424d"/><stop offset="0.3" stop-color="#6a7180"/><stop offset="1" stop-color="#101216"/>
        </linearGradient>
        <linearGradient id="rk-fire" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="0.1" stop-color="#fff1c2"/>
          <stop offset="0.38" stop-color="#ffb04a" stop-opacity="0.8"/>
          <stop offset="0.72" stop-color="#f2682c" stop-opacity="0.3"/>
          <stop offset="1" stop-color="#f2682c" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <g class="plume"><g class="flame">
        <path d="M47 248C38 330 30 440 60 552 90 440 82 330 73 248Z" fill="url(#rk-fire)"/>
        <path d="M53 248C50 290 53 340 60 392 67 340 70 290 67 248Z" fill="#fff" opacity="0.85"/>
      </g></g>
      <path d="M44 198 24 244 44 234Z" fill="#59606d"/>
      <path d="M76 198 96 244 76 234Z" fill="#23262d"/>
      <path d="M60 6C50 28 44 52 44 80V230H76V80C76 52 70 28 60 6Z" fill="url(#rk-hull)"/>
      <path d="M60 6C54 19 50 32 47.500 46H72.500C70 32 66 19 60 6Z" fill="url(#rk-dark)"/>
      <rect x="44" y="92" width="32" height="4" fill="url(#rk-dark)"/>
      <rect x="44" y="146" width="32" height="13" fill="url(#rk-dark)"/>
      <rect x="44" y="218" width="32" height="12" fill="url(#rk-dark)"/>
      <path d="M47 230H55L57 249H44.500ZM56 230H64L66.500 249H53.500ZM65 230H73L75.500 249H62.500Z" fill="#1b1d22"/>
      <path d="M58 198 60 190 62 198 62 232H58Z" fill="#8a919e"/>
    </svg>
    <span class="clock"></span>`;
  document.body.append(rocket);
  const clock = rocket.querySelector('.clock');
  const lanes = [...document.querySelectorAll('[data-side]')];
  let queued = false;
  const fly = () => {
    queued = false;
    const vw = innerWidth;
    const vh = innerHeight;
    const room = document.documentElement.scrollHeight - vh;
    const p = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 1;
    const phone = vw < 760;
    let side = 'right';
    for (const el of lanes) {
      if (el.getBoundingClientRect().top <= vh * 0.5) side = el.dataset.side;
    }
    const x = phone ? vw * 0.86 : side === 'left' ? vw * 0.24 : vw * 0.76;
    const size = phone ? 0.3 + 0.25 * p : 0.5 + 0.5 * p;
    // The ground under the rocket, from the same circle field.js draws the planet with.
    const radius = 0.5 + 0.6 * vw / vh;
    const dx = (x - vw / 2) / vh;
    const ground = (0.62 + radius - Math.sqrt(radius * radius - dx * dx)) * vh;
    const high = vh * 0.16;
    const y = high + (ground - 249 * size - high) * p;
    rocket.style.setProperty('--s', size);
    rocket.style.setProperty('--burn', 0.22 + 0.4 * Math.min(1, (1 - p) / 0.08));
    rocket.style.transform = `translate(${(x - 60 * size).toFixed(1)}px, ${y.toFixed(1)}px) scale(${size.toFixed(3)})`;
    const secs = Math.floor((1 - p) * 540);
    clock.textContent = `T+ 00:${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(fly);
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  fly();

  // Letters are split for the entrance; the heading keeps its full name for screen readers.
  const name = document.querySelector('.name');
  if (name && !calm) {
    let i = 0;
    name.setAttribute('aria-label', name.textContent.replace(/\s+/g, ' ').trim());
    name.querySelectorAll(':scope > span').forEach((word) => {
      const letters = [...word.textContent];
      word.textContent = '';
      word.setAttribute('aria-hidden', 'true');
      letters.forEach((ch) => {
        const span = document.createElement('span');
        span.className = 'ch';
        span.style.setProperty('--i', i++);
        span.textContent = ch;
        word.append(span);
      });
    });
  }

  const seen = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      seen.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('[data-reveal]').forEach((el) => seen.observe(el));
});
