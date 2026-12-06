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

  // A launch played backwards: on the pad at the bottom of the page, far downrange at the top.
  // Scrolling up plays it forwards.
  const still = calm || new URLSearchParams(location.search).has('static');
  const tower = [];
  for (let y = 40; y < 290; y += 25) {
    const flip = (y / 25) % 2 < 1;
    tower.push(`M64 ${y}H86M${flip ? 64 : 86} ${y}L${flip ? 86 : 64} ${Math.min(290, y + 25)}`);
  }
  const launch = document.createElement('div');
  launch.className = 'launch';
  launch.setAttribute('aria-hidden', 'true');
  launch.innerHTML = `
    <div class="pad"><svg viewBox="0 0 260 300">
      <path d="M196 290V70M190 290 196 150 202 290M196 70 86 44" fill="none" stroke="#7d8492" stroke-width="0.8"/>
      <path d="${tower.join('')}" fill="none" stroke="#7d8492" stroke-width="1"/>
      <path d="M64 290V40H86V290M75 40V8" fill="none" stroke="#b4bac5" stroke-width="1.8"/>
      <path d="M86 94H118V98H86ZM86 166H117V170H86Z" fill="#8a919e"/>
      <path d="M58 40H92V36H58Z" fill="#b4bac5"/>
      <circle cx="75" cy="8" r="1.8" fill="#ff5a4a"/>
      <path d="M96 276H164L174 290H86Z" fill="#2b2f37"/>
      <path d="M94 273H166V277H94Z" fill="#6d7480"/>
      <path d="M40 290H222" stroke="#3a3f49" stroke-width="2"/>
    </svg></div>
    <canvas class="smoke"></canvas>
    <div class="rocket"><svg viewBox="0 0 120 560">
      <defs>
        <linearGradient id="rk-hull" x1="0" x2="1">
          <stop offset="0" stop-color="#c9ced8"/><stop offset="0.28" stop-color="#ffffff"/>
          <stop offset="0.62" stop-color="#b3b9c5"/><stop offset="1" stop-color="#4f5562"/>
        </linearGradient>
        <linearGradient id="rk-dark" x1="0" x2="1">
          <stop offset="0" stop-color="#3d424d"/><stop offset="0.3" stop-color="#6a7180"/><stop offset="1" stop-color="#101216"/>
        </linearGradient>
        <linearGradient id="rk-soot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#17181c" stop-opacity="0"/><stop offset="1" stop-color="#17181c" stop-opacity="0.6"/>
        </linearGradient>
        <linearGradient id="rk-fire" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="0.12" stop-color="#fff1c2"/>
          <stop offset="0.4" stop-color="#ffb04a" stop-opacity="0.8"/>
          <stop offset="0.75" stop-color="#f2682c" stop-opacity="0.28"/>
          <stop offset="1" stop-color="#f2682c" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="rk-vac" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/>
          <stop offset="0.3" stop-color="#bcd3ff" stop-opacity="0.16"/>
          <stop offset="1" stop-color="#cfe0ff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <g class="plume"><g class="flame">
        <g class="vac">
          <path d="M52 250C34 290 14 350 16 420 40 452 80 452 104 420 106 350 86 290 68 250Z" fill="url(#rk-vac)"/>
          <path d="M55 250C52 270 54 292 60 316 66 292 68 270 65 250Z" fill="#fff" opacity="0.8"/>
        </g>
        <g class="sea">
          <path d="M51 250C45 300 43 362 60 446 77 362 75 300 69 250Z" fill="url(#rk-fire)"/>
          <path d="M55 250C54 276 56 302 60 334 64 302 66 276 65 250Z" fill="#fff" opacity="0.85"/>
          <ellipse cx="60" cy="268" rx="4.2" ry="3" fill="#fff"/>
          <ellipse cx="60" cy="286" rx="3.4" ry="2.6" fill="#fff" opacity="0.65"/>
          <ellipse cx="60" cy="302" rx="2.6" ry="2.2" fill="#fff" opacity="0.4"/>
        </g>
      </g></g>
      <path d="M47 212 35 245 47 240Z" fill="#59606d"/>
      <path d="M73 212 85 245 73 240Z" fill="#23262d"/>
      <path d="M60 8C53 20 45 34 45 50V84L47 92V240H73V92L75 84V50C75 34 67 20 60 8Z" fill="url(#rk-hull)"/>
      <path d="M60 8C57.500 12.500 55 17 53.200 22H66.800C65 17 62.500 12.500 60 8Z" fill="url(#rk-dark)"/>
      <path d="M60 22V84M47 104H73M47 116H73M47 162H73M47 188H73M47 214H73" fill="none" stroke="#14161a" stroke-width="0.6" opacity="0.3"/>
      <path d="M45 82H75V85H45Z" fill="#7d8492"/>
      <path d="M47 126H73V139H47Z" fill="url(#rk-dark)"/>
      <path d="M64.500 139H66.500V236H64.500Z" fill="#8a919e"/>
      <path d="M52 146H58V156H52Z" fill="#23262d" opacity="0.7"/>
      <path d="M47 170H73V240H47Z" fill="url(#rk-soot)"/>
      <path d="M47 240H73L74 246H46Z" fill="url(#rk-dark)"/>
      <path d="M47.500 246H54.500L56 251H46ZM56.500 246H63.500L65 251H55ZM65.500 246H72.500L74 251H64Z" fill="#15171b"/>
    </svg></div>
    <span class="clock"></span>`;
  document.body.append(launch);
  const pad = launch.querySelector('.pad');
  const rocket = launch.querySelector('.rocket');
  const clock = launch.querySelector('.clock');
  const smoke = launch.querySelector('.smoke');
  const pen = smoke.getContext('2d');

  const puff = (r, g, b) => {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const ink = sprite.getContext('2d');
    const fill = ink.createRadialGradient(32, 32, 0, 32, 32, 32);
    fill.addColorStop(0, `rgba(${r},${g},${b},0.9)`);
    fill.addColorStop(0.5, `rgba(${r},${g},${b},0.35)`);
    fill.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ink.fillStyle = fill;
    ink.fillRect(0, 0, 64, 64);
    return sprite;
  };
  const lit = puff(236, 238, 244);
  const shade = puff(118, 124, 138);
  const hot = puff(255, 190, 110);
  const blot = (sprite, x, y, r, alpha) => {
    pen.globalAlpha = alpha;
    pen.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  };

  const ease = (from, to, x) => {
    const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
    return t * t * (3 - 2 * t);
  };
  const noise = (n) => {
    const f = Math.sin(n * 127.1) * 43758.5453;
    return f - Math.floor(f);
  };

  let geo;
  let trail = [];
  // How far the view has climbed. It starts at the planet's own drop rate and levels off once the pad is gone.
  const camera = (t) => geo.reach * (1 - Math.exp(-t * geo.sink / geo.reach));
  const size = (t) => geo.k * (1 - 0.45 * Math.pow(t, 0.7));
  // Straight up off the pad, then pitching over downrange.
  const place = (t) => {
    const s = Math.pow(Math.min(1, Math.max(0, t)), 0.8);
    const r = 1 - s;
    const [a, b, c, d] = geo.pts;
    const at = (i) => r * r * r * a[i] + 3 * r * r * s * b[i] + 3 * r * s * s * c[i] + s * s * s * d[i];
    return [at(0), at(1)];
  };
  const heading = (t) => {
    const from = place(Math.min(t, 0.996));
    const to = place(Math.min(t, 0.996) + 0.004);
    const climb = camera(Math.min(t, 0.996) + 0.004) - camera(Math.min(t, 0.996));
    const turn = Math.atan2(to[0] - from[0], from[1] - to[1] + climb);
    return Math.min(1.3, Math.max(turn, geo.lean * (1 - ease(0, 0.06, t))));
  };

  const lay = () => {
    const list = [];
    let last = null;
    let run = 0;
    for (let t = 0.003; t < 0.62; t += 0.0005) {
      const [x, y] = place(t);
      const deep = y - camera(t);
      if (last) run += Math.hypot(x - last[0], deep - last[1]);
      last = [x, deep];
      const s = size(t);
      if (run < 9 * s) continue;
      run = 0;
      list.push({ t, x, y: deep, s, sway: noise(list.length) - 0.5, lift: noise(list.length + 0.5) - 0.5 });
    }
    return list;
  };

  const measure = () => {
    const vw = innerWidth;
    const vh = innerHeight;
    const room = document.documentElement.scrollHeight - vh;
    const phone = vw < 760;
    const k = phone ? 0.66 : 1.4;
    const x0 = vw * (phone ? 0.52 : 0.66);
    // The ground under the pad, from the same circle field.js draws the planet with.
    const radius = 0.5 + 0.6 * vw / vh;
    const dx = (x0 - vw / 2) / vh;
    const drop = Math.sqrt(radius * radius - dx * dx);
    const ground = (0.62 + radius - drop) * vh;
    const lean = Math.atan2(dx, drop);
    const sink = 0.9 * Math.max(1, room);
    const up = [Math.sin(lean), -Math.cos(lean)];
    const base = [x0 + up[0] * 14 * k, ground + up[1] * 14 * k];
    geo = {
      vw, vh, room, phone, k, x0, ground, lean, sink,
      quiet: phone || !document.querySelector('#field[data-sun]'),
      reach: vh * 1.6,
      pts: [
        base,
        [base[0] + up[0] * vh * 0.22, base[1] + up[1] * vh * 0.22],
        [vw * (phone ? 0.8 : 0.72), vh * 0.42],
        [vw * (phone ? 0.9 : 0.9), vh * 0.34]
      ]
    };
    smoke.width = vw;
    smoke.height = vh;
    trail = lay();
  };

  const paint = (t, soil) => {
    const { vw, vh, k, x0 } = geo;
    pen.clearRect(0, 0, vw, vh);
    const cam = camera(t);
    for (const p of trail) {
      if (p.t > t) break;
      const age = Math.min(1, (cam - camera(p.t) + (t - p.t) * vh * 2) / (vh * 1.7));
      const alpha = (1 - ease(0.3, 0.6, p.t)) * Math.pow(1 - age, 2) * 0.34;
      const r = p.s * (7 + 64 * Math.pow(age, 0.7));
      const x = p.x + (p.sway * 46 - 26) * age * p.s;
      const y = p.y + cam + p.lift * 30 * age * p.s;
      if (alpha < 0.01 || y - r > vh) continue;
      blot(shade, x - r * 0.16, y + r * 0.18, r, alpha * 0.8);
      blot(lit, x + r * 0.1, y - r * 0.1, r * 0.92, alpha);
      if (age < 0.05) blot(hot, x, y, r * 1.3, (1 - age / 0.05) * 0.7);
    }
    // The cloud that rolls out across the pad at ignition.
    const fire = ease(0, 0.012, t);
    if (fire > 0 && soil - 80 * k < vh) {
      const spread = Math.min(1, geo.sink * t / (vh * 0.3));
      for (let i = 0; i < 18; i++) {
        const way = i % 2 ? 1 : -1;
        const x = x0 + way * (20 + (i / 18 + noise(i + 40) * 0.5) * 190 * spread) * k;
        const y = soil - (6 + noise(i + 9) * 34 * spread) * k;
        const r = (16 + (20 + 46 * noise(i + 3)) * spread) * k;
        blot(shade, x - r * 0.16, y + r * 0.18, r, fire * 0.42);
        blot(lit, x + r * 0.1, y - r * 0.1, r * 0.92, fire * 0.5);
      }
      blot(hot, x0, soil - 18 * k, 46 * k, fire * 0.55 * (1 - spread * 0.6));
    }
    pen.globalAlpha = 1;
  };

  const render = (t) => {
    const { vh, k, x0, ground, lean, sink } = geo;
    const [x, y] = place(t);
    const s = size(t);
    rocket.style.transform = `translate(${(x - 60).toFixed(1)}px, ${(y - 249).toFixed(1)}px) rotate(${heading(t).toFixed(4)}rad) scale(${s.toFixed(3)})`;
    rocket.style.setProperty('--burn', (ease(0, 0.012, t) * (0.55 + 0.45 * ease(0, 0.4, t))).toFixed(3));
    rocket.style.setProperty('--vac', ease(0.35, 0.75, t).toFixed(3));
    const soil = ground + sink * t;
    pad.style.visibility = soil - 300 * k > vh ? 'hidden' : 'visible';
    pad.style.transform = `translate(${(x0 - 130).toFixed(1)}px, ${(soil - 290).toFixed(1)}px) rotate(${lean.toFixed(4)}rad) scale(${k})`;
    clock.style.transform = `translate(calc(${(x - 40 * s - 18).toFixed(1)}px - 100%), ${(y - 150 * s).toFixed(1)}px)`;
    const secs = Math.floor(t * 540);
    clock.textContent = `T+ 00:${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
    // Where the flight passes behind body text it is turned down, and back up at the pad.
    launch.style.opacity = geo.quiet ? (1 - 0.55 * ease(0.04, 0.18, t)).toFixed(3) : '';
    paint(t, soil);
  };

  let shown = -1;
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(fly);
  };
  const fly = () => {
    queued = false;
    const room = document.documentElement.scrollHeight - innerHeight;
    if (!geo || room !== geo.room || innerWidth !== geo.vw || innerHeight !== geo.vh) measure();
    const want = room > 0 ? Math.min(1, Math.max(0, 1 - scrollY / room)) : 0;
    shown = still || shown < 0 ? want : shown + (want - shown) * 0.16;
    if (Math.abs(want - shown) < 0.0004) shown = want;
    else queue();
    render(shown);
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('load', queue);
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
