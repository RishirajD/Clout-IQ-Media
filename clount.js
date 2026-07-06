/* ==========================================================
   clount.js
   Simple vanilla JS interactions for Clout IQ Media
   Link this at the end of <body> in index.html:
   <script src="clount.js"></script>
========================================================== */

document.addEventListener('DOMContentLoaded', function () {

  /* ----------------------------------------------------
     0. NAV LINK <-> SECTION MAPPING
     Matches your header/footer nav text (Home, About Us,
     Services, Our Work, Influencers, Blog, Contact Us) to
     the actual sections already in your page, assigns an
     id to each if it doesn't have one, and rewrites the
     link's href to point at it. This makes every nav link
     actually scroll to the right place without you having
     to hand-edit index.html.
  ---------------------------------------------------- */
  const SECTION_MAP = [
    { label: 'home',        selector: 'header',              id: 'home' },
    { label: 'about us',    selector: '.why-section',        id: 'about' },
    { label: 'services',    selector: '.services',           id: 'services' },
    { label: 'our work',    selector: '.brands-section',     id: 'our-work' },
    { label: 'influencers', selector: '.categories-section', id: 'influencers' },
    { label: 'blog',        selector: '.process-section',    id: 'blog' },
    { label: 'contact us',  selector: 'footer',              id: 'contact' }
  ];

  const sectionLookup = {}; // id -> DOM element, for scrollspy

  function wireNavLinks() {
    const navLinks = document.querySelectorAll('nav ul li a, .footer-links a');

    navLinks.forEach(link => {
      const text = link.textContent.trim().toLowerCase();
      const match = SECTION_MAP.find(item => item.label === text);
      if (!match) return;

      const target = document.querySelector(match.selector);
      if (!target) return;

      if (!target.id) target.id = match.id;
      link.setAttribute('href', '#' + target.id);
      link.dataset.navTarget = target.id;

      sectionLookup[target.id] = target;
    });
  }

  /* ----------------------------------------------------
     1. SMOOTH SCROLL FOR ALL ANCHOR LINKS
     Accounts for the sticky header height so sections
     don't end up hidden behind it.
  ---------------------------------------------------- */
  function initSmoothAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', function (e) {
        const targetId = this.getAttribute('href');
        if (targetId.length <= 1) return;

        const targetEl = document.querySelector(targetId);
        if (!targetEl) return;

        e.preventDefault();
        const header = document.querySelector('header');
        const headerHeight = header ? header.offsetHeight : 0;
        const top = targetEl.getBoundingClientRect().top + window.pageYOffset - headerHeight + 1;

        window.scrollTo({ top, behavior: 'smooth' });
        closeMobileNav();
      });
    });
  }

  /* ----------------------------------------------------
     2. SCROLLSPY - highlight active nav link
  ---------------------------------------------------- */
  function initScrollSpy() {
    const ids = Object.keys(sectionLookup);
    if (!ids.length || !('IntersectionObserver' in window)) return;

    const navAnchors = document.querySelectorAll('nav ul li a[data-nav-target]');

    const setActive = (id) => {
      navAnchors.forEach(a => {
        a.classList.toggle('active-link', a.dataset.navTarget === id);
      });
    };

    const spyObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          setActive(entry.target.id);
        }
      });
    }, {
      rootMargin: '-45% 0px -45% 0px', // trigger when section crosses middle of viewport
      threshold: 0
    });

    ids.forEach(id => spyObserver.observe(sectionLookup[id]));
  }

  /* ----------------------------------------------------
     3. SCROLL PROGRESS BAR
  ---------------------------------------------------- */
  function initScrollProgress() {
    const bar = document.createElement('div');
    bar.id = 'scrollProgress';
    document.body.appendChild(bar);

    window.addEventListener('scroll', () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width = pct + '%';
    });
  }

  /* ----------------------------------------------------
     4. SCROLL REVEAL
  ---------------------------------------------------- */
  function tagRevealElements() {
    document.querySelectorAll('.section-title, .process-small-title, .process-title, .why-small-title')
      .forEach(el => el.classList.add('reveal'));

    const services = document.querySelector('.services');
    if (services) services.classList.add('reveal', 'stagger');

    const whyFeatures = document.querySelector('.why-features');
    if (whyFeatures) whyFeatures.classList.add('reveal', 'stagger');

    const whyLeft = document.querySelector('.why-left');
    if (whyLeft) whyLeft.classList.add('reveal-left');

    const processSteps = document.querySelector('.process-steps');
    if (processSteps) processSteps.classList.add('reveal', 'stagger');

    const ctaBanner = document.querySelector('.cta-banner');
    if (ctaBanner) ctaBanner.classList.add('reveal-zoom');

    document.querySelectorAll('.stat').forEach(el => el.classList.add('reveal'));
    document.querySelectorAll('.footer-col').forEach(el => el.classList.add('reveal'));
  }

  function initScrollReveal() {
    const revealEls = document.querySelectorAll(
      '.reveal, .reveal-left, .reveal-right, .reveal-zoom, .reveal-rotate'
    );

    if (!('IntersectionObserver' in window)) {
      revealEls.forEach(el => el.classList.add('active'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.15,
      rootMargin: '0px 0px -40px 0px'
    });

    revealEls.forEach(el => observer.observe(el));
  }

  /* ----------------------------------------------------
     5. STAT COUNT-UP
  ---------------------------------------------------- */
  function initStatCounters() {
    const stats = document.querySelectorAll('.stat strong');
    if (!stats.length) return;

    const parseTarget = (text) => {
      const match = text.match(/([\d,.]+)/);
      if (!match) return null;
      const numeric = parseFloat(match[1].replace(/,/g, ''));
      const prefix = text.slice(0, match.index);
      const suffix = text.slice(match.index + match[1].length);
      return { numeric, prefix, suffix, original: text };
    };

    const animateCount = (el) => {
      const data = parseTarget(el.textContent.trim());
      if (!data || isNaN(data.numeric)) return;

      const duration = 1400;
      const start = performance.now();
      const to = data.numeric;
      const isDecimal = data.original.includes('.');

      function step(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = to * eased;

        let displayVal;
        if (isDecimal) {
          displayVal = current.toFixed(1);
        } else {
          displayVal = Math.floor(current).toLocaleString('en-IN');
        }

        el.textContent = data.prefix + displayVal + data.suffix;

        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = data.original;
        }
      }
      requestAnimationFrame(step);
    };

    if (!('IntersectionObserver' in window)) return;

    const statObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.parentElement.classList.add('active');
          animateCount(entry.target);
          statObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });

    stats.forEach(el => statObserver.observe(el));
  }

  /* ----------------------------------------------------
     6. STICKY HEADER SHRINK ON SCROLL
  ---------------------------------------------------- */
  function initHeaderScroll() {
    const header = document.querySelector('header');
    if (!header) return;

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          header.classList.toggle('scrolled', window.scrollY > 40);
          ticking = false;
        });
        ticking = true;
      }
    });
  }

  /* ----------------------------------------------------
     7. BACK TO TOP BUTTON
  ---------------------------------------------------- */
  function initBackToTop() {
    const btn = document.createElement('button');
    btn.id = 'backToTop';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '&uarr;';
    document.body.appendChild(btn);

    window.addEventListener('scroll', () => {
      btn.classList.toggle('show', window.scrollY > 400);
    });

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    addRipple(btn);
  }

  /* ----------------------------------------------------
     8. MOBILE NAV TOGGLE (with overlay + escape key)
  ---------------------------------------------------- */
  let navList, toggle, overlay;

  function initMobileNav() {
    const nav = document.querySelector('.nav');
    navList = document.querySelector('nav ul');
    if (!nav || !navList) return;

    toggle = document.createElement('button');
    toggle.className = 'nav-toggle';
    toggle.setAttribute('aria-label', 'Toggle navigation menu');
    toggle.innerHTML = '<span></span><span></span><span></span>';

    const ctaBtn = nav.querySelector('.cta-btn');
    if (ctaBtn) {
      nav.insertBefore(toggle, ctaBtn);
    } else {
      nav.appendChild(toggle);
    }

    overlay = document.createElement('div');
    overlay.className = 'nav-overlay';
    document.body.appendChild(overlay);

    toggle.addEventListener('click', () => {
      const isOpen = navList.classList.contains('open');
      isOpen ? closeMobileNav() : openMobileNav();
    });

    overlay.addEventListener('click', closeMobileNav);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMobileNav();
    });
  }

  function openMobileNav() {
    if (!navList) return;
    navList.classList.add('open');
    toggle.classList.add('open');
    overlay.classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileNav() {
    if (!navList) return;
    navList.classList.remove('open');
    toggle && toggle.classList.remove('open');
    overlay && overlay.classList.remove('show');
    document.body.style.overflow = '';
  }

  /* ----------------------------------------------------
     9. PAUSE INFINITE SCROLL ROWS ON HOVER
  ---------------------------------------------------- */
  function initMarqueeHoverPause() {
    document.querySelectorAll('.infinite-scroll').forEach(row => {
      row.addEventListener('mouseenter', () => {
        row.style.animationPlayState = 'paused';
      });
      row.addEventListener('mouseleave', () => {
        row.style.animationPlayState = 'running';
      });
    });
  }

  /* ----------------------------------------------------
     10. RIPPLE CLICK EFFECT
     Works on any button/link passed to addRipple, and is
     auto-applied to all key interactive elements below.
  ---------------------------------------------------- */
  function addRipple(el) {
    el.addEventListener('click', function (e) {
      const rect = this.getBoundingClientRect();
      const ripple = document.createElement('span');
      const size = Math.max(rect.width, rect.height);
      const x = (e.clientX || rect.left + rect.width / 2) - rect.left - size / 2;
      const y = (e.clientY || rect.top + rect.height / 2) - rect.top - size / 2;

      ripple.className = 'ripple-el';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = x + 'px';
      ripple.style.top = y + 'px';

      const computedPosition = getComputedStyle(this).position;
      if (computedPosition === 'static') this.style.position = 'relative';
      this.style.overflow = 'hidden';

      this.appendChild(ripple);
      setTimeout(() => ripple.remove(), 650);
    });
  }

  function initRippleButtons() {
    document.querySelectorAll(
      '.cta-btn, .cta-banner-btn, .view-all-btn, .why-btn, nav ul li a, .footer-social a'
    ).forEach(addRipple);
  }

  /* ----------------------------------------------------
     11. BUTTON CLICK FEEDBACK (subtle press-down)
  ---------------------------------------------------- */
  function initButtonFeedback() {
    document.querySelectorAll('.cta-btn, .cta-banner-btn, .view-all-btn').forEach(btn => {
      btn.addEventListener('mousedown', function () {
        this.style.transform = 'scale(0.96)';
      });
      ['mouseup', 'mouseleave'].forEach(evt => {
        btn.addEventListener(evt, function () {
          this.style.transform = '';
        });
      });
    });
  }

  /* ----------------------------------------------------
     12. "View All Brands" / demo buttons that have no
     real destination yet - gentle shake to signal they're
     placeholders, plus console note for the developer.
  ---------------------------------------------------- */
  function initPlaceholderButtons() {
    document.querySelectorAll('a[href="#"]:not([data-nav-target])').forEach(link => {
      // Only for non-nav placeholder links, avoid double-handling nav
      if (link.closest('nav')) return;
    });
  }

  /* ---------------------------------------------------- INIT ALL ---------------------------------------------------- */
  wireNavLinks();
  initSmoothAnchors();
  initScrollSpy();
  initScrollProgress();
  tagRevealElements();
  initScrollReveal();
  initStatCounters();
  initHeaderScroll();
  initBackToTop();
  initMobileNav();
  initMarqueeHoverPause();
  initRippleButtons();
  initButtonFeedback();
  initPlaceholderButtons();

});
