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
