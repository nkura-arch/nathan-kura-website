document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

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

  const glow = document.createElement('div');
  glow.className = 'glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.append(glow);
  dispatchEvent(new Event('scroll'));

  const bar = document.createElement('div');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);
  const track = () => {
    const room = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--scroll', room > 0 ? scrollY / room : 0);
  };
  addEventListener('scroll', track, { passive: true });
  track();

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

  if (!fine || calm) return;

  const cursor = document.createElement('div');
  cursor.className = 'cursor';
  cursor.setAttribute('aria-hidden', 'true');
  document.body.append(cursor);
  addEventListener('pointermove', (e) => {
    cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    cursor.classList.add('on');
    cursor.classList.toggle('hot', Boolean(e.target.closest('a, button')));
  });
  document.addEventListener('pointerleave', () => cursor.classList.remove('on'));

  document.querySelectorAll('.panel').forEach((panel) => {
    panel.addEventListener('pointermove', (e) => {
      const r = panel.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      panel.style.setProperty('--mx', `${px * 100}%`);
      panel.style.setProperty('--my', `${py * 100}%`);
      panel.style.setProperty('--ry', `${(px - 0.5) * 7}deg`);
      panel.style.setProperty('--rx', `${(0.5 - py) * 7}deg`);
    });
    panel.addEventListener('pointerleave', () => {
      panel.style.setProperty('--rx', '0deg');
      panel.style.setProperty('--ry', '0deg');
    });
  });

  document.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      btn.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  });
});
