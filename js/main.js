/**
 * YEA LEATHER MANUFACTURING - MAIN JAVASCRIPT
 * Quiet luxury editorial interactions with GSAP, ScrollTrigger & Lenis
 * Performance optimized: zero layout thrashing, single GSAP-driven Lenis instance.
 */

// =============================================================================
// ATELIER CONTACT CONFIGURATION — single source of truth
// Update these values before launch; empty strings hide the item from the UI.
// =============================================================================
const CONTACT = {
  WHATSAPP_NUMBER: "251913967781",         // E.164 without +, used for wa.me links
  PHONE_DISPLAY:   "+251 91 396 7781",     // Human-readable phone label
  PHONE_TEL:       "+251913967781",        // tel: href value
  EMAIL:           "yealeather@gmail.com", // mailto: href value
  ADDRESS:         "Addis Ababa, Ethiopia", // TODO: add street / area / woreda
  HOURS:           "",                      // TODO: e.g. "Mon–Sat, 9 AM – 6 PM EAT"
  MAP_EMBED_URL:   "",                      // TODO: Google Maps iframe embed URL
  SOCIALS: {
    instagram: "https://www.instagram.com/yea_leather/",
    facebook:  "",
    tiktok:    "https://www.tiktok.com/@make.leather",
    telegram:  "",
  }
};

// Legacy flat constants kept for backward-compat with existing form & WA button code
const WHATSAPP_NUMBER = CONTACT.WHATSAPP_NUMBER;
const EMAIL           = CONTACT.EMAIL;

document.addEventListener('DOMContentLoaded', () => {
  // Check for reduced motion preference
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------------------
  // 1. LENIS + GSAP INTEGRATION (SINGLE INSTANCE, GSAP TICKER DRIVEN)
  // ---------------------------------------------------------------------------
  let lenis = null;

  if (typeof Lenis !== 'undefined' && !prefersReducedMotion) {
    lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // easeOutExpo
      orientation: 'vertical',
      smoothWheel: true,
      syncTouch: false, // Touch handled natively without artificial scroll locks
    });
    window.lenis = lenis;

    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);

      // Connect Lenis to ScrollTrigger update
      lenis.on('scroll', ScrollTrigger.update);

      // Drive Lenis strictly from GSAP ticker
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });

      gsap.ticker.lagSmoothing(0);
    }
  }

  // Set Current Year in Footer
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // ---------------------------------------------------------------------------
  // 2. PRELOADER & HERO REVEAL TIMELINE
  // ---------------------------------------------------------------------------
  const preloader = document.getElementById('preloader');
  const preloaderLogo = document.getElementById('preloaderLogo');
  const preloaderLine = document.getElementById('preloaderLine');
  const preloaderSub = document.getElementById('preloaderSub');

  const heroEyebrow = document.querySelector('.hero__eyebrow');
  const heroLines = document.querySelectorAll('.hero__line');
  const heroSubtext = document.querySelector('.hero__subtext');
  const heroActions = document.querySelector('.hero__actions');
  const heroScroll = document.getElementById('heroScroll');
  const heroSideTag = document.querySelector('.hero__side-tag');

  // Hard safety timeout: Preloader must NEVER block longer than 2.2 seconds
  setTimeout(() => {
    if (preloader && preloader.style.display !== 'none') {
      preloader.style.display = 'none';
      unlockScroll();
      initHeroReveal();
    }
  }, 2200);

  function initHeroReveal() {
    if (prefersReducedMotion || typeof gsap === 'undefined') {
      if (heroLines) heroLines.forEach(l => l.style.transform = 'translateY(0)');
      if (heroEyebrow) heroEyebrow.style.opacity = '1';
      if (heroSubtext) heroSubtext.style.opacity = '1';
      if (heroActions) heroActions.style.opacity = '1';
      if (heroScroll) heroScroll.style.opacity = '1';
      if (heroSideTag) heroSideTag.style.opacity = '1';
      return;
    }

    const heroTl = gsap.timeline({
      defaults: {
        ease: 'power3.out',
        duration: 0.95,
      }
    });

    heroTl
      .to(heroEyebrow, {
        opacity: 1,
        y: 0,
        duration: 0.7,
      })
      .to(heroLines, {
        y: '0%',
        duration: 1.0,
        stagger: 0.15,
      }, '-=0.45')
      .to(heroSubtext, {
        opacity: 1,
        y: 0,
        duration: 0.8,
      }, '-=0.65')
      .to(heroActions, {
        opacity: 1,
        y: 0,
        duration: 0.8,
      }, '-=0.6')
      .to([heroScroll, heroSideTag], {
        opacity: 1,
        duration: 0.9,
      }, '-=0.5');
  }

  function unlockScroll() {
    document.body.style.overflow = '';
    if (window.lenis) {
      window.lenis.start();
      window.lenis.resize();
    }
  }

  const arrivingFromPageTransition = sessionStorage.getItem('yea_transition_active') === '1';

  if (preloader && !arrivingFromPageTransition && !prefersReducedMotion && typeof gsap !== 'undefined') {
    const preloaderTl = gsap.timeline({
      onComplete: () => {
        preloader.style.display = 'none';
        unlockScroll();
      }
    });

    preloaderTl
      .to(preloaderLogo, {
        opacity: 1,
        y: 0,
        duration: 0.38,
        ease: 'power2.out',
      })
      .to(preloaderLine, {
        scaleX: 1,
        duration: 0.42,
        ease: 'power3.inOut',
      }, '-=0.18')
      .to(preloaderSub, {
        opacity: 1,
        y: 0,
        duration: 0.3,
        ease: 'power2.out',
      }, '-=0.2')
      .to({}, { duration: 0.05 })
      .to(preloader, {
        yPercent: -100,
        duration: 0.55,
        ease: 'power3.inOut',
        onStart: () => {
          initHeroReveal();
        }
      });
  } else {
    if (preloader) preloader.style.display = 'none';
    unlockScroll();
    initHeroReveal();
  }

  // ---------------------------------------------------------------------------
  // 3. NAVBAR SCROLL EFFECT
  // ---------------------------------------------------------------------------
  const navbar = document.getElementById('navbar');

  function updateNavbar(scrollY) {
    const currentY = typeof scrollY === 'number' ? scrollY : (window.scrollY || document.documentElement.scrollTop);
    if (currentY > 50) {
      navbar.classList.add('navbar--scrolled');
    } else {
      navbar.classList.remove('navbar--scrolled');
    }
  }

  if (lenis) {
    lenis.on('scroll', (e) => updateNavbar(e.scroll));
  } else {
    window.addEventListener('scroll', () => updateNavbar(), { passive: true });
  }
  updateNavbar(0);

  // ---------------------------------------------------------------------------
  // 4. MOBILE MENU TOGGLE & STAGGERED REVEAL
  // ---------------------------------------------------------------------------
  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  const mobileLinks = document.querySelectorAll('.mobile-menu__link');

  let isMenuOpen = false;

  function toggleMenu(forceClose = false) {
    const floatingWA = document.getElementById('floatingWA');
    if (forceClose || isMenuOpen) {
      isMenuOpen = false;
      menuToggle.classList.remove('is-active');
      menuToggle.setAttribute('aria-expanded', 'false');
      mobileMenu.classList.remove('is-open');
      mobileMenu.setAttribute('aria-hidden', 'true');
      unlockScroll();
      if (floatingWA) floatingWA.classList.remove('is-hidden');
    } else {
      isMenuOpen = true;
      menuToggle.classList.add('is-active');
      menuToggle.setAttribute('aria-expanded', 'true');
      mobileMenu.classList.add('is-open');
      mobileMenu.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (window.lenis) window.lenis.stop();
      if (floatingWA) floatingWA.classList.add('is-hidden');

      if (!prefersReducedMotion && typeof gsap !== 'undefined') {
        gsap.fromTo(mobileLinks, 
          { y: '100%', opacity: 0 },
          { 
            y: '0%', 
            opacity: 1, 
            duration: 0.8, 
            stagger: 0.08, 
            ease: 'power3.out',
            delay: 0.15 
          }
        );
      }
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => toggleMenu());

    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        toggleMenu(true);
      });
    });

    const mobileCta = mobileMenu.querySelector('.btn--gold-fill');
    if (mobileCta) {
      mobileCta.addEventListener('click', () => {
        toggleMenu(true);
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isMenuOpen) {
        toggleMenu(true);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 5. PERSISTENT CINEMATIC PAGE TRANSITION CONTROLLER
  //    3-Phase Sequence: Exit (scale/blur) -> Brand (wordmark + metallic sweep) -> Reveal
  //    Handles all internal links, history.pushState, popstate, and rapid clicks.
  // ---------------------------------------------------------------------------
  const pageTransition      = document.getElementById('pageTransition');
  const pageTransitionInner = pageTransition ? pageTransition.querySelector('.page-transition__content') : null;
  const pageTransitionRule  = pageTransition ? pageTransition.querySelector('.page-transition__rule') : null;
  const pageTransitionSweep = pageTransition ? pageTransition.querySelector('.page-transition__sweep') : null;
  const pageTransitionLabel = document.getElementById('pageTransitionLabel');
  const mainContent         = document.getElementById('main-content');

  const ROUTE_LABELS = {
    '#hero':          'Atelier Home',
    '#about':         '01 — About the Atelier',
    '#vision':        '02 — Vision & Mission',
    '#values':        '04 — Why YEA',
    '#craftsmanship': '05 — Craftsmanship',
    '#collections':   '06 — Collections',
    '#custom':        '07 — Custom Orders',
    '#guidance':      'Care & Wholesale',
    '#contact':       '08 — Contact',
  };

  let activeTransitionTl = null;

  function computeExactTop(targetId, targetElement, offset) {
    if (targetId === '#hero') return 0;
    const rect = targetElement.getBoundingClientRect();
    return Math.max(0, Math.round(rect.top + (window.scrollY || document.documentElement.scrollTop) + offset));
  }

  function settleToSection(targetId, targetElement) {
    const offset = targetId === '#hero' ? 0 : -70;

    if (window.lenis) {
      window.lenis.resize();
    }

    const firstTop = computeExactTop(targetId, targetElement, offset);
    window.scrollTo(0, firstTop);
    if (window.lenis) {
      window.lenis.scrollTo(firstTop, { immediate: true, force: true });
    }
    if (typeof ScrollTrigger !== 'undefined') {
      ScrollTrigger.update();
    }

    // Second pass: if crossing pinned Craftsmanship shifted layout, re-settle cleanly
    const settledTop = computeExactTop(targetId, targetElement, offset);
    if (Math.abs(settledTop - (window.scrollY || document.documentElement.scrollTop)) > 4) {
      if (window.lenis) window.lenis.resize();
      window.scrollTo(0, settledTop);
      if (window.lenis) {
        window.lenis.scrollTo(settledTop, { immediate: true, force: true });
      }
      if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.update();
      }
    }

    updateNavbar(settledTop);

    // Ensure destination reveal elements are crisp and visible immediately on reveal
    if (typeof gsap !== 'undefined') {
      const reveals = targetElement.querySelectorAll(
        '.about__reveal, .values__reveal, .craft__reveal, .collections__reveal, .custom-orders__reveal, .guidance__reveal, .contact-section__reveal'
      );
      if (reveals.length > 0) {
        gsap.set(reveals, { opacity: 1, y: 0, overwrite: 'auto' });
      }
    }

    // Sync active gold indicator on navbar & mobile menu links
    document.querySelectorAll('.navbar__link, .mobile-menu__link').forEach(link => {
      if (link.getAttribute('href') === targetId) {
        link.classList.add('is-active');
      } else {
        link.classList.remove('is-active');
      }
    });
  }

  /**
   * Execute the 3-Phase Cinematic Transition to any section route.
   */
  function navigateToSection(targetId, { pushHistory = true } = {}) {
    const normalizedId = (!targetId || targetId === '#') ? '#hero' : targetId;
    const targetElement = document.querySelector(normalizedId);
    if (!targetElement) return;

    // Close open overlays/menus cleanly before transitioning
    if (typeof isMenuOpen !== 'undefined' && isMenuOpen) {
      toggleMenu(true);
    }
    if (typeof window.closeCollectionModal === 'function') {
      const modalEl = document.getElementById('collectionModal');
      if (modalEl && modalEl.classList.contains('is-open')) {
        window.closeCollectionModal();
      }
    }

    if (pushHistory) {
      const nextUrl = normalizedId === '#hero' ? window.location.pathname : normalizedId;
      if (window.location.hash !== (normalizedId === '#hero' ? '' : normalizedId)) {
        history.pushState({ section: normalizedId }, '', nextUrl);
      }
    }

    // Reduced motion or GSAP unavailable: instant, clean reposition
    if (prefersReducedMotion || !pageTransition || !mainContent || typeof gsap === 'undefined') {
      settleToSection(normalizedId, targetElement);
      return;
    }

    // Interrupt any in-flight transition cleanly without leaving blur/scale stuck
    const wasAlreadyVeiled = Boolean(activeTransitionTl && pageTransition.classList.contains('is-active'));
    if (activeTransitionTl) {
      activeTransitionTl.kill();
      activeTransitionTl = null;
    }

    if (pageTransitionLabel) {
      pageTransitionLabel.textContent = ROUTE_LABELS[normalizedId] || 'Leather Manufacturing';
    }

    if (window.lenis) window.lenis.stop();
    pageTransition.classList.add('is-active');

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(mainContent, { clearProps: 'transform,filter,opacity' });
        gsap.set(pageTransition, { opacity: 0 });
        if (pageTransitionRule) gsap.set(pageTransitionRule, { scaleX: 0 });
        if (pageTransitionSweep) gsap.set(pageTransitionSweep, { x: '-120%' });
        pageTransition.classList.remove('is-active');
        if (window.lenis) {
          window.lenis.resize();
          window.lenis.start();
        }
        if (typeof ScrollTrigger !== 'undefined') {
          ScrollTrigger.update();
        }
        activeTransitionTl = null;
      }
    });

    activeTransitionTl = tl;

    // -------------------------------------------------------------------------
    // PHASE A — EXIT (~400ms): Subtle scale-down, soft blur & fade to espresso
    // -------------------------------------------------------------------------
    if (!wasAlreadyVeiled) {
      tl.to(mainContent, {
        scale: 0.97,
        filter: 'blur(5px)',
        opacity: 0.15,
        duration: 0.4,
        ease: 'power2.inOut',
      }, 0)
      .fromTo(pageTransition,
        { opacity: 0 },
        { opacity: 1, duration: 0.4, ease: 'power2.inOut' },
        0
      );
    }

    // -------------------------------------------------------------------------
    // PHASE B — BRAND TRANSITION (~580ms): Wordmark + metallic sweep + settle
    // -------------------------------------------------------------------------
    tl.fromTo(pageTransitionInner,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out' },
      wasAlreadyVeiled ? 0 : '-=0.14'
    );

    if (pageTransitionRule) {
      tl.fromTo(pageTransitionRule,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.44, ease: 'power3.inOut' },
        '-=0.22'
      );
    }

    if (pageTransitionSweep) {
      tl.fromTo(pageTransitionSweep,
        { x: '-120%' },
        { x: '120%', duration: 0.56, ease: 'power2.inOut' },
        '-=0.34'
      );
    }

    // Silently reposition to the exact destination behind the opaque veil
    tl.add(() => {
      settleToSection(normalizedId, targetElement);
    });

    // -------------------------------------------------------------------------
    // PHASE C — DESTINATION REVEAL (~580ms): Dissolve veil, rise & sharpen
    // -------------------------------------------------------------------------
    tl.to(pageTransitionInner, {
      opacity: 0,
      y: -8,
      duration: 0.24,
      ease: 'power2.in',
    }, '+=0.06')
    .fromTo(mainContent,
      { scale: 0.985, y: 20, opacity: 0, filter: 'blur(4px)' },
      { scale: 1, y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.58, ease: 'power3.out' },
      '-=0.06'
    )
    .to(pageTransition, {
      opacity: 0,
      duration: 0.52,
      ease: 'power2.inOut',
    }, '<');
  }

  // Handle arrival from another HTML page (e.g., 404.html -> index.html) with Phase C
  if (arrivingFromPageTransition) {
    sessionStorage.removeItem('yea_transition_active');
    if (pageTransition && mainContent && !prefersReducedMotion && typeof gsap !== 'undefined') {
      pageTransition.classList.add('is-active');
      gsap.set(pageTransition, { opacity: 1 });
      gsap.set(pageTransitionInner, { opacity: 1, y: 0 });
      if (pageTransitionRule) gsap.set(pageTransitionRule, { scaleX: 1 });

      const initialHash = window.location.hash;
      if (initialHash) {
        const initialTarget = document.querySelector(initialHash);
        if (initialTarget) settleToSection(initialHash, initialTarget);
      }

      gsap.timeline({
        delay: 0.12,
        onComplete: () => {
          gsap.set(mainContent, { clearProps: 'transform,filter,opacity' });
          gsap.set(pageTransition, { opacity: 0 });
          if (pageTransitionRule) gsap.set(pageTransitionRule, { scaleX: 0 });
          pageTransition.classList.remove('is-active');
          unlockScroll();
        }
      })
        .to(pageTransitionInner, { opacity: 0, y: -8, duration: 0.26, ease: 'power2.in' })
        .fromTo(mainContent,
          { scale: 0.985, y: 20, opacity: 0, filter: 'blur(4px)' },
          { scale: 1, y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.6, ease: 'power3.out' },
          '-=0.05'
        )
        .to(pageTransition, { opacity: 0, duration: 0.52, ease: 'power2.inOut' }, '<');
    }
  } else if (window.location.hash) {
    // Direct URL access with hash (e.g. /#contact): settle cleanly without reload/flash
    const directTarget = document.querySelector(window.location.hash);
    if (directTarget) {
      requestAnimationFrame(() => settleToSection(window.location.hash, directTarget));
    }
  }

  // Delegated click interception for ALL internal navigation links & shortcuts
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href || href === '#' || href === '#main-content') return;
    if (href.startsWith('mailto:') || href.startsWith('tel:') ||
        href.startsWith('http') || href.startsWith('wa.me') ||
        link.target === '_blank') {
      return;
    }

    // Internal hash route (#about, #contact, #hero, etc.)
    if (href.startsWith('#')) {
      if (document.querySelector(href)) {
        e.preventDefault();
        navigateToSection(href, { pushHistory: true });
      }
      return;
    }

    // Internal link pointing back to index.html or index.html#section while already on index
    if (href === 'index.html' || href.startsWith('index.html#')) {
      e.preventDefault();
      const hashPart = href.includes('#') ? '#' + href.split('#')[1] : '#hero';
      navigateToSection(hashPart, { pushHistory: true });
      return;
    }

    // Separate internal HTML page (e.g. 404.html): run Phase A + Phase B then navigate
    if (!prefersReducedMotion && pageTransition && mainContent && typeof gsap !== 'undefined') {
      e.preventDefault();
      if (window.lenis) window.lenis.stop();
      pageTransition.classList.add('is-active');
      if (pageTransitionLabel) pageTransitionLabel.textContent = 'Leather Manufacturing';
      sessionStorage.setItem('yea_transition_active', '1');

      const outTl = gsap.timeline({
        onComplete: () => { window.location.href = href; }
      });
      outTl
        .to(mainContent, { scale: 0.97, filter: 'blur(5px)', opacity: 0.15, duration: 0.38, ease: 'power2.inOut' }, 0)
        .fromTo(pageTransition, { opacity: 0 }, { opacity: 1, duration: 0.38, ease: 'power2.inOut' }, 0)
        .fromTo(pageTransitionInner, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.32, ease: 'power3.out' }, '-=0.12');
      if (pageTransitionRule) {
        outTl.fromTo(pageTransitionRule, { scaleX: 0 }, { scaleX: 1, duration: 0.36, ease: 'power3.inOut' }, '-=0.2');
      }
    }
  });

  // Browser Back & Forward navigation support
  window.addEventListener('popstate', (e) => {
    const targetSection = (e.state && e.state.section) || window.location.hash || '#hero';
    if (document.querySelector(targetSection)) {
      navigateToSection(targetSection, { pushHistory: false });
    }
  });

  // ---------------------------------------------------------------------------
  // 6. SCROLLTRIGGER ANIMATIONS & REVEALS
  // ---------------------------------------------------------------------------
  if (!prefersReducedMotion && typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    // Hero Parallax
    const heroMediaSlot = document.getElementById('heroMediaSlot');
    if (heroMediaSlot) {
      gsap.to(heroMediaSlot, {
        y: 60,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 1.2,
        }
      });
    }

    // About Section Parallax Imagery
    const aboutImgTall = document.getElementById('aboutImgTall');
    const aboutImgOffset = document.getElementById('aboutImgOffset');

    if (aboutImgTall && aboutImgOffset) {
      gsap.fromTo(aboutImgTall, 
        { y: -20 }, 
        { 
          y: 30, 
          ease: 'none', 
          scrollTrigger: { 
            trigger: '#about', 
            start: 'top bottom', 
            end: 'bottom top', 
            scrub: 1.2 
          } 
        }
      );

      gsap.fromTo(aboutImgOffset, 
        { y: 30 }, 
        { 
          y: -35, 
          ease: 'none', 
          scrollTrigger: { 
            trigger: '#about', 
            start: 'top bottom', 
            end: 'bottom top', 
            scrub: 1.5 
          } 
        }
      );
    }

    // About Copy Reveal
    const aboutReveals = document.querySelectorAll('.about__reveal');
    if (aboutReveals.length > 0) {
      gsap.fromTo(aboutReveals,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.0,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#aboutContent',
            start: 'top 82%',
          }
        }
      );
    }

    // Vision & Mission Drifts & Columns
    const vmWatermarkVision = document.getElementById('vmWatermarkVision');
    const vmWatermarkMission = document.getElementById('vmWatermarkMission');

    if (vmWatermarkVision) {
      gsap.to(vmWatermarkVision, {
        x: -50,
        ease: 'none',
        scrollTrigger: {
          trigger: '#vision',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.4,
        }
      });
    }

    if (vmWatermarkMission) {
      gsap.to(vmWatermarkMission, {
        x: 50,
        ease: 'none',
        scrollTrigger: {
          trigger: '#vision',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.4,
        }
      });
    }

    const vmCols = [document.getElementById('vmColVision'), document.getElementById('vmColMission')].filter(Boolean);
    if (vmCols.length > 0) {
      gsap.fromTo(vmCols,
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.0,
          stagger: 0.2,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#vision',
            start: 'top 78%',
          }
        }
      );
    }

    // Value Proposition Reveals & Pillars
    const valuesReveals = document.querySelectorAll('.values__reveal');
    if (valuesReveals.length > 0) {
      gsap.fromTo(valuesReveals,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.0,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.values__header',
            start: 'top 82%',
          }
        }
      );
    }

    const pillarCards = document.querySelectorAll('.pillar-card');
    if (pillarCards.length > 0) {
      gsap.fromTo(pillarCards,
        { y: 35, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.0,
          stagger: 0.14,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#valuesGrid',
            start: 'top 82%',
          }
        }
      );
    }

    // -------------------------------------------------------------------------
    // 6E. STEP 4: CRAFTSMANSHIP (INTRO, PINNED TIMELINE, MATERIALS, PARALLAX)
    // -------------------------------------------------------------------------
    // Intro Block Reveals
    const craftReveals = document.querySelectorAll('.craft__reveal');
    if (craftReveals.length > 0) {
      gsap.fromTo(craftReveals,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.0,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.craft-intro',
            start: 'top 82%',
          }
        }
      );
    }

    const craftWatermark = document.querySelector('.craft-intro__watermark');
    if (craftWatermark) {
      gsap.to(craftWatermark, {
        y: 40,
        ease: 'none',
        scrollTrigger: {
          trigger: '.craft-intro',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.4,
        }
      });
    }

    // Process Timeline (Desktop Pinned Horizontal Scroll / Mobile Stacked)
    const timelinePin = document.getElementById('craftTimelinePin');
    const timelineTrack = document.getElementById('craftTimelineTrack');
    const progressBar = document.getElementById('craftProgressBar');
    const stepCards = document.querySelectorAll('.craft-step');

    if (timelinePin && timelineTrack) {
      const craftMm = gsap.matchMedia();

      // Desktop: Horizontal Pinned Scroll
      craftMm.add("(min-width: 992px)", () => {
        // Scroll distance = how far the track needs to slide (same calc as the tween x value)
        function getScrollDistance() {
          // Use a gap padding of 80px so the last card comes fully into view
          return Math.max(0, timelineTrack.scrollWidth - window.innerWidth + 80);
        }

        gsap.to(timelineTrack, {
          x: () => -getScrollDistance(),
          ease: "none",
          scrollTrigger: {
            trigger: timelinePin,
            start: "top top",
            end: () => `+=${getScrollDistance() + 120}`,
            pin: true,
            anticipatePin: 1,
            scrub: 0.35,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (progressBar) {
                progressBar.style.transform = `scaleX(${self.progress})`;
              }

              const stepIndex = Math.min(
                stepCards.length - 1,
                Math.floor(self.progress * stepCards.length)
              );

              stepCards.forEach((card, idx) => {
                if (idx === stepIndex) {
                  card.classList.add('is-active-step');
                } else {
                  card.classList.remove('is-active-step');
                }
              });
            }
          }
        });
      });

      // Mobile & Tablet: Native Vertical Stacking with Fade-Up
      craftMm.add("(max-width: 991px)", () => {
        gsap.fromTo(stepCards,
          { y: 25, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.12,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: timelineTrack,
              start: 'top 82%',
            }
          }
        );
      });
    }

    // Material Strip Reveals
    const materialCols = document.querySelectorAll('.material-col');
    if (materialCols.length > 0) {
      gsap.fromTo(materialCols,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.0,
          stagger: 0.14,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.material-strip',
            start: 'top 82%',
          }
        }
      );
    }

    // Full-Width Cinematic Image Band Parallax
    const craftImageBandMedia = document.getElementById('craftImageBandMedia');
    if (craftImageBandMedia) {
      gsap.fromTo(craftImageBandMedia,
        { y: -35 },
        {
          y: 35,
          ease: 'none',
          scrollTrigger: {
            trigger: '#craftImageBand',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1.2,
          }
        }
      );
    }

    // Collections Header Reveal & Bento Panels Clip-Path Wipe
    const collectionsReveals = document.querySelectorAll('.collections__reveal');
    if (collectionsReveals.length > 0) {
      gsap.fromTo(collectionsReveals,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.0,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#collections',
            start: 'top 82%',
          }
        }
      );
    }

    const collectionPanels = document.querySelectorAll('.collection-panel');
    if (collectionPanels.length > 0) {
      gsap.fromTo(collectionPanels,
        {
          clipPath: 'inset(100% 0% 0% 0%)',
          opacity: 0,
          y: 30
        },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          y: 0,
          duration: 1.15,
          stagger: 0.14,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#collectionsBento',
            start: 'top 82%',
          }
        }
      );
    }

    // Custom Orders Reveals (Step 5)
    const customReveals = document.querySelectorAll('.custom-orders__reveal');
    if (customReveals.length > 0) {
      gsap.fromTo(customReveals,
        {
          opacity: 0,
          y: 28
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.95,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#custom',
            start: 'top 80%',
          }
        }
      );
    }

    // Active Navbar Anchor Link Indicator on Scroll
    const watchedSections = document.querySelectorAll('section[id], footer[id]');
    const navLinks = document.querySelectorAll('.navbar__link');
    const mobileMenuLinks = document.querySelectorAll('.mobile-menu__link');

    watchedSections.forEach(section => {
      ScrollTrigger.create({
        trigger: section,
        start: 'top center',
        end: 'bottom center',
        onToggle: (self) => {
          if (self.isActive) {
            const id = section.getAttribute('id');
            
            navLinks.forEach(link => {
              const href = link.getAttribute('href');
              if (href === `#${id}`) {
                link.classList.add('is-active');
              } else {
                link.classList.remove('is-active');
              }
            });

            mobileMenuLinks.forEach(link => {
              const href = link.getAttribute('href');
              if (href === `#${id}`) {
                link.classList.add('is-active');
              } else {
                link.classList.remove('is-active');
              }
            });
          }
        }
      });
    });

    // Keep Lenis dimensions synced whenever ScrollTrigger recalculates pin spacers
    ScrollTrigger.addEventListener('refresh', () => {
      if (window.lenis) window.lenis.resize();
    });

    // Refresh ScrollTrigger after window load and after any late-loading responsive image
    window.addEventListener('load', () => {
      ScrollTrigger.refresh();
    });

    // Also refresh ScrollTrigger when below-the-fold lazy images finish decoding
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => {
      if (img.complete) return;
      img.addEventListener('load', () => {
        ScrollTrigger.refresh();
      }, { once: true });
    });
  }

  // ---------------------------------------------------------------------------
  // 7. CUSTOM DESKTOP CURSOR (THROTTLED VIA GSAP.QUICKTO, GPU TRANSLATE ONLY)
  // ---------------------------------------------------------------------------
  const customCursor = document.getElementById('customCursor');
  const collectionPanels = document.querySelectorAll('.collection-panel');

  if (customCursor && window.matchMedia('(hover: hover) and (pointer: fine)').matches && typeof gsap !== 'undefined') {
    gsap.set(customCursor, { xPercent: -50, yPercent: -50 });
    const setCursorX = gsap.quickTo(customCursor, "x", { duration: 0.16, ease: "power3.out" });
    const setCursorY = gsap.quickTo(customCursor, "y", { duration: 0.16, ease: "power3.out" });

    window.addEventListener('pointermove', (e) => {
      setCursorX(e.clientX);
      setCursorY(e.clientY);
    }, { passive: true });

    collectionPanels.forEach(panel => {
      panel.addEventListener('pointerenter', () => {
        customCursor.classList.add('is-active');
      });
      panel.addEventListener('pointerleave', () => {
        customCursor.classList.remove('is-active');
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 8. MINIMALIST FILTER TAB BAR
  // ---------------------------------------------------------------------------
  const filterTabs = document.querySelectorAll('.filter-tab');
  const collectionsBento = document.getElementById('collectionsBento');

  filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      filterTabs.forEach(t => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');

      const filterVal = tab.getAttribute('data-filter');
      if (collectionsBento) {
        collectionsBento.classList.toggle('is-filtered', filterVal !== 'all');
      }

      collectionPanels.forEach(panel => {
        const cat = panel.getAttribute('data-category') || '';
        const shouldShow = (filterVal === 'all') || cat.split(' ').includes(filterVal);

        if (shouldShow) {
          panel.classList.remove('is-hidden');
          if (!prefersReducedMotion && typeof gsap !== 'undefined') {
            gsap.fromTo(panel, 
              { opacity: 0, scale: 0.98 }, 
              { opacity: 1, scale: 1, duration: 0.45, ease: 'power2.out' }
            );
          }
        } else {
          panel.classList.add('is-hidden');
        }
      });

      if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.refresh();
      }
    });
  });

  // ---------------------------------------------------------------------------
  // 9. COLLECTION DETAIL MODAL (SCROLL LOCK AUDIT & SAFE CLEANUP)
  // ---------------------------------------------------------------------------
  const collectionModal = document.getElementById('collectionModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalNum = document.getElementById('modalNum');
  const modalTitle = document.getElementById('modalTitle');
  const modalDesc = document.getElementById('modalDesc');
  const modalProductsGrid = document.getElementById('modalProductsGrid');
  const modalCustomLink = document.getElementById('modalCustomLink');

  let lastFocusedElement = null;

  function openCollectionModal(collectionKey) {
    if (!window.COLLECTIONS_DATA || !window.COLLECTIONS_DATA[collectionKey]) return;

    const data = window.COLLECTIONS_DATA[collectionKey];
    lastFocusedElement = document.activeElement;

    // Populate Modal Content
    if (modalNum) modalNum.textContent = `COLLECTION • ${data.num}`;
    if (modalTitle) modalTitle.textContent = data.title;
    if (modalDesc) modalDesc.textContent = `${data.desc} ${data.accent ? '— ' + data.accent + '.' : ''}`;

    const modalWABtn = document.getElementById('modalWABtn');
    if (modalWABtn) {
      modalWABtn.href = waUrl(`Hello YEA LEATHER, I would like to enquire about your ${data.title} collection.`);
    }
    const modalSummaryInfo = document.getElementById('modalSummaryInfo');
    if (modalSummaryInfo) {
      const count = Array.isArray(data.products) ? data.products.length : 0;
      modalSummaryInfo.textContent = `Collection ${data.num} • ${count} Handcrafted ${count === 1 ? 'Piece' : 'Pieces'}`;
    }

    // Render Product Cards with direct Enquire + Customize actions
    if (modalProductsGrid) {
      modalProductsGrid.innerHTML = data.products.map((prod, idx) => {
        const pieceMsg = `Hello YEA LEATHER, I am interested in "${prod.name}" (${prod.material}). Could you share availability and details?`;
        const safeName = prod.name.replace(/"/g, '&quot;');
        const safeMat  = prod.material.replace(/"/g, '&quot;');
        const jpgSrc   = prod.image ? prod.image.replace(/\.webp$/i, '.jpg') : '';
        return `
        <article class="modal-product-card">
          <div class="modal-product-card__thumb">
            ${prod.image ? `
              <picture>
                <source type="image/webp" srcset="${prod.image}">
                <img src="${jpgSrc}" alt="${safeName} — ${safeMat}, handcrafted by Yea Leather Manufacturing" width="600" height="450" class="modal-product-card__img" loading="lazy" decoding="async">
              </picture>
            ` : `
              <span>[ ${data.title} &bull; ${String(idx + 1).padStart(2, '0')} ]</span>
            `}
          </div>
          <h3 class="modal-product-card__name">${prod.name}</h3>
          <span class="modal-product-card__mat">${prod.material}</span>
          <p class="modal-product-card__desc">${prod.detail}</p>
          <div class="modal-product-card__actions">
            <a href="${waUrl(pieceMsg)}" target="_blank" rel="noopener noreferrer" class="modal-product-card__action modal-product-card__action--gold">
              <span>Enquire</span>
              <span aria-hidden="true">&rarr;</span>
            </a>
            <button type="button" class="modal-product-card__action" data-customize-piece="${safeName}" data-customize-material="${safeMat}" data-customize-collection="${collectionKey}">
              <span>Customize</span>
              <span aria-hidden="true">&#x2726;</span>
            </button>
          </div>
        </article>
      `;
      }).join('');
    }

    // Open Modal & Lock Page Scroll
    collectionModal.classList.add('is-open');
    collectionModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (window.lenis) window.lenis.stop();

    const floatingWA = document.getElementById('floatingWA');
    if (floatingWA) floatingWA.classList.add('is-hidden');

    // Trap Focus
    if (modalCloseBtn) modalCloseBtn.focus();
  }

  function closeCollectionModal() {
    collectionModal.classList.remove('is-open');
    collectionModal.setAttribute('aria-hidden', 'true');
    
    // Always unlock body scroll and resume Lenis cleanly
    unlockScroll();

    const floatingWA = document.getElementById('floatingWA');
    if (floatingWA) floatingWA.classList.remove('is-hidden');

    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
  }

  // Panel Click & Keyboard Listeners
  collectionPanels.forEach(panel => {
    panel.addEventListener('click', (e) => {
      if (e.target.closest('a.btn--gold-fill')) return;
      const key = panel.getAttribute('data-collection');
      openCollectionModal(key);
    });

    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const key = panel.getAttribute('data-collection');
        openCollectionModal(key);
      }
    });
  });

  // Expose to window for external/modal triggers and test harnesses
  window.openCollectionModal = openCollectionModal;
  window.closeCollectionModal = closeCollectionModal;
  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeCollectionModal);
  }

  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', closeCollectionModal);
  }

  if (modalCustomLink) {
    modalCustomLink.addEventListener('click', () => {
      closeCollectionModal();
    });
  }

  // Handle "Customize" button inside Collection Modal product cards
  if (modalProductsGrid) {
    modalProductsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-customize-piece]');
      if (!btn) return;
      const pieceName = btn.getAttribute('data-customize-piece') || '';
      const pieceMat  = btn.getAttribute('data-customize-material') || '';
      const colKey    = btn.getAttribute('data-customize-collection') || 'custom';

      const collectionToProductType = {
        handbags: 'Handbag',
        mens:     "Men's Bag",
        shoes:    'Shoes',
        belts:    'Belt',
        custom:   'Other'
      };
      const targetType = collectionToProductType[colKey] || 'Other';
      const matchingRadio = document.querySelector(`input[name="productType"][value="${targetType.replace(/'/g, "\\'")}"]`);
      if (matchingRadio) matchingRadio.checked = true;

      const ideaEl = document.getElementById('custIdea');
      if (ideaEl && pieceName) {
        ideaEl.value = `Inspired by ${pieceName}${pieceMat ? ' (' + pieceMat + ')' : ''} — `;
      }

      if (typeof updateBespokeSummary === 'function') {
        updateBespokeSummary();
      }

      closeCollectionModal();
      navigateToSection('#custom', { pushHistory: true });
      setTimeout(() => {
        const nameInput = document.getElementById('custFullName');
        if (nameInput) nameInput.focus({ preventScroll: true });
      }, 650);
    });
  }

  // Escape Key & Modal Focus Trap
  document.addEventListener('keydown', (e) => {
    if (!collectionModal.classList.contains('is-open')) return;

    if (e.key === 'Escape') {
      closeCollectionModal();
      return;
    }

    if (e.key === 'Tab') {
      const focusableEls = collectionModal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusableEls.length === 0) return;

      const firstEl = focusableEls[0];
      const lastEl = focusableEls[focusableEls.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstEl) {
          lastEl.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastEl) {
          firstEl.focus();
          e.preventDefault();
        }
      }
    }
  });

  // ---------------------------------------------------------------------------
  // 10. CUSTOM ORDERS FORM — Validation, WhatsApp/Email build, Image Clipboard/Share & Success state
  // ---------------------------------------------------------------------------
  const customOrderForm   = document.getElementById('customOrderForm');
  const customCard        = document.getElementById('customCard');
  const customSuccess     = document.getElementById('customSuccess');
  const btnWA             = document.getElementById('btnSubmitWhatsApp');
  const btnEmail          = document.getElementById('btnSubmitEmail');
  const btnReset          = document.getElementById('btnResetCustomForm');
  const fileInput         = document.getElementById('custFile');
  const filePickerLabel   = document.getElementById('filePickerLabel');
  const filePreview       = document.getElementById('filePreview');
  const filePreviewImg    = document.getElementById('filePreviewImg');
  const filePreviewName   = document.getElementById('filePreviewName');
  const filePreviewMeta   = document.getElementById('filePreviewMeta');
  const filePreviewRemove = document.getElementById('filePreviewRemove');

  let currentPreviewUrl = null;
  let currentUploadPromise = null;
  let currentUploadedUrl = null;

  // Cloud uploader for reference photos so WhatsApp recipients can immediately view and download the photo
  async function uploadFileToCloud(file) {
    if (!file) return null;
    try {
      const formData = new FormData();
      formData.append('file', file, file.name);
      const res = await fetch('https://tmpfiles.org/api/v1/upload', {
        method: 'POST',
        body: formData
      });
      if (!res.ok) throw new Error('Upload HTTP status ' + res.status);
      const data = await res.json();
      if (data && data.data && data.data.url) {
        // Return direct download/view URL
        return data.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
      }
    } catch (err) {
      console.warn('Cloud reference photo upload notice:', err);
    }
    return null;
  }

  // Helper to copy an image file to the system clipboard as image/png
  function copyImageToClipboard(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        return reject(new Error('File is not an image'));
      }
      if (!navigator.clipboard || !window.ClipboardItem) {
        return reject(new Error('Clipboard API not supported'));
      }
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error('Canvas blob failed'));
          navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob })
          ]).then(resolve).catch(reject);
        }, 'image/png');
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Image failed to load'));
      };
      img.src = url;
    });
  }

  // --- File picker & preview handling ---
  function updateFileDisplay(file) {
    if (currentPreviewUrl) {
      URL.revokeObjectURL(currentPreviewUrl);
      currentPreviewUrl = null;
    }
    currentUploadedUrl = null;
    currentUploadPromise = null;

    if (file) {
      if (filePickerLabel) filePickerLabel.textContent = file.name;
      if (filePreview && filePreviewName) {
        filePreviewName.textContent = file.name;
        const sizeKB = (file.size / 1024).toFixed(0);
        if (filePreviewMeta) filePreviewMeta.textContent = `${sizeKB} KB • Preparing photo link...`;

        if (filePreviewImg) {
          if (file.type.startsWith('image/')) {
            currentPreviewUrl = URL.createObjectURL(file);
            filePreviewImg.src = currentPreviewUrl;
            filePreviewImg.style.display = 'block';
          } else {
            filePreviewImg.style.display = 'none';
          }
        }
        filePreview.style.display = 'flex';

        // Pre-upload in the background so the link is ready before clicking submit
        currentUploadPromise = uploadFileToCloud(file).then(url => {
          currentUploadedUrl = url;
          if (filePreviewMeta) {
            filePreviewMeta.textContent = url ? `${sizeKB} KB • Photo link ready for WhatsApp` : `${sizeKB} KB • Ready for WhatsApp`;
          }
          return url;
        });
      }
    } else {
      if (filePickerLabel) filePickerLabel.textContent = 'Choose a photo or sketch (optional)';
      if (filePreview) filePreview.style.display = 'none';
      if (fileInput) fileInput.value = '';
    }
  }

  if (fileInput && filePickerLabel) {
    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
      updateFileDisplay(file);
    });
  }

  if (filePreviewRemove) {
    filePreviewRemove.addEventListener('click', (e) => {
      e.preventDefault();
      updateFileDisplay(null);
    });
  }

  // --- Validation helpers ---
  function showError(inputId, errorId, msg) {
    const input = document.getElementById(inputId);
    const errEl = document.getElementById(errorId);
    if (input)  input.classList.add('is-invalid');
    if (errEl)  { errEl.textContent = msg; errEl.classList.add('is-visible'); }
    return false;
  }

  function clearError(inputId, errorId) {
    const input = document.getElementById(inputId);
    const errEl = document.getElementById(errorId);
    if (input)  input.classList.remove('is-invalid');
    if (errEl)  { errEl.textContent = ''; errEl.classList.remove('is-visible'); }
  }

  function clearAllErrors() {
    clearError('custFullName', 'errFullName');
    clearError('custPhone',    'errPhone');
    clearError('custEmail',    'errEmail');
    const errProduct = document.getElementById('errProductType');
    if (errProduct) { errProduct.textContent = ''; errProduct.classList.remove('is-visible'); }
  }

  function validateForm() {
    clearAllErrors();
    let valid = true;

    const name  = document.getElementById('custFullName');
    const phone = document.getElementById('custPhone');
    const email = document.getElementById('custEmail');

    if (!name || name.value.trim().length < 2) {
      showError('custFullName', 'errFullName', 'Please enter your full name (at least 2 characters).');
      valid = false;
    }

    if (!phone || phone.value.trim().length < 7) {
      showError('custPhone', 'errPhone', 'Please enter a valid phone number including country code.');
      valid = false;
    }

    if (email && email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      showError('custEmail', 'errEmail', 'Please enter a valid email address, or leave it blank.');
      valid = false;
    }

    return valid;
  }

  // --- Live Bespoke Summary Bar & Tactile Swatch Preview ---
  const bespokeSummaryText  = document.getElementById('bespokeSummaryText');
  const bespokeLeatherChip  = document.getElementById('bespokeLeatherChip');
  const bespokeHardwareChip = document.getElementById('bespokeHardwareChip');
  function updateBespokeSummary() {
    const product  = document.querySelector('input[name="productType"]:checked')?.value || 'Handbag';
    const color    = document.querySelector('input[name="leatherColor"]:checked')?.value || 'Black';
    const hardware = document.querySelector('input[name="hardwareFinish"]:checked')?.value || 'Antique Brass';
    const qtyEl    = document.getElementById('custQuantity');
    const qtyVal   = qtyEl ? qtyEl.value : '1';
    const qtyText  = qtyVal === '1' ? '1 piece' : (qtyVal === 'Not sure' ? 'Quantity TBD' : `${qtyVal} pieces`);
    if (bespokeSummaryText) {
      const hardwareLabel = hardware === 'Undecided' ? 'Atelier Choice Hardware' : hardware;
      bespokeSummaryText.textContent = `${product} • ${color} Leather • ${hardwareLabel} • ${qtyText}`;
    }
    if (bespokeLeatherChip) {
      bespokeLeatherChip.setAttribute('data-color', color);
    }
    if (bespokeHardwareChip) {
      bespokeHardwareChip.setAttribute('data-hardware', hardware);
    }
  }

  if (customOrderForm) {
    customOrderForm.querySelectorAll('input[name="productType"], input[name="leatherColor"], input[name="hardwareFinish"], #custQuantity').forEach(el => {
      el.addEventListener('change', updateBespokeSummary);
    });
    updateBespokeSummary();
  }

  // --- Build order message string ---
  function buildMessage(file, photoUrl) {
    const name     = document.getElementById('custFullName')?.value.trim() || '';
    const phone    = document.getElementById('custPhone')?.value.trim() || '';
    const email    = document.getElementById('custEmail')?.value.trim() || '';
    const product  = document.querySelector('input[name="productType"]:checked')?.value || 'Not specified';
    const color    = document.querySelector('input[name="leatherColor"]:checked')?.value || 'Not specified';
    const hardware = document.querySelector('input[name="hardwareFinish"]:checked')?.value || 'Not specified';
    const qty      = document.getElementById('custQuantity')?.value || 'Not specified';
    const idea     = document.getElementById('custIdea')?.value.trim() || '';

    let msg = `Hello YEA LEATHER MANUFACTURING,\n\nI would like to request a custom leather piece.\n`;
    msg += `\n— Name: ${name}`;
    msg += `\n— Phone: ${phone}`;
    if (email) msg += `\n— Email: ${email}`;
    msg += `\n— Product Type: ${product}`;
    msg += `\n— Preferred Color: ${color}`;
    msg += `\n— Hardware Finish: ${hardware}`;
    msg += `\n— Quantity: ${qty}`;
    if (idea) msg += `\n— Details: ${idea}`;
    if (photoUrl) {
      msg += `\n— Reference Photo: ${photoUrl}\n  (Open link to view full-resolution photo)`;
    } else if (file) {
      msg += `\n— Reference Photo: Attached in chat (${file.name})`;
    }
    msg += `\n\nThank you,\n${name}`;

    return msg;
  }

  // --- Show success confirmation ---
  function showSuccess(channel, file, directUrl, photoUrl) {
    const name = document.getElementById('custFullName')?.value.trim() || 'Valued Client';
    const successName    = document.getElementById('successName');
    const successChannel = document.getElementById('successChannel');
    if (successName)    successName.textContent = name;
    if (successChannel) successChannel.textContent = channel;

    const directWrap = document.getElementById('successDirectWrap');
    const directBtn  = document.getElementById('successDirectBtn');
    if (directWrap && directBtn) {
      if (channel === 'WhatsApp' && directUrl) {
        directBtn.href = directUrl;
        directWrap.style.display = 'flex';
      } else {
        directWrap.style.display = 'none';
      }
    }

    const photoCard     = document.getElementById('successPhotoCard');
    const photoName     = document.getElementById('successPhotoName');
    const photoHint     = document.getElementById('successPhotoHint');
    const btnCopyAgain  = document.getElementById('btnCopyPhotoAgain');
    const photoViewLink = document.getElementById('successPhotoViewLink');

    if (photoCard && file) {
      if (photoName) photoName.textContent = file.name;
      if (photoViewLink) {
        if (photoUrl) {
          photoViewLink.href = photoUrl;
          photoViewLink.style.display = 'inline-flex';
        } else {
          photoViewLink.style.display = 'none';
        }
      }
      if (photoHint) {
        if (channel === 'WhatsApp') {
          if (photoUrl) {
            photoHint.innerHTML = `Your WhatsApp chat with the atelier (+251 91 396 7781) is open. We've included a direct link to your photo (<strong>${file.name}</strong>) in the message so the atelier can view your reference immediately!`;
          } else {
            photoHint.innerHTML = `Your WhatsApp chat with the atelier (+251 91 396 7781) is open. Your reference image has been copied to your clipboard &mdash; simply press <strong>Paste (Ctrl+V)</strong> or attach it in the chat to send it!`;
          }
        } else {
          photoHint.innerHTML = `Your email composer has opened. Please attach <strong>${file.name}</strong> to your email before sending.`;
        }
      }
      photoCard.style.display = 'block';

      if (btnCopyAgain) {
        btnCopyAgain.onclick = () => {
          copyImageToClipboard(file).then(() => {
            const origHTML = btnCopyAgain.innerHTML;
            btnCopyAgain.innerHTML = '<span>✓ Copied to Clipboard!</span>';
            setTimeout(() => { btnCopyAgain.innerHTML = origHTML; }, 2500);
          }).catch(() => {
            alert('Please attach ' + file.name + ' directly in the chat.');
          });
        };
      }
    } else if (photoCard) {
      photoCard.style.display = 'none';
    }

    if (customOrderForm) customOrderForm.style.display = 'none';
    if (customSuccess) {
      customSuccess.removeAttribute('style');
      customSuccess.setAttribute('aria-hidden', 'false');
      customSuccess.style.display = 'block';
      const heading = document.getElementById('successHeading');
      if (heading) heading.focus();
    }
  }

  // --- Reset form & success ---
  if (btnReset) {
    btnReset.addEventListener('click', () => {
      if (customOrderForm) {
        customOrderForm.reset();
        customOrderForm.style.display = '';
        clearAllErrors();
        updateFileDisplay(null);
        updateBespokeSummary();
      }
      const directWrap = document.getElementById('successDirectWrap');
      if (directWrap) directWrap.style.display = 'none';
      if (customSuccess) {
        customSuccess.style.display = 'none';
        customSuccess.setAttribute('aria-hidden', 'true');
      }
    });
  }

  // --- WhatsApp Submit ---
  if (btnWA) {
    btnWA.addEventListener('click', async () => {
      if (!validateForm()) {
        const firstError = customOrderForm?.querySelector('.is-invalid');
        if (firstError) firstError.focus();
        return;
      }

      const file = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;

      // Ensure upload finishes if user clicked immediately after picking file
      let photoUrl = currentUploadedUrl;
      if (file && !photoUrl && currentUploadPromise) {
        const origText = btnWA.innerHTML;
        btnWA.innerHTML = '<span>Uploading Photo Link...</span>';
        btnWA.disabled = true;
        try {
          photoUrl = await Promise.race([
            currentUploadPromise,
            new Promise(res => setTimeout(() => res(null), 3500))
          ]);
        } catch (_) {}
        btnWA.innerHTML = origText;
        btnWA.disabled = false;
      }

      const msg = buildMessage(file, photoUrl);
      const waNumber = WHATSAPP_NUMBER || '251913967781';
      const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;

      // Automatically copy image to clipboard so user can instantly Ctrl+V / Paste in WhatsApp
      if (file) {
        copyImageToClipboard(file).catch(() => {});
      }

      // Open WhatsApp chat directly with the atelier (+251 91 396 7781)
      const waWindow = window.open(url, '_blank', 'noopener,noreferrer');
      if (!waWindow || waWindow.closed || typeof waWindow.closed === 'undefined') {
        window.location.href = url;
      }

      showSuccess('WhatsApp', file, url, photoUrl);
    });
  }

  // --- Email Submit ---
  if (btnEmail) {
    btnEmail.addEventListener('click', () => {
      if (!validateForm()) {
        const firstError = customOrderForm?.querySelector('.is-invalid');
        if (firstError) firstError.focus();
        return;
      }
      const file    = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
      const name    = document.getElementById('custFullName')?.value.trim() || '';
      const product = document.querySelector('input[name="productType"]:checked')?.value || 'Custom Leather Piece';
      const msg     = buildMessage(file);
      const subject = encodeURIComponent(`Custom Order Inquiry — ${product} — ${name}`);
      const body    = encodeURIComponent(msg);
      window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
      setTimeout(() => showSuccess('Email', file), 400);
    });
  }

  // --- Clear error live as user types ---
  if (customOrderForm) {
    customOrderForm.querySelectorAll('.form-input').forEach(input => {
      input.addEventListener('input', () => {
        const errorEl = input.closest('.form-group')?.querySelector('.form-error');
        if (errorEl && errorEl.classList.contains('is-visible')) {
          input.classList.remove('is-invalid');
          errorEl.textContent = '';
          errorEl.classList.remove('is-visible');
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 11. FLOATING WHATSAPP BUTTON — Appear after hero, hide on modal/menu open
  // ---------------------------------------------------------------------------
  const floatingWA = document.getElementById('floatingWA');
  const heroSection = document.getElementById('hero');

  if (floatingWA && heroSection) {
    // Scroll visibility
    if (typeof ScrollTrigger !== 'undefined') {
      ScrollTrigger.create({
        trigger: heroSection,
        start: 'bottom top',
        onEnter:      () => floatingWA.classList.add('is-visible'),
        onLeaveBack:  () => floatingWA.classList.remove('is-visible'),
      });
    } else {
      // Fallback: IntersectionObserver if GSAP is unavailable
      const heroObs = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) {
            floatingWA.classList.add('is-visible');
          } else {
            floatingWA.classList.remove('is-visible');
          }
        },
        { threshold: 0 }
      );
      heroObs.observe(heroSection);
    }

    // Update floating WA link with WHATSAPP_NUMBER at runtime
    const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello YEA LEATHER MANUFACTURING, I would like to inquire about your leather goods.')}`;
    floatingWA.setAttribute('href', waUrl);
  }

  // ---------------------------------------------------------------------------
  // 12. CONTACT SECTION — Render contact rows + map card from CONTACT config
  // ---------------------------------------------------------------------------

  // Helper: build a wa.me inquiry URL
  function waUrl(msg) {
    return `https://wa.me/${CONTACT.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  // SVG icon templates
  const ICONS = {
    phone:    `<svg class="contact-row__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.48 11a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.39 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.16 6.16l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    whatsapp: `<svg class="contact-row__icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.79 14.07c-.24.68-1.39 1.3-1.92 1.38-.49.07-1.12.1-3.23-.77-2.7-1.11-4.45-3.87-4.58-4.05-.14-.18-1.1-1.46-1.1-2.78 0-1.32.69-1.97.93-2.23.24-.26.54-.33.72-.33.18 0 .36 0 .52.01.17.01.4.07.61.57.24.57.82 2 .89 2.15.07.15.11.33.02.53-.1.19-.15.31-.29.48-.15.17-.31.37-.44.5-.15.14-.3.3-.13.6.17.29.77 1.26 1.64 2.04 1.13 1 2.07 1.32 2.37 1.46.29.15.46.13.63-.07.18-.2.74-.86.94-1.16.2-.29.4-.24.67-.14.28.1 1.76.83 2.06.98.3.15.5.22.58.34.07.13.07.74-.17 1.42z"/></svg>`,
    email:    `<svg class="contact-row__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
    location: `<svg class="contact-row__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    clock:    `<svg class="contact-row__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  };

  function makeContactRow(icon, label, valueHTML) {
    return `<li class="contact-row" role="listitem">
      ${icon}
      <div class="contact-row__body">
        <span class="contact-row__label">${label}</span>
        <span class="contact-row__value">${valueHTML}</span>
      </div>
    </li>`;
  }

  // Build contact list for section
  const contactListEl = document.getElementById('contactList');
  if (contactListEl) {
    const rows = [];

    if (CONTACT.PHONE_DISPLAY && CONTACT.PHONE_TEL) {
      rows.push(makeContactRow(
        ICONS.phone, 'Phone',
        `<a href="tel:${CONTACT.PHONE_TEL}" class="contact-row__link">${CONTACT.PHONE_DISPLAY}</a>`
      ));
    }

    if (CONTACT.WHATSAPP_NUMBER) {
      rows.push(makeContactRow(
        ICONS.whatsapp, 'WhatsApp',
        `<a href="${waUrl('Hello YEA LEATHER, I would like to inquire about your leather goods.')}" target="_blank" rel="noopener noreferrer" class="contact-row__link">${CONTACT.PHONE_DISPLAY || CONTACT.WHATSAPP_NUMBER}</a>`
      ));
    }

    if (CONTACT.EMAIL) {
      rows.push(makeContactRow(
        ICONS.email, 'Email',
        `<a href="mailto:${CONTACT.EMAIL}" class="contact-row__link">${CONTACT.EMAIL}</a>`
      ));
    }

    if (CONTACT.ADDRESS) {
      rows.push(makeContactRow(ICONS.location, 'Location', CONTACT.ADDRESS));
    }

    if (CONTACT.HOURS) {
      rows.push(makeContactRow(ICONS.clock, 'Hours', CONTACT.HOURS));
    }

    contactListEl.innerHTML = rows.join('');
  }

  // Set contact section WA button
  const contactWABtn = document.getElementById('contactWABtn');
  if (contactWABtn && CONTACT.WHATSAPP_NUMBER) {
    contactWABtn.setAttribute('href', waUrl('Hello YEA LEATHER, I would like to get in touch about your leather goods.'));
  }

  // Build map card
  const mapCard = document.getElementById('mapCard');
  if (mapCard) {
    if (CONTACT.MAP_EMBED_URL) {
      mapCard.innerHTML = `<iframe src="${CONTACT.MAP_EMBED_URL}" loading="lazy" allowfullscreen title="YEA Leather Manufacturing location in Addis Ababa"></iframe>`;
    } else {
      // Elegant placeholder — TODO: Set MAP_EMBED_URL in CONTACT config to show a live map
      mapCard.innerHTML = `
        <div class="map-placeholder" aria-label="Map placeholder — set MAP_EMBED_URL to enable">
          <svg class="map-placeholder__icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          <span class="map-placeholder__label">Addis Ababa, Ethiopia</span>
          <span class="map-placeholder__sub">YEA Leather Manufacturing</span>
        </div>`;
    }
  }

  // ---------------------------------------------------------------------------
  // 13. FOOTER — Reach Us + Socials columns rendered from CONTACT config
  // ---------------------------------------------------------------------------
  const FOOTER_ICONS = {
    phone:    `<svg class="footer__contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.48 11a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.39 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.16 6.16l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    whatsapp: `<svg class="footer__contact-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.79 14.07c-.24.68-1.39 1.3-1.92 1.38-.49.07-1.12.1-3.23-.77-2.7-1.11-4.45-3.87-4.58-4.05-.14-.18-1.1-1.46-1.1-2.78 0-1.32.69-1.97.93-2.23.24-.26.54-.33.72-.33.18 0 .36 0 .52.01.17.01.4.07.61.57.24.57.82 2 .89 2.15.07.15.11.33.02.53-.1.19-.15.31-.29.48-.15.17-.31.37-.44.5-.15.14-.3.3-.13.6.17.29.77 1.26 1.64 2.04 1.13 1 2.07 1.32 2.37 1.46.29.15.46.13.63-.07.18-.2.74-.86.94-1.16.2-.29.4-.24.67-.14.28.1 1.76.83 2.06.98.3.15.5.22.58.34.07.13.07.74-.17 1.42z"/></svg>`,
    email:    `<svg class="footer__contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
    location: `<svg class="footer__contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  };

  const footerContactList = document.getElementById('footerContactList');
  if (footerContactList) {
    const items = [];

    function footerItem(icon, linkHTML) {
      return `<li class="footer__contact-item">${icon}<span class="footer__contact-text">${linkHTML}</span></li>`;
    }

    if (CONTACT.PHONE_DISPLAY && CONTACT.PHONE_TEL) {
      items.push(footerItem(FOOTER_ICONS.phone,
        `<a href="tel:${CONTACT.PHONE_TEL}" class="footer__contact-link">${CONTACT.PHONE_DISPLAY}</a>`));
    }
    if (CONTACT.WHATSAPP_NUMBER) {
      items.push(footerItem(FOOTER_ICONS.whatsapp,
        `<a href="${waUrl('Hello YEA LEATHER, I would like to inquire.')}" target="_blank" rel="noopener noreferrer" class="footer__contact-link">WhatsApp</a>`));
    }
    if (CONTACT.EMAIL) {
      items.push(footerItem(FOOTER_ICONS.email,
        `<a href="mailto:${CONTACT.EMAIL}" class="footer__contact-link">${CONTACT.EMAIL}</a>`));
    }
    if (CONTACT.ADDRESS) {
      items.push(footerItem(FOOTER_ICONS.location, CONTACT.ADDRESS));
    }

    footerContactList.innerHTML = items.join('');
  }

  // Social column
  const footerSocialList = document.getElementById('footerSocialList');
  const footerSocialsCol = document.getElementById('footerSocials');

  const SOCIAL_ICONS = {
    instagram: { label: 'Instagram', svg: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>` },
    facebook:  { label: 'Facebook',  svg: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>` },
    tiktok:    { label: 'TikTok',    svg: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.19a8.17 8.17 0 0 0 4.78 1.52V6.27a4.85 4.85 0 0 1-1.01-.58z"/></svg>` },
    telegram:  { label: 'Telegram',  svg: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M22.26 2.03 2.56 9.6c-1.38.54-1.37 1.3-.25 1.63l5.08 1.59 11.73-7.4c.55-.34 1.06-.16.65.21l-9.49 8.57-.37 5.14c.54 0 .78-.25 1.08-.54l2.59-2.52 5.38 3.97c.99.55 1.7.26 1.95-.91l3.53-16.62c.36-1.44-.55-2.09-1.27-1.69z"/></svg>` },
  };

  if (footerSocialList && footerSocialsCol) {
    const socialItems = Object.entries(CONTACT.SOCIALS)
      .filter(([, url]) => url && url.trim())
      .map(([key, url]) => {
        const info = SOCIAL_ICONS[key] || { label: key, svg: '' };
        return `<li>
          <a href="${url}" target="_blank" rel="noopener noreferrer" class="footer__social-link" aria-label="${info.label}">
            ${info.svg}
            <span>${info.label}</span>
          </a>
        </li>`;
      });

    if (socialItems.length > 0) {
      footerSocialList.innerHTML = socialItems.join('');
    } else {
      footerSocialsCol.classList.add('is-hidden');
    }
  }

  // Back to top button
  const backToTopBtn = document.getElementById('backToTop');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      if (window.lenis) {
        window.lenis.scrollTo(0, { duration: 1.4, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  // Footer collection links — open modal directly
  document.querySelectorAll('[data-open-collection]').forEach(link => {
    link.addEventListener('click', (e) => {
      const key = link.getAttribute('data-open-collection');
      if (key && typeof openCollectionModal === 'function') {
        e.preventDefault();
        openCollectionModal(key);
      }
    });
  });

  // ---------------------------------------------------------------------------
  // 13B. ATELIER GUIDANCE ACCORDION (CARE, SIZING & WHOLESALE FAQ)
  // ---------------------------------------------------------------------------
  const guidanceAccordion = document.getElementById('guidanceAccordion');
  if (guidanceAccordion) {
    const triggers = guidanceAccordion.querySelectorAll('.guidance-item__trigger');
    triggers.forEach(trigger => {
      trigger.addEventListener('click', () => {
        const item = trigger.closest('.guidance-item');
        const isOpen = item.classList.contains('is-open');

        // Close siblings for clean single-open editorial rhythm
        guidanceAccordion.querySelectorAll('.guidance-item').forEach(el => {
          el.classList.remove('is-open');
          const btn = el.querySelector('.guidance-item__trigger');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });

        if (!isOpen) {
          item.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
        }

        if (typeof ScrollTrigger !== 'undefined') {
          setTimeout(() => ScrollTrigger.refresh(), 440);
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 14. CONTACT SECTION SCROLL REVEALS
  // ---------------------------------------------------------------------------
  if (!prefersReducedMotion && typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    const guidanceReveals = document.querySelectorAll('.guidance__reveal');
    if (guidanceReveals.length > 0) {
      gsap.fromTo(guidanceReveals,
        { opacity: 0, y: 26 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          stagger: 0.11,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#guidance',
            start: 'top 80%',
          }
        }
      );
    }

    const contactReveals = document.querySelectorAll('.contact-section__reveal');
    if (contactReveals.length > 0) {
      gsap.to(contactReveals, {
        opacity: 1,
        y: 0,
        duration: 0.9,
        stagger: 0.11,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#contact',
          start: 'top 80%',
        }
      });
    }
  } else {
    // Respect prefers-reduced-motion — show immediately
    document.querySelectorAll('.contact-section__reveal').forEach(el => {
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
  }
});
