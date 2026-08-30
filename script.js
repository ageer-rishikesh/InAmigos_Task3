// ==========================================================
// WAYFINDER — vanilla JS interactions
// ==========================================================
document.addEventListener('DOMContentLoaded', () => {

  // ---------- footer year ----------
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ---------- sticky header shadow ----------
  const header = document.getElementById('siteHeader');
  const backToTop = document.getElementById('backToTop');

  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 12);
    backToTop.classList.toggle('visible', window.scrollY > 500);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ---------- mobile nav toggle ----------
  const navToggle = document.getElementById('navToggle');
  const mainNav = document.getElementById('mainNav');

  navToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  mainNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  // ---------- active nav link on scroll ----------
  const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
  const sections = navLinks
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const id = '#' + entry.target.id;
      const link = navLinks.find(l => l.getAttribute('href') === id);
      if (!link) return;
      if (entry.isIntersecting) {
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

  sections.forEach(section => sectionObserver.observe(section));

  // ---------- scroll reveal ----------
  const revealTargets = document.querySelectorAll(
    '.about-grid, .course-card, .path-steps, .enroll-grid'
  );
  revealTargets.forEach(el => el.setAttribute('data-reveal', ''));

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll('[data-reveal]').forEach(el => revealObserver.observe(el));

  // ---------- interactive starfield ----------
  const canvas = document.getElementById('starfield');
  if (canvas) initStarfield(canvas);

  function initStarfield(canvas) {
    const ctx = canvas.getContext('2d');
    const hero = canvas.closest('.hero');
    let width, height, stars, mouse = { x: 0, y: 0, active: false };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      width = canvas.width = hero.offsetWidth;
      height = canvas.height = hero.offsetHeight;
      const count = Math.floor((width * height) / 6000);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.4 + 0.4,
        baseAlpha: Math.random() * 0.5 + 0.3,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinklePhase: Math.random() * Math.PI * 2,
        parallax: Math.random() * 0.04 + 0.01
      }));
    }

    hero.addEventListener('mousemove', (e) => {
      const rect = hero.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    });
    hero.addEventListener('mouseleave', () => { mouse.active = false; });

    let frame = 0;
    function draw() {
      frame++;
      ctx.clearRect(0, 0, width, height);

      stars.forEach(star => {
        let dx = 0, dy = 0;
        if (mouse.active) {
          dx = (mouse.x - width / 2) * star.parallax;
          dy = (mouse.y - height / 2) * star.parallax;
        }
        const twinkle = reduceMotion ? 0 : Math.sin(frame * star.twinkleSpeed + star.twinklePhase) * 0.35;
        const alpha = Math.max(0.1, Math.min(1, star.baseAlpha + twinkle));
        ctx.beginPath();
        ctx.arc(star.x + dx, star.y + dy, star.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(243,236,217,${alpha.toFixed(2)})`;
        ctx.fill();
      });

      // faint constellation lines near the cursor
      if (mouse.active) {
        const near = stars
          .map(s => ({ s, d: Math.hypot(s.x - mouse.x, s.y - mouse.y) }))
          .filter(o => o.d < 140)
          .sort((a, b) => a.d - b.d)
          .slice(0, 6);

        ctx.strokeStyle = 'rgba(217,164,65,0.25)';
        ctx.lineWidth = 1;
        for (let i = 0; i < near.length; i++) {
          for (let j = i + 1; j < near.length; j++) {
            const a = near[i].s, b = near[j].s;
            if (Math.hypot(a.x - b.x, a.y - b.y) < 120) {
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
      }

      requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener('resize', resize);
    draw();
  }

  // ---------- enroll form validation (client-side only, no backend) ----------
  const form = document.getElementById('enrollForm');
  const status = document.getElementById('formStatus');

  const validators = {
    name: (v) => v.trim().length >= 2 || 'Please enter your name.',
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Please enter a valid email address.'
  };

  const showError = (fieldName, message) => {
    const errorEl = form.querySelector(`[data-error-for="${fieldName}"]`);
    if (errorEl) errorEl.textContent = message || '';
  };

  Object.keys(validators).forEach(fieldName => {
    const field = form.elements[fieldName];
    if (!field) return;
    field.addEventListener('blur', () => {
      const result = validators[fieldName](field.value);
      showError(fieldName, result === true ? '' : result);
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let firstInvalid = null;
    let allValid = true;

    Object.keys(validators).forEach(fieldName => {
      const field = form.elements[fieldName];
      const result = validators[fieldName](field.value);
      if (result !== true) {
        allValid = false;
        showError(fieldName, result);
        if (!firstInvalid) firstInvalid = field;
      } else {
        showError(fieldName, '');
      }
    });

    if (!allValid) {
      status.textContent = '';
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    // No backend is wired up — this is a front-end demo only.
    const name = form.elements['name'].value.trim();
    status.textContent = `Clear skies, ${name.split(' ')[0]} — the syllabus is on its way to your inbox.`;
    form.reset();
  });

});