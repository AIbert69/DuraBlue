/* DuraBlue motion — GSAP scroll/reveal choreography.
   Loaded after app.js and the GSAP+ScrollTrigger CDN scripts.
   Honors prefers-reduced-motion. If GSAP fails to load, the page degrades
   gracefully (initial-hide rules only apply when html.js is present and
   GSAP is active — see the fallback at the bottom). */

(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';

  if (!hasGsap || reduced) {
    // Make sure nothing stays hidden if GSAP is unavailable or motion is off.
    document.documentElement.classList.remove('js');
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ===== Initial hidden states (avoids FOUC, complements the CSS .js gate) ===== */
  gsap.set([
    '.hero-copy > *',
    '.hero-badge',
    '.feature-card',
    '.cat-card',
    '.info-tile',
    '.hb-copy > *',
    '.hb-art img',
    '.pillars-head > *',
    '.pillarcard',
    '.hb-stats > div',
    '.voice-lead > *',
    '.voice-row li',
    '.cat-hero .wrap > *',
    '.product-card',
    '.pdp-info > *',
    '.pdp-detail-section .wrap > *',
    '.gallery-tile',
    '.tm-lead',
    '.tm-card',
    '.pdp-gallery',
    '.ck-fieldset',
    '.ck-summary'
  ], { opacity: 0, y: 24 });

  /* ===== Hero: stagger reveal on load + cinematic h1 mask wipe ===== */
  const heroH1 = document.querySelector('.hero-h1');
  if (heroH1) {
    gsap.set(heroH1, { clipPath: 'inset(0 0 100% 0)' });
  }
  const heroTl = gsap.timeline({ delay: 0.12 });
  heroTl
    .to('.hero-copy > *', {
      opacity: 1, y: 0,
      duration: 0.9, stagger: 0.09, ease: 'power3.out'
    })
    .to(heroH1, {
      clipPath: 'inset(0 0 0% 0)',
      duration: 1.1, ease: 'power3.out'
    }, '-=0.85')
    .to('.hero-badge', {
      opacity: 1, y: 0,
      duration: 0.7, stagger: 0.1, ease: 'power2.out'
    }, '-=0.4');

  /* ===== Perpetual micro-pulse on the hero primary CTA shadow ===== */
  const heroCta = document.querySelector('.hero-ctas .btn-primary');
  if (heroCta) {
    gsap.to(heroCta, {
      boxShadow:
        '0 1px 0 rgba(255, 255, 255, .18) inset, ' +
        '0 12px 28px rgba(46, 123, 230, .45)',
      duration: 2.2,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      delay: 2.4
    });
  }

  /* ===== Subtle parallax: hero video drifts down as you scroll past ===== */
  gsap.to('.hero-photo', {
    yPercent: 10,
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero',
      start: 'top top',
      end: 'bottom top',
      scrub: true
    }
  });

  /* ===== Featured cards: stagger in + photo scale on entry + gentle continuous float ===== */
  gsap.utils.toArray('.feature-card').forEach((card, i) => {
    gsap.to(card, {
      opacity: 1, y: 0,
      duration: 0.9, ease: 'power2.out',
      delay: (i % 2) * 0.12,
      scrollTrigger: { trigger: card, start: 'top 85%', once: true }
    });

    const photo = card.querySelector('.fc-photo img');
    if (photo) {
      gsap.from(photo, {
        scale: 1.18,
        duration: 1.4, ease: 'power2.out',
        scrollTrigger: { trigger: card, start: 'top 88%', once: true },
        onComplete: () => {
          gsap.to(photo, {
            y: -6,
            duration: 2.8 + Math.random() * 0.6,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1
          });
        }
      });
    }
  });

  /* ===== Cursor-tracking spotlight on featured + category cards ===== */
  const trackCursor = (selector) => {
    document.querySelectorAll(selector).forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
        card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
      });
    });
  };
  trackCursor('.feature-card');
  trackCursor('.cat-card');

  /* ===== Category cards: stagger fade-up ===== */
  gsap.utils.toArray('.cat-card').forEach((card, i) => {
    gsap.to(card, {
      opacity: 1, y: 0,
      duration: 0.8, ease: 'power2.out',
      delay: i * 0.08,
      scrollTrigger: { trigger: '.cat-row', start: 'top 82%', once: true }
    });
  });

  /* ===== Info tiles: stagger fade-up ===== */
  gsap.utils.toArray('.info-tile').forEach((tile, i) => {
    gsap.to(tile, {
      opacity: 1, y: 0,
      duration: 0.8, ease: 'power2.out',
      delay: i * 0.1,
      scrollTrigger: { trigger: '.info-tiles', start: 'top 82%', once: true }
    });
  });

  /* ===== Pillars: head + numbered list stagger ===== */
  gsap.to('.pillars-head > *', {
    opacity: 1, y: 0,
    duration: 0.8, stagger: 0.1, ease: 'power2.out',
    scrollTrigger: { trigger: '.pillars-strip', start: 'top 82%', once: true }
  });
  gsap.utils.toArray('.pillarcard').forEach((card, i) => {
    gsap.to(card, {
      opacity: 1, y: 0,
      duration: 0.8, ease: 'power2.out',
      delay: i * 0.09,
      scrollTrigger: { trigger: '.pillar-grid', start: 'top 85%', once: true }
    });
  });

  /* ===== Heritage band: scrubbed copy stagger + photo scale-in + stats ===== */
  gsap.to('.hb-copy > *', {
    opacity: 1, y: 0,
    duration: 0.9, stagger: 0.14, ease: 'power2.out',
    scrollTrigger: { trigger: '.heritage-band', start: 'top 78%', once: true }
  });
  gsap.utils.toArray('.hb-stats > div').forEach((stat, i) => {
    gsap.to(stat, {
      opacity: 1, y: 0,
      duration: 0.7, ease: 'power2.out',
      delay: 0.5 + i * 0.12,
      scrollTrigger: { trigger: '.heritage-band', start: 'top 78%', once: true }
    });
  });

  const hbArt = document.querySelector('.hb-art img');
  if (hbArt) {
    gsap.to(hbArt, {
      opacity: 1, y: 0,
      duration: 1.0, ease: 'power2.out',
      scrollTrigger: { trigger: '.heritage-band', start: 'top 75%', once: true }
    });
    gsap.from(hbArt, {
      scale: 1.18,
      duration: 1.4, ease: 'power2.out',
      scrollTrigger: { trigger: '.heritage-band', start: 'top 75%', once: true }
    });
  }

  /* ===== Voices: lead quote clip-path wipe + supporting row stagger ===== */
  const voiceQuote = document.querySelector('.voice-lead blockquote');
  if (voiceQuote) {
    gsap.set(voiceQuote, { clipPath: 'inset(0 100% 0 0)' });
  }
  gsap.to('.voice-lead > *', {
    opacity: 1, y: 0,
    duration: 0.8, stagger: 0.12, ease: 'power2.out',
    scrollTrigger: { trigger: '.voices', start: 'top 80%', once: true }
  });
  if (voiceQuote) {
    gsap.to(voiceQuote, {
      clipPath: 'inset(0 0% 0 0)',
      duration: 1.3, ease: 'power3.out',
      scrollTrigger: { trigger: '.voices', start: 'top 78%', once: true }
    });
  }
  gsap.utils.toArray('.voice-row li').forEach((li, i) => {
    gsap.to(li, {
      opacity: 1, y: 0,
      duration: 0.8, ease: 'power2.out',
      delay: 0.45 + i * 0.12,
      scrollTrigger: { trigger: '.voice-row', start: 'top 88%', once: true }
    });
  });

  /* ===== Category page hero: staggered top-of-page reveal ===== */
  const catHero = document.querySelector('.cat-hero');
  if (catHero) {
    gsap.to('.cat-hero .wrap > *', {
      opacity: 1, y: 0,
      duration: 0.85, stagger: 0.08, ease: 'power3.out',
      delay: 0.15
    });
  }

  /* ===== Product grid cards: stagger fade-up as scrolled into view ===== */
  gsap.utils.toArray('.product-card').forEach((card, i) => {
    gsap.to(card, {
      opacity: 1, y: 0,
      duration: 0.7, ease: 'power2.out',
      delay: (i % 4) * 0.06,
      scrollTrigger: { trigger: card, start: 'top 92%', once: true }
    });
  });

  /* ===== PDP hero: gallery + info col stagger ===== */
  const pdpInfo = document.querySelector('.pdp-info');
  if (pdpInfo) {
    gsap.to('.pdp-gallery', {
      opacity: 1, y: 0,
      duration: 0.9, ease: 'power3.out',
      delay: 0.1
    });
    gsap.to('.pdp-info > *', {
      opacity: 1, y: 0,
      duration: 0.75, stagger: 0.07, ease: 'power3.out',
      delay: 0.2
    });
  }

  /* ===== PDP detail sections: each section's children reveal together ===== */
  gsap.utils.toArray('.pdp-detail-section').forEach((sec) => {
    gsap.to(sec.querySelectorAll('.wrap > *'), {
      opacity: 1, y: 0,
      duration: 0.7, stagger: 0.08, ease: 'power2.out',
      scrollTrigger: { trigger: sec, start: 'top 82%', once: true }
    });
  });

  /* ===== Gallery tiles: bento stagger ===== */
  gsap.utils.toArray('.gallery-tile').forEach((tile, i) => {
    gsap.to(tile, {
      opacity: 1, y: 0,
      duration: 0.8, ease: 'power2.out',
      delay: (i % 3) * 0.08,
      scrollTrigger: { trigger: tile, start: 'top 88%', once: true }
    });
  });

  /* ===== Testimonials: lead reveal + cards stagger ===== */
  const tmLead = document.querySelector('.tm-lead');
  if (tmLead) {
    gsap.to(tmLead, {
      opacity: 1, y: 0,
      duration: 0.9, ease: 'power3.out',
      delay: 0.15
    });
    const tmLeadQuote = tmLead.querySelector('blockquote');
    if (tmLeadQuote) {
      gsap.set(tmLeadQuote, { clipPath: 'inset(0 100% 0 0)' });
      gsap.to(tmLeadQuote, {
        clipPath: 'inset(0 0% 0 0)',
        duration: 1.2, ease: 'power3.out',
        delay: 0.4
      });
    }
  }
  gsap.utils.toArray('.tm-card').forEach((card, i) => {
    gsap.to(card, {
      opacity: 1, y: 0,
      duration: 0.7, ease: 'power2.out',
      delay: (i % 3) * 0.08,
      scrollTrigger: { trigger: card, start: 'top 88%', once: true }
    });
  });

  /* ===== Checkout: form fieldsets + summary slide in ===== */
  gsap.utils.toArray('.ck-fieldset').forEach((fs, i) => {
    gsap.to(fs, {
      opacity: 1, y: 0,
      duration: 0.7, ease: 'power2.out',
      delay: 0.15 + i * 0.1
    });
  });
  const ckSummary = document.querySelector('.ck-summary');
  if (ckSummary) {
    gsap.to(ckSummary, {
      opacity: 1, y: 0,
      duration: 0.9, ease: 'power3.out',
      delay: 0.25
    });
  }

  /* ===== Failsafe: if any element somehow stays at opacity 0
     after a couple seconds (e.g. ScrollTrigger never fires for an
     element above the fold), force it visible. ===== */
  setTimeout(() => {
    document.querySelectorAll(
      '.hero-copy > *, .hero-badge, .feature-card, .cat-card, .info-tile, .hb-copy > *, .hb-art img, .pillars-head > *, .pillars-list li, .hb-stats > div, .voice-lead > *, .voice-row li, .cat-hero .wrap > *, .product-card, .pdp-info > *, .pdp-detail-section .wrap > *, .gallery-tile, .tm-lead, .tm-card, .pdp-gallery, .ck-fieldset, .ck-summary'
    ).forEach((el) => {
      const cs = getComputedStyle(el);
      if (parseFloat(cs.opacity) < 0.05) {
        gsap.set(el, { opacity: 1, y: 0, clearProps: 'transform' });
      }
    });
  }, 2500);
})();
