/* DuraBlue site — minimal interactions:
   sticky-header scroll state, mobile menu (with focus trap + background inert),
   newsletter submit with status announcement, footer year. */

(function () {
  'use strict';

  /* ===== Sticky-header scroll state ===== */
  const header = document.getElementById('siteHeader');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 24);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ===== Mobile menu with focus trap + background inert ===== */
  const sheet = document.getElementById('mobSheet');
  const openBtn = document.getElementById('navMobBtn');
  const closeBtn = document.getElementById('mobCloseBtn');

  /**
   * Find focusable descendants of an element.
   * @param {HTMLElement} root
   * @returns {HTMLElement[]}
   */
  const focusablesIn = (root) => Array.from(root.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]),' +
    ' textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )).filter((el) => el.offsetParent !== null);

  /**
   * Mark elements outside the sheet as inert so AT and Tab skip them while open.
   * `inert` is supported in all modern browsers (2023+). For older browsers we
   * also toggle `aria-hidden` so screen readers still skip the background.
   */
  const setBackgroundInert = (inert) => {
    const targets = document.querySelectorAll('header.site-header, main, footer.site-footer');
    targets.forEach((el) => {
      if (inert) {
        el.setAttribute('inert', '');
        el.setAttribute('aria-hidden', 'true');
      } else {
        el.removeAttribute('inert');
        el.removeAttribute('aria-hidden');
      }
    });
  };

  if (sheet && openBtn && closeBtn) {
    let trapFocusListener = null;
    let lastTrigger = null;

    const open = () => {
      lastTrigger = document.activeElement;
      sheet.classList.add('open');
      sheet.setAttribute('aria-hidden', 'false');
      openBtn.setAttribute('aria-expanded', 'true');

      // Background goes inert so Tab can't escape and AT skips it
      setBackgroundInert(true);

      // Move focus into the dialog (close button is conventional)
      requestAnimationFrame(() => closeBtn.focus());

      // Tab cycle trap inside the dialog
      const focusables = focusablesIn(sheet);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      trapFocusListener = (e) => {
        if (e.key !== 'Tab' || focusables.length === 0) return;
        if (e.shiftKey && document.activeElement === first) {
          last.focus();
          e.preventDefault();
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      };
      sheet.addEventListener('keydown', trapFocusListener);
    };

    const close = () => {
      sheet.classList.remove('open');
      sheet.setAttribute('aria-hidden', 'true');
      openBtn.setAttribute('aria-expanded', 'false');

      setBackgroundInert(false);

      if (trapFocusListener) {
        sheet.removeEventListener('keydown', trapFocusListener);
        trapFocusListener = null;
      }

      // Return focus to the trigger that opened the menu
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      } else {
        openBtn.focus();
      }
    };

    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });
    sheet.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sheet.classList.contains('open')) close();
    });
  }

  /* ===== Newsletter submit with aria-live status ===== */
  /**
   * @param {string} formId
   */
  const wireSubscribe = (formId) => {
    const form = document.getElementById(formId);
    if (!form) return;

    const input = form.querySelector('input[type="email"]');
    const btn = form.querySelector('button[type="submit"]');
    const statusEl = document.getElementById('footFormStatus');

    /**
     * @param {string} message
     */
    const announce = (message) => {
      if (statusEl) statusEl.textContent = message;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      if (!input || !input.value || !input.checkValidity()) {
        if (input) {
          input.setAttribute('aria-invalid', 'true');
          input.focus();
        }
        announce('Please enter a valid email address.');
        return;
      }

      if (input) input.removeAttribute('aria-invalid');

      if (btn) {
        btn.innerHTML = '<svg width="16" height="16"><use href="#i-check"/></svg>';
        btn.disabled = true;
        btn.setAttribute('aria-label', 'Subscribed');
      }
      input.disabled = true;
      announce("Subscribed. You'll hear from us soon.");
    });

    // Clear invalid flag once the user edits the field again
    if (input) {
      input.addEventListener('input', () => {
        if (input.getAttribute('aria-invalid') === 'true') {
          input.removeAttribute('aria-invalid');
        }
      });
    }
  };
  wireSubscribe('footNewsletterForm');

  /* ===== Footer year ===== */
  const yearEl = document.getElementById('footYear');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ===== Nav: mark current page ===== */
  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-link, .foot-col ul a').forEach((link) => {
    const href = link.getAttribute('href') || '';
    const target = href.split('#')[0] || 'index.html';
    if (target === here || (here === '' && target === 'index.html')) {
      link.setAttribute('aria-current', 'page');
    }
  });

  /* ============================================================
     Wishlist (localStorage tracked, heart icons on cards + PDPs)
     ============================================================ */
  const WL_KEY = 'durablue.wishlist.v1';

  /** @returns {Array<{sku:string,name:string,price:string,photo:string,href:string,tier?:string,tierClass?:string,addedAt:string}>} */
  const wlRead = () => {
    try {
      const raw = window.localStorage.getItem(WL_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) { return []; }
  };

  const wlWrite = (items) => {
    try { window.localStorage.setItem(WL_KEY, JSON.stringify(items)); } catch (err) {}
    wlRender();
  };

  /** @param {string} sku */
  const wlHas = (sku) => wlRead().some((i) => i.sku === sku);

  /** @param {{sku:string,name:string,price:string,photo:string,href:string,tier?:string,tierClass?:string}} item */
  const wlAdd = (item) => {
    if (wlHas(item.sku)) return;
    const items = wlRead();
    items.unshift({ ...item, addedAt: new Date().toISOString() });
    wlWrite(items);
  };

  /** @param {string} sku */
  const wlRemove = (sku) => wlWrite(wlRead().filter((i) => i.sku !== sku));

  const wlRender = () => {
    const count = wlRead().length;
    document.querySelectorAll('[data-wl-badge]').forEach((el) => {
      if (count > 0) { el.textContent = String(count); el.removeAttribute('hidden'); }
      else { el.textContent = ''; el.setAttribute('hidden', ''); }
    });
    // Sync heart-button states
    document.querySelectorAll('[data-wl-toggle]').forEach((btn) => {
      const sku = btn.getAttribute('data-wl-sku') || '';
      if (wlHas(sku)) {
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        btn.setAttribute('aria-label', 'Remove from wishlist');
      } else {
        btn.classList.remove('active');
        btn.setAttribute('aria-pressed', 'false');
        btn.setAttribute('aria-label', 'Add to wishlist');
      }
    });
    // Wishlist page list (if present)
    const wlList = document.querySelector('[data-wl-list]');
    const wlEmpty = document.querySelector('[data-wl-empty]');
    if (wlList) {
      const items = wlRead();
      if (items.length === 0) {
        wlList.innerHTML = '';
        if (wlEmpty) wlEmpty.removeAttribute('hidden');
      } else {
        if (wlEmpty) wlEmpty.setAttribute('hidden', '');
        const escName = (n) => String(n).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        wlList.innerHTML = items.map((i) => {
          const [d, c = '00'] = i.price.split('.');
          return `
          <li class="product-card">
            <button class="wl-remove" type="button" data-wl-toggle data-wl-sku="${i.sku.replace(/"/g, '&quot;')}" data-wl-name="${escName(i.name)}" data-wl-price="${i.price}" data-wl-photo="${i.photo.replace(/"/g, '&quot;')}" data-wl-href="${i.href.replace(/"/g, '&quot;')}" aria-label="Remove from wishlist">
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            </button>
            <a class="pdc-link" href="${i.href}" aria-label="${escName(i.name)} ${i.sku}, $${i.price}">
              <div class="pdc-photo">
                ${i.tier ? `<span class="pdc-tier-tag ${i.tierClass || 'heavy'}">${escName(i.tier)}</span>` : ''}
                <img src="${i.photo}" alt="" width="1254" height="1254" loading="lazy" decoding="async" />
              </div>
              <div class="pdc-info">
                <div class="pdc-make">${i.tier || 'Saved item'}</div>
                <h3 class="pdc-name">${escName(i.name)}</h3>
                <div class="pdc-sku">${i.sku}</div>
                <div class="pdc-foot">
                  <span class="pdc-price">$${d}.<span class="cents">${c}</span></span>
                </div>
              </div>
            </a>
            <button class="btn btn-primary pdc-cart" type="button" data-add-to-cart data-sku="${i.sku.replace(/"/g, '&quot;')}" data-name="${escName(i.name)}" data-price="${i.price}">Add to cart</button>
          </li>`;
        }).join('');
      }
    }
  };

  // Inject hearts into all .product-card elements that have a data-add-to-cart button (most do)
  const injectHearts = () => {
    document.querySelectorAll('.product-card').forEach((card) => {
      if (card.querySelector('[data-wl-toggle]')) return; // already has one (e.g. wishlist page)
      const cartBtn = card.querySelector('[data-add-to-cart]');
      const img = card.querySelector('img');
      const link = card.querySelector('a.pdc-link');
      const tier = card.querySelector('.pdc-tier-tag');
      if (!cartBtn) return;
      const sku = cartBtn.getAttribute('data-sku') || '';
      const name = cartBtn.getAttribute('data-name') || '';
      const price = cartBtn.getAttribute('data-price') || '0';
      const photo = img instanceof HTMLImageElement ? img.getAttribute('src') || '' : '';
      const href = link instanceof HTMLAnchorElement ? link.getAttribute('href') || '#' : '#';
      const tierLabel = tier ? (tier.textContent || '').trim() : '';
      const tierClass = tier ? Array.from(tier.classList).find((c) => c === 'heavy' || c === 'elim' || c === 'x33') || 'heavy' : 'heavy';
      const heart = document.createElement('button');
      heart.type = 'button';
      heart.className = 'pdc-heart';
      heart.setAttribute('data-wl-toggle', '');
      heart.setAttribute('data-wl-sku', sku);
      heart.setAttribute('data-wl-name', name);
      heart.setAttribute('data-wl-price', price);
      heart.setAttribute('data-wl-photo', photo);
      heart.setAttribute('data-wl-href', href);
      heart.setAttribute('data-wl-tier', tierLabel);
      heart.setAttribute('data-wl-tier-class', tierClass);
      heart.setAttribute('aria-pressed', 'false');
      heart.setAttribute('aria-label', 'Add to wishlist');
      heart.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.5-9.5-9.2c-1.3-2.4-.8-5.6 1.6-7.2 2.3-1.5 5.3-.7 6.6 1.4l1.3 1.9 1.3-1.9c1.3-2.1 4.3-2.9 6.6-1.4 2.4 1.6 2.9 4.8 1.6 7.2C19 16.5 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';
      card.appendChild(heart);
    });
  };

  // Wire heart toggle clicks (delegated)
  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const heart = e.target.closest('[data-wl-toggle]');
    if (!heart) return;
    e.preventDefault();
    e.stopPropagation();
    const sku = heart.getAttribute('data-wl-sku') || '';
    if (!sku) return;
    if (wlHas(sku)) {
      wlRemove(sku);
    } else {
      wlAdd({
        sku,
        name: heart.getAttribute('data-wl-name') || '',
        price: heart.getAttribute('data-wl-price') || '0',
        photo: heart.getAttribute('data-wl-photo') || '',
        href: heart.getAttribute('data-wl-href') || '#',
        tier: heart.getAttribute('data-wl-tier') || '',
        tierClass: heart.getAttribute('data-wl-tier-class') || 'heavy'
      });
    }
  });

  // PDP wishlist button: inject next to add-to-cart on PDPs
  // Local lookup — don't reference the later-declared `pdpCartBtn` const
  // (TDZ would throw and halt the rest of the IIFE, breaking the cart).
  const pdpCartBtnLocal = document.querySelector('.pdp-cart-btn');
  if (pdpCartBtnLocal) {
    const qtyRow = pdpCartBtnLocal.closest('.pdp-qty-row');
    if (qtyRow && !qtyRow.querySelector('.pdp-heart-btn')) {
      const skuP = pdpCartBtnLocal.getAttribute('data-sku') || '';
      const nameP = pdpCartBtnLocal.getAttribute('data-name') || '';
      const priceP = pdpCartBtnLocal.getAttribute('data-price') || '0';
      const mainImg = document.getElementById('pdpMain');
      const photoP = mainImg instanceof HTMLImageElement ? mainImg.getAttribute('src') || '' : '';
      const tierEl = document.querySelector('.pdp-photo-main .pdc-tier-tag');
      const tierP = tierEl ? (tierEl.textContent || '').trim() : '';
      const tierClassP = tierEl ? Array.from(tierEl.classList).find((c) => c === 'heavy' || c === 'elim' || c === 'x33') || 'heavy' : 'heavy';
      const hrefP = location.pathname.split('/').pop() || '';
      const heart = document.createElement('button');
      heart.type = 'button';
      heart.className = 'pdp-heart-btn';
      heart.setAttribute('data-wl-toggle', '');
      heart.setAttribute('data-wl-sku', skuP);
      heart.setAttribute('data-wl-name', nameP);
      heart.setAttribute('data-wl-price', priceP);
      heart.setAttribute('data-wl-photo', photoP);
      heart.setAttribute('data-wl-href', hrefP);
      heart.setAttribute('data-wl-tier', tierP);
      heart.setAttribute('data-wl-tier-class', tierClassP);
      heart.setAttribute('aria-pressed', 'false');
      heart.setAttribute('aria-label', 'Add to wishlist');
      heart.title = 'Save to wishlist';
      heart.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.5-9.5-9.2c-1.3-2.4-.8-5.6 1.6-7.2 2.3-1.5 5.3-.7 6.6 1.4l1.3 1.9 1.3-1.9c1.3-2.1 4.3-2.9 6.6-1.4 2.4 1.6 2.9 4.8 1.6 7.2C19 16.5 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';
      qtyRow.appendChild(heart);
    }
  }

  // Initial hearts injection + render
  injectHearts();
  wlRender();

  /* ============================================================
     Recently-viewed products (localStorage tracked, rendered on
     home + category + PDP pages)
     ============================================================ */
  const RV_KEY = 'durablue.recentlyViewed.v1';
  const MAX_RV = 8;

  /**
   * @returns {Array<{href:string,sku:string,name:string,price:string,photo:string,tier:string,tierClass:string,viewedAt:string}>}
   */
  const rvRead = () => {
    try {
      const raw = window.localStorage.getItem(RV_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  };

  /** @param {Array<any>} items */
  const rvWrite = (items) => {
    try {
      window.localStorage.setItem(RV_KEY, JSON.stringify(items.slice(0, MAX_RV)));
    } catch (err) {
      // localStorage may be disabled — silently ignore
    }
  };

  /** @param {{href:string,sku:string,name:string,price:string,photo:string,tier:string,tierClass:string}} item */
  const rvAdd = (item) => {
    const existing = rvRead().filter((l) => l.sku !== item.sku);
    existing.unshift({ ...item, viewedAt: new Date().toISOString() });
    rvWrite(existing);
  };

  // 1. On PDP — capture current product
  // Local lookup (avoid TDZ on the later-declared `pdpCartBtn` const)
  const pdpCartBtnRv = document.querySelector('.pdp-cart-btn');
  if (pdpCartBtnRv) {
    const skuV = pdpCartBtnRv.getAttribute('data-sku') || '';
    const nameV = pdpCartBtnRv.getAttribute('data-name') || '';
    const priceV = pdpCartBtnRv.getAttribute('data-price') || '0';
    const mainImg = document.getElementById('pdpMain');
    const photoV = mainImg instanceof HTMLImageElement ? mainImg.getAttribute('src') || '' : '';
    const tierEl = document.querySelector('.pdp-photo-main .pdc-tier-tag');
    const tierV = tierEl ? (tierEl.textContent || '').trim() : '';
    const tierClassV = tierEl ? Array.from(tierEl.classList).find((c) => c === 'heavy' || c === 'elim' || c === 'x33') || 'heavy' : 'heavy';
    const hrefV = location.pathname.split('/').pop() || '';
    if (skuV && nameV && hrefV) {
      rvAdd({ href: hrefV, sku: skuV, name: nameV, price: priceV, photo: photoV, tier: tierV, tierClass: tierClassV });
    }
  }

  // 2. Render the strip on any page where it makes sense (home, category, PDP)
  const formatPriceDollars = (s) => {
    const [d, c = '00'] = s.split('.');
    return { dollars: d, cents: c };
  };

  /**
   * Insert a "Recently viewed" strip before any element matching the given selector.
   * @param {string} insertBeforeSelector
   * @param {string} currentSku
   */
  const renderRecentlyViewed = (insertBeforeSelector, currentSku) => {
    const items = rvRead().filter((i) => i.sku !== currentSku);
    if (items.length === 0) return;

    const before = document.querySelector(insertBeforeSelector);
    if (!before || !before.parentNode) return;

    const section = document.createElement('section');
    section.className = 'rv-section';
    const cards = items.slice(0, 4).map((i) => {
      const { dollars, cents } = formatPriceDollars(i.price);
      const escName = i.name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `
        <li class="product-card">
          <a class="pdc-link" href="${i.href.replace(/"/g, '&quot;')}" aria-label="${escName} ${i.sku}, $${i.price}">
            <div class="pdc-photo">
              ${i.tier ? `<span class="pdc-tier-tag ${i.tierClass}">${i.tier.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>` : ''}
              <img src="${i.photo.replace(/"/g, '&quot;')}" alt="" width="1254" height="1254" loading="lazy" decoding="async" />
            </div>
            <div class="pdc-info">
              <div class="pdc-make">${i.tier || 'Recently viewed'}</div>
              <h3 class="pdc-name">${escName}</h3>
              <div class="pdc-sku">${i.sku.replace(/&/g, '&amp;')}</div>
              <div class="pdc-foot">
                <span class="pdc-price">$${dollars}.<span class="cents">${cents}</span></span>
              </div>
            </div>
          </a>
        </li>`;
    }).join('');

    section.innerHTML = `
      <div class="wrap">
        <div class="rv-head">
          <div>
            <div class="kicker accent">Recently viewed</div>
            <h2 class="rv-h2">Pick up where you left off.</h2>
          </div>
          <button class="rv-clear" type="button" data-rv-clear>Clear history</button>
        </div>
        <ul class="rv-grid" role="list">${cards}</ul>
      </div>
    `;
    before.parentNode.insertBefore(section, before);

    section.querySelector('[data-rv-clear]')?.addEventListener('click', () => {
      try {
        window.localStorage.removeItem(RV_KEY);
      } catch (err) {
        // ignore
      }
      section.remove();
    });
  };

  // Insertion strategy per page type:
  // - PDP: before the trailing contact CTA section (last .section.bg-deep that contains a Need a hand? heading)
  // - Category: before the trailing contact CTA section
  // - Home: before the footer
  const pdpInfo = document.querySelector('.pdp-info');
  const catHero = document.querySelector('.cat-hero');
  const onHome = document.querySelector('.hero-h1') !== null;

  // Resolve current page's SKU so we don't show it in its own recently-viewed.
  // Local lookup again — avoid the later `pdpCartBtn` const TDZ.
  const currentSku = (() => {
    const cb = document.querySelector('.pdp-cart-btn');
    if (cb) return cb.getAttribute('data-sku') || '';
    return '';
  })();

  if (pdpInfo) {
    renderRecentlyViewed('main > section:last-of-type', currentSku);
  } else if (catHero) {
    renderRecentlyViewed('main > section:last-of-type', currentSku);
  } else if (onHome) {
    // On the home page, insert before the footer
    const footer = document.querySelector('footer.site-footer');
    if (footer) {
      const items = rvRead();
      if (items.length > 0) {
        // Use the same renderer but with a custom anchor — wrap to reuse logic
        renderRecentlyViewed('footer.site-footer', currentSku);
      }
    }
  }

  /* ===== PDP "Frequently bought together" bundle ===== */
  const bundleData = document.getElementById('pdpBundleData');
  if (bundleData) {
    /** @type {{current:any,partners:any[],discountPct:number}} */
    let bd;
    try { bd = JSON.parse(bundleData.textContent || '{}'); } catch (err) { bd = { current: null, partners: [], discountPct: 0 }; }
    if (bd.current && bd.partners && bd.partners.length === 2) {
      const items = [bd.current, ...bd.partners];
      const escName = (n) => String(n).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const moneyN = (n) => n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

      // Selection state — all three start selected
      const selected = new Set([0, 1, 2]);

      const sec = document.createElement('section');
      sec.className = 'fbt-section';
      const buildCard = (it, i) => `
        <div class="fbt-card selected ${i === 0 ? 'current' : ''}" data-fbt-idx="${i}">
          <span class="fbt-check" aria-label="Toggle ${escName(it.name)} in bundle" role="checkbox" aria-checked="true">
            <svg width="12" height="12" aria-hidden="true"><use href="#i-check"/></svg>
          </span>
          ${i === 0 ? '<span class="fbt-card-tag-current">This item</span>' : ''}
          <div class="fbt-photo"><img src="${it.photo.replace(/"/g, '&quot;')}" alt="" width="240" height="240" loading="lazy" /></div>
          <div class="fbt-card-name">${escName(it.name)}</div>
          <div class="fbt-card-sku">SKU ${escName(it.sku)}</div>
          <div class="fbt-card-price">$${moneyN(parseFloat(it.price))}</div>
        </div>
      `;

      sec.innerHTML = `
        <div class="wrap">
          <div class="kicker accent">Frequently bought together</div>
          <h2 class="pdp-detail-h2">Build the kit, save the bundle.</h2>
          <div class="fbt-row">
            ${buildCard(items[0], 0)}
            <span class="fbt-plus" aria-hidden="true">+</span>
            ${buildCard(items[1], 1)}
            <span class="fbt-plus" aria-hidden="true">+</span>
            ${buildCard(items[2], 2)}
          </div>
          <div class="fbt-total-row">
            <div class="fbt-total-info">
              <span class="fbt-total-label">Bundle total</span>
              <div class="fbt-total-amount">
                <span class="fbt-total-price" data-fbt-total>$0.00</span>
                <span class="fbt-total-original" data-fbt-original>$0.00</span>
                <span class="fbt-savings" data-fbt-savings>Save $0.00</span>
              </div>
            </div>
            <button class="btn btn-primary fbt-add-btn" type="button" data-fbt-add>Add bundle to cart</button>
          </div>
        </div>
      `;

      // Insert before the first .pdp-detail-section
      const firstDetail = document.querySelector('.pdp-detail-section');
      if (firstDetail && firstDetail.parentNode) {
        firstDetail.parentNode.insertBefore(sec, firstDetail);
      }

      const recalc = () => {
        const subtotal = Array.from(selected).reduce((s, i) => s + parseFloat(items[i].price), 0);
        const discounted = subtotal * (1 - bd.discountPct);
        const totalEl = sec.querySelector('[data-fbt-total]');
        const origEl = sec.querySelector('[data-fbt-original]');
        const saveEl = sec.querySelector('[data-fbt-savings]');
        const btn = sec.querySelector('[data-fbt-add]');
        if (totalEl) totalEl.textContent = '$' + moneyN(discounted);
        if (origEl) {
          if (selected.size > 1) { origEl.textContent = '$' + moneyN(subtotal); origEl.style.display = ''; }
          else origEl.style.display = 'none';
        }
        if (saveEl) {
          if (selected.size > 1) { saveEl.textContent = 'Save $' + moneyN(subtotal - discounted); saveEl.style.display = ''; }
          else saveEl.style.display = 'none';
        }
        if (btn instanceof HTMLButtonElement) {
          btn.disabled = selected.size === 0;
          btn.style.opacity = selected.size === 0 ? '0.5' : '';
        }
      };

      // Wire card toggle
      sec.querySelectorAll('[data-fbt-idx]').forEach((card) => {
        const idx = parseInt(card.getAttribute('data-fbt-idx') || '0', 10);
        const toggle = () => {
          if (selected.has(idx)) {
            selected.delete(idx);
            card.classList.remove('selected');
            card.querySelector('.fbt-check')?.setAttribute('aria-checked', 'false');
          } else {
            selected.add(idx);
            card.classList.add('selected');
            card.querySelector('.fbt-check')?.setAttribute('aria-checked', 'true');
          }
          recalc();
        };
        card.addEventListener('click', (e) => {
          // Don't toggle when clicking a link inside (none in this layout, but defensive)
          if ((e.target instanceof Element) && e.target.closest('a')) return;
          toggle();
        });
        card.addEventListener('keydown', (e) => {
          if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); }
        });
        card.setAttribute('tabindex', '0');
      });

      // Wire add-bundle button
      sec.querySelector('[data-fbt-add]')?.addEventListener('click', () => {
        Array.from(selected).forEach((i) => {
          const it = items[i];
          cartAdd({ sku: it.sku, name: it.name, price: parseFloat(it.price), qty: 1 });
        });
        openCart();
      });

      recalc();
    }
  }

  /* ===== PDP reviews section — built from JSON data block ===== */
  const pdpReviewsData = document.getElementById('pdpReviewsData');
  if (pdpReviewsData) {
    /** @type {{average:number,total:number,distribution:Record<string,number>,reviews:Array<{stars:number,title:string,body:string,author:string,location?:string,date:string,helpful:number,verified?:boolean}>}} */
    let data;
    try {
      data = JSON.parse(pdpReviewsData.textContent || '{}');
    } catch (err) {
      data = { average: 0, total: 0, distribution: {}, reviews: [] };
    }
    const stars = (n) => '&#9733;'.repeat(Math.round(n)) + '&#9734;'.repeat(5 - Math.round(n));
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const buildBars = () => {
      const total = Math.max(1, data.total || 0);
      return ['5','4','3','2','1'].map((tier) => {
        const count = data.distribution[tier] || 0;
        const pct = (count / total) * 100;
        return `
          <div class="pdp-reviews-bar-row">
            <span class="pdp-reviews-bar-label">${tier} <span aria-hidden="true">&#9733;</span></span>
            <div class="pdp-reviews-bar-track" role="img" aria-label="${count} ${tier}-star reviews">
              <div class="pdp-reviews-bar-fill" style="width: ${pct.toFixed(1)}%"></div>
            </div>
            <span class="pdp-reviews-bar-count">${count}</span>
          </div>`;
      }).join('');
    };

    const buildTabs = () => {
      return ['all','5','4','3','2','1'].map((tier) => {
        const count = tier === 'all' ? data.total : (data.distribution[tier] || 0);
        const label = tier === 'all' ? 'All' : `${tier} ★`;
        const isActive = tier === 'all' ? 'active' : '';
        return `<button class="pdp-reviews-tab ${isActive}" type="button" data-review-filter="${tier}">${label} <span class="pdp-reviews-tab-count">(${count})</span></button>`;
      }).join('');
    };

    const buildReview = (r) => `
      <li class="pdp-review" data-review-stars="${r.stars}">
        <div class="pdp-review-head">
          <span class="pdp-review-stars" aria-hidden="true">${stars(r.stars)}</span>
          <span class="pdp-review-date">${esc(r.date)}</span>
        </div>
        <h4 class="pdp-review-title">${esc(r.title)}</h4>
        <p class="pdp-review-body">${esc(r.body)}</p>
        <div class="pdp-review-foot">
          <span class="pdp-review-attrib"><strong>${esc(r.author)}</strong>${r.location ? ' &middot; ' + esc(r.location) : ''}${r.verified ? ' &middot; <span style="color: var(--accent-bright);">Verified purchase</span>' : ''}</span>
          <button class="pdp-review-helpful" type="button" data-helpful-base="${r.helpful}">
            <svg width="12" height="12" aria-hidden="true"><use href="#i-arrow"/></svg>
            Helpful <span data-helpful-count>(${r.helpful})</span>
          </button>
        </div>
      </li>`;

    const section = document.createElement('section');
    section.className = 'pdp-detail-section';
    section.innerHTML = `
      <div class="wrap">
        <div class="kicker accent">Reviews &amp; ratings</div>
        <h2 class="pdp-detail-h2">What customers are saying.</h2>
        <div class="pdp-reviews-summary">
          <div class="pdp-reviews-avg">
            <span class="pdp-reviews-avg-num">${data.average.toFixed(1)}</span>
            <span class="pdp-reviews-avg-stars" aria-hidden="true">${stars(data.average)}</span>
            <span class="pdp-reviews-avg-count">${data.total} ratings</span>
          </div>
          <div class="pdp-reviews-bars">${buildBars()}</div>
        </div>
        <div class="pdp-reviews-tabs" role="tablist" aria-label="Filter reviews by rating">${buildTabs()}</div>
        <ul class="pdp-reviews-list" data-pdp-reviews-list role="list">
          ${data.reviews.map(buildReview).join('')}
        </ul>
        <div class="pdp-write-review">
          <p class="pdp-write-review-text"><strong>Bought this part?</strong> Tell other riders how it held up.</p>
          <a class="btn btn-outline-ink" href="contact.html">Write a review</a>
        </div>
      </div>
    `;

    // Insert before the last related-products section. If there's no related grid,
    // append before the global contact-CTA (last .section.bg-deep).
    const relatedSection = document.querySelector('.related-grid');
    const insertBefore = relatedSection ? relatedSection.closest('section') : null;
    if (insertBefore && insertBefore.parentNode) {
      insertBefore.parentNode.insertBefore(section, insertBefore);
    } else {
      const main = document.querySelector('main');
      if (main) main.appendChild(section);
    }

    // Wire tab filtering
    const list = section.querySelector('[data-pdp-reviews-list]');
    section.querySelectorAll('[data-review-filter]').forEach((tab) => {
      tab.addEventListener('click', () => {
        section.querySelectorAll('[data-review-filter]').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        const filter = tab.getAttribute('data-review-filter') || 'all';
        if (!list) return;
        list.querySelectorAll('.pdp-review').forEach((li) => {
          if (!(li instanceof HTMLElement)) return;
          const s = li.getAttribute('data-review-stars');
          li.style.display = (filter === 'all' || s === filter) ? '' : 'none';
        });
      });
    });

    // Wire "Helpful" buttons — toggle active state and bump count
    section.querySelectorAll('.pdp-review-helpful').forEach((btn) => {
      btn.addEventListener('click', () => {
        const countEl = btn.querySelector('[data-helpful-count]');
        const base = parseInt(btn.getAttribute('data-helpful-base') || '0', 10);
        if (btn.classList.contains('active')) {
          btn.classList.remove('active');
          if (countEl) countEl.textContent = `(${base})`;
        } else {
          btn.classList.add('active');
          if (countEl) countEl.textContent = `(${base + 1})`;
        }
      });
    });
  }

  /* ===== PDP image click-to-zoom (uses gallery lightbox styling) ===== */
  const pdpMainPhoto = document.querySelector('.pdp-photo-main');
  const pdpMainImg = document.getElementById('pdpMain');
  if (pdpMainPhoto && pdpMainImg instanceof HTMLImageElement) {
    const pdpThumbs = Array.from(document.querySelectorAll('.pdp-thumb img'));
    // Build a slim lightbox for PDP (separate from gallery's)
    const lb = document.createElement('div');
    lb.className = 'gx-lightbox pdp-lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Product image viewer');
    lb.innerHTML = `
      <div class="gx-stage">
        <button class="gx-close" type="button" aria-label="Close zoom">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg>
        </button>
        <img class="gx-img" src="" alt="" />
      </div>
      <div class="gx-cap">
        <div class="gx-cap-meta">
          <span class="gx-cap-eyebrow">Product image</span>
          <h2 class="gx-cap-title"></h2>
        </div>
      </div>
    `;
    document.body.appendChild(lb);
    const lbImg = lb.querySelector('.gx-img');
    const lbTitle = lb.querySelector('.gx-cap-title');

    const openZoom = () => {
      if (lbImg instanceof HTMLImageElement) {
        lbImg.src = pdpMainImg.src;
        lbImg.style.transform = pdpMainImg.style.transform || '';
        lbImg.alt = pdpMainImg.alt;
      }
      if (lbTitle) {
        const titleSrc = document.querySelector('.pdp-h1');
        lbTitle.textContent = titleSrc ? (titleSrc.textContent || '') : '';
      }
      lb.classList.add('open');
      document.body.classList.add('cart-open');
    };
    const closeZoom = () => {
      lb.classList.remove('open');
      document.body.classList.remove('cart-open');
    };

    pdpMainPhoto.addEventListener('click', (e) => {
      // Don't open if user clicked the tier-tag (avoid swallowing the click on labels)
      if ((e.target instanceof Element) && e.target.closest('.pdc-tier-tag')) return;
      openZoom();
    });
    pdpMainPhoto.setAttribute('tabindex', '0');
    pdpMainPhoto.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openZoom(); }
    });
    lb.querySelector('.gx-close')?.addEventListener('click', closeZoom);
    lb.addEventListener('click', (e) => {
      if (e.target === lb || (e.target instanceof Element && e.target.classList.contains('gx-stage'))) closeZoom();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lb.classList.contains('open')) closeZoom();
    });
  }

  /* ===== PDP sticky add-to-cart bar — appears when info column scrolls out of view ===== */
  const pdpInfoBlock = document.querySelector('.pdp-info');
  const pdpCartBtn = document.querySelector('.pdp-cart-btn');
  if (pdpInfoBlock && pdpCartBtn && 'IntersectionObserver' in window) {
    const sku = pdpCartBtn.getAttribute('data-sku') || '';
    const name = pdpCartBtn.getAttribute('data-name') || '';
    const price = pdpCartBtn.getAttribute('data-price') || '0';
    const [dollars, cents = '00'] = price.split('.');
    const bar = document.createElement('div');
    bar.className = 'pdp-sticky';
    bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = `
      <div class="wrap pdp-sticky-inner">
        <div class="pdp-sticky-info">
          <span class="pdp-sticky-name">${name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>
          <span class="pdp-sticky-sku">SKU ${sku.replace(/&/g, '&amp;')}</span>
        </div>
        <span class="pdp-sticky-price">$${dollars}.<span class="cents">${cents}</span></span>
        <div class="pdp-sticky-qty" role="group" aria-label="Quantity">
          <button class="pdp-sticky-step" type="button" aria-label="Decrease quantity" data-pdp-sticky-step="-1">&minus;</button>
          <input class="pdp-sticky-qty-input" type="number" min="1" max="20" value="1" aria-label="Quantity" />
          <button class="pdp-sticky-step" type="button" aria-label="Increase quantity" data-pdp-sticky-step="1">&#43;</button>
        </div>
        <button class="btn btn-primary pdp-sticky-cart pdp-qty-row" type="button" data-add-to-cart data-sku="${sku.replace(/"/g, '&quot;')}" data-name="${name.replace(/"/g, '&quot;')}" data-price="${price}">Add to cart</button>
      </div>
    `;
    document.body.appendChild(bar);

    // Wire the bar's qty stepper
    const barInput = bar.querySelector('.pdp-sticky-qty-input');
    bar.querySelectorAll('[data-pdp-sticky-step]').forEach((stepBtn) => {
      stepBtn.addEventListener('click', () => {
        if (!(barInput instanceof HTMLInputElement)) return;
        const step = parseInt(stepBtn.getAttribute('data-pdp-sticky-step') || '0', 10);
        const next = Math.max(1, Math.min(20, (parseInt(barInput.value, 10) || 1) + step));
        barInput.value = String(next);
      });
    });

    // The cart bar's Add to cart needs to use its own qty — patch via a wrapping click handler
    // The global add-to-cart click handler only reads qty from .pdp-qty-row's stepper input.
    // We re-use that selector by adding `.pdp-qty-row` to the sticky cart button so its qty input is picked up.
    // Done above by adding the class on the button. But the input lives in a sibling, not parent.
    // So we override here:
    const stickyCart = bar.querySelector('.pdp-sticky-cart');
    if (stickyCart) {
      stickyCart.addEventListener('click', (e) => {
        // The global click handler will fire too; we intercept to inject the right qty.
        // To avoid double-add, we stop here and call cartAdd directly using closure values.
        e.stopImmediatePropagation();
        e.preventDefault();
        const q = barInput instanceof HTMLInputElement ? Math.max(1, parseInt(barInput.value, 10) || 1) : 1;
        cartAdd({ sku, name, price: parseFloat(price), qty: q });
        openCart();
      });
    }

    // Show the bar when the primary buy block scrolls off-screen
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          bar.classList.remove('visible');
          bar.setAttribute('aria-hidden', 'true');
        } else {
          bar.classList.add('visible');
          bar.setAttribute('aria-hidden', 'false');
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -40px 0px' });
    io.observe(pdpInfoBlock);
  }

  /* ===== PDP: thumbnail switcher + qty stepper ===== */
  const pdpMain = document.getElementById('pdpMain');
  const pdpThumbs = document.querySelectorAll('.pdp-thumb');
  if (pdpMain && pdpThumbs.length) {
    pdpThumbs.forEach((thumb) => {
      thumb.addEventListener('click', () => {
        pdpThumbs.forEach((t) => {
          t.classList.remove('active');
          t.setAttribute('aria-pressed', 'false');
        });
        thumb.classList.add('active');
        thumb.setAttribute('aria-pressed', 'true');
        const img = thumb.querySelector('img');
        if (img) {
          pdpMain.src = img.src;
          // copy the transform from the thumbnail so the main preview matches angle
          pdpMain.style.transform = img.style.transform || '';
        }
      });
    });
  }

  document.querySelectorAll('.pdp-stepper').forEach((stepper) => {
    const input = stepper.querySelector('.pdp-qty-input');
    if (!input) return;
    stepper.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = parseInt(btn.getAttribute('data-step') || '0', 10);
        const min = parseInt(input.getAttribute('min') || '1', 10);
        const max = parseInt(input.getAttribute('max') || '99', 10);
        const next = Math.max(min, Math.min(max, (parseInt(input.value, 10) || min) + step));
        input.value = String(next);
      });
    });
  });

  /* ============================================================
     Cart engine (localStorage-backed)
     ============================================================ */
  const CART_KEY = 'durablue.cart.v1';

  /**
   * @typedef {Object} CartLine
   * @property {string} sku
   * @property {string} name
   * @property {number} price       unit price in dollars
   * @property {number} qty
   * @property {string} addedAt     ISO timestamp
   */

  /** @returns {CartLine[]} */
  const cartRead = () => {
    try {
      const raw = window.localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  };

  /** @param {CartLine[]} lines */
  const cartWrite = (lines) => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(lines));
    } catch (err) {
      // localStorage may be disabled — drawer still works in-memory for this session
    }
    cartRender();
  };

  /**
   * @param {{sku: string, name: string, price: number, qty?: number}} item
   */
  const cartAdd = (item) => {
    const lines = cartRead();
    const existing = lines.find((l) => l.sku === item.sku);
    if (existing) {
      existing.qty = Math.min(99, existing.qty + (item.qty || 1));
    } else {
      lines.push({
        sku: item.sku,
        name: item.name,
        price: item.price,
        qty: Math.max(1, item.qty || 1),
        addedAt: new Date().toISOString()
      });
    }
    cartWrite(lines);
  };

  /** @param {string} sku */
  const cartRemove = (sku) => {
    const lines = cartRead().filter((l) => l.sku !== sku);
    cartWrite(lines);
  };

  /**
   * @param {string} sku
   * @param {number} qty
   */
  const cartSetQty = (sku, qty) => {
    const lines = cartRead();
    const line = lines.find((l) => l.sku === sku);
    if (!line) return;
    line.qty = Math.max(1, Math.min(99, qty));
    cartWrite(lines);
  };

  const cartClear = () => cartWrite([]);

  /** @param {number} n */
  const formatMoney = (n) => '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  const cartRender = () => {
    const lines = cartRead();
    const totalQty = lines.reduce((s, l) => s + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);

    // Header cart badge
    document.querySelectorAll('[data-cart-badge]').forEach((el) => {
      if (totalQty > 0) {
        el.textContent = String(totalQty);
        el.removeAttribute('hidden');
      } else {
        el.textContent = '';
        el.setAttribute('hidden', '');
      }
    });

    // Cart button aria-label
    document.querySelectorAll('[data-cart-trigger]').forEach((btn) => {
      btn.setAttribute('aria-label', totalQty === 0 ? 'Cart, empty' : `Cart, ${totalQty} item${totalQty === 1 ? '' : 's'}`);
    });

    // Drawer contents
    const lineHost = document.querySelector('[data-cart-lines]');
    const emptyHost = document.querySelector('[data-cart-empty]');
    const subtotalEl = document.querySelector('[data-cart-subtotal]');
    const checkoutBtn = document.querySelector('[data-cart-checkout]');
    if (!lineHost) return;

    if (lines.length === 0) {
      lineHost.innerHTML = '';
      if (emptyHost) emptyHost.removeAttribute('hidden');
      if (subtotalEl) subtotalEl.textContent = formatMoney(0);
      if (checkoutBtn) checkoutBtn.setAttribute('aria-disabled', 'true');
      return;
    }

    if (emptyHost) emptyHost.setAttribute('hidden', '');
    if (checkoutBtn) checkoutBtn.removeAttribute('aria-disabled');

    lineHost.innerHTML = lines.map((l) => {
      const escName = l.name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const escSku = l.sku.replace(/&/g, '&amp;');
      const lineTotal = l.qty * l.price;
      return `
      <li class="cart-line" data-sku="${escSku}">
        <div class="cart-line-photo" aria-hidden="true">
          <svg width="22" height="22"><use href="#i-cart"/></svg>
        </div>
        <div class="cart-line-body">
          <div class="cart-line-name">${escName}</div>
          <div class="cart-line-sku">${escSku}</div>
          <div class="cart-line-row">
            <div class="cart-stepper">
              <button class="cart-step-btn" type="button" data-cart-decr="${escSku}" aria-label="Decrease quantity">&minus;</button>
              <span class="cart-qty" aria-live="polite">${l.qty}</span>
              <button class="cart-step-btn" type="button" data-cart-incr="${escSku}" aria-label="Increase quantity">&#43;</button>
            </div>
            <span class="cart-line-price">${formatMoney(lineTotal)}</span>
          </div>
        </div>
        <button class="cart-line-remove" type="button" data-cart-remove="${escSku}" aria-label="Remove ${escName} from cart">
          <svg width="14" height="14" aria-hidden="true"><use href="#i-close"/></svg>
        </button>
      </li>`;
    }).join('');

    if (subtotalEl) subtotalEl.textContent = formatMoney(subtotal);

    // Free-shipping progress
    const FREE_SHIP_THRESHOLD = 200;
    const progWrap = document.querySelector('[data-cart-ship-progress]');
    const progMsg = document.querySelector('[data-cart-ship-msg]');
    const progFill = document.querySelector('[data-cart-ship-fill]');
    if (progWrap && progMsg && progFill) {
      if (lines.length === 0) {
        progWrap.setAttribute('hidden', '');
      } else {
        progWrap.removeAttribute('hidden');
        const pct = Math.min(100, (subtotal / FREE_SHIP_THRESHOLD) * 100);
        if (progFill instanceof HTMLElement) progFill.style.width = pct.toFixed(1) + '%';
        if (subtotal >= FREE_SHIP_THRESHOLD) {
          progMsg.innerHTML = '<span class="cart-ship-unlocked">&#10003; Free U.S. shipping unlocked.</span>';
          progFill.classList.add('unlocked');
        } else {
          const left = FREE_SHIP_THRESHOLD - subtotal;
          progMsg.innerHTML = 'Spend <strong>' + formatMoney(left) + '</strong> more for free U.S. shipping.';
          progFill.classList.remove('unlocked');
        }
      }
    }
  };

  /* ===== Cart drawer open / close ===== */
  const cartDrawer = document.getElementById('cartDrawer');
  const cartCloseBtn = document.getElementById('cartCloseBtn');

  const openCart = () => {
    if (!cartDrawer) return;
    cartDrawer.classList.add('open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('cart-open');
    requestAnimationFrame(() => {
      const focusTarget = cartDrawer.querySelector('#cartCloseBtn');
      if (focusTarget && typeof focusTarget.focus === 'function') focusTarget.focus();
    });
  };

  const closeCart = () => {
    if (!cartDrawer) return;
    cartDrawer.classList.remove('open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cart-open');
  };

  if (cartDrawer && cartCloseBtn) {
    cartCloseBtn.addEventListener('click', closeCart);
    cartDrawer.addEventListener('click', (e) => {
      if (e.target === cartDrawer || (e.target instanceof Element && e.target.hasAttribute('data-cart-scrim'))) closeCart();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && cartDrawer.classList.contains('open')) closeCart();
    });
  }

  /* ===== Wire add-to-cart, drawer triggers, line steppers, remove ===== */
  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const addBtn = e.target.closest('[data-add-to-cart]');
    if (addBtn) {
      e.preventDefault();
      const sku = addBtn.getAttribute('data-sku') || '';
      const name = addBtn.getAttribute('data-name') || '';
      const price = parseFloat(addBtn.getAttribute('data-price') || '0');
      if (!sku || !name) return;
      // Pick up qty from a sibling PDP stepper if there is one
      let qty = 1;
      const stepperWrap = addBtn.closest('.pdp-qty-row');
      if (stepperWrap) {
        const qInput = stepperWrap.querySelector('.pdp-qty-input');
        if (qInput && qInput instanceof HTMLInputElement) {
          qty = Math.max(1, parseInt(qInput.value, 10) || 1);
        }
      }
      cartAdd({ sku, name, price, qty });
      openCart();
      return;
    }
    if (e.target.closest('[data-cart-trigger]')) {
      e.preventDefault();
      openCart();
      return;
    }
    const incr = e.target.closest('[data-cart-incr]');
    if (incr) {
      const sku = incr.getAttribute('data-cart-incr') || '';
      const line = cartRead().find((l) => l.sku === sku);
      if (line) cartSetQty(sku, line.qty + 1);
      return;
    }
    const decr = e.target.closest('[data-cart-decr]');
    if (decr) {
      const sku = decr.getAttribute('data-cart-decr') || '';
      const line = cartRead().find((l) => l.sku === sku);
      if (line) {
        if (line.qty <= 1) cartRemove(sku);
        else cartSetQty(sku, line.qty - 1);
      }
      return;
    }
    const rm = e.target.closest('[data-cart-remove]');
    if (rm) {
      const sku = rm.getAttribute('data-cart-remove') || '';
      cartRemove(sku);
      return;
    }
    if (e.target.closest('[data-cart-clear]')) {
      e.preventDefault();
      cartClear();
      return;
    }
    if (e.target.closest('[data-cart-checkout]')) {
      const btn = e.target.closest('[data-cart-checkout]');
      if (btn && btn.getAttribute('aria-disabled') === 'true') {
        e.preventDefault();
        return;
      }
    }
  });

  // Initial render — populate badge + drawer contents from saved cart
  cartRender();

  /* ===== Dealer locator search ===== */
  const dealerSearchForm = document.getElementById('dealerSearchForm');
  if (dealerSearchForm) {
    const zipInput = document.getElementById('dZip');
    const radiusSelect = document.getElementById('dRadius');
    const resultEl = document.getElementById('dealerResult');
    const resetBtn = document.getElementById('dealerReset');
    const groupHeaders = document.querySelectorAll('.dealer-group-h');
    const cards = document.querySelectorAll('.dealer-card');

    // Region zip ranges (rough). Used for fake "near you" distance scoring.
    /** @type {Record<string,{zip:number,name:string}>} */
    const REGIONS = {
      'CA': { zip: 90, name: 'California' },
      'OR': { zip: 97, name: 'Oregon' },
      'WA': { zip: 98, name: 'Washington' },
      'NV': { zip: 89, name: 'Nevada' },
      'AZ': { zip: 85, name: 'Arizona' },
      'UT': { zip: 84, name: 'Utah' },
      'CO': { zip: 80, name: 'Colorado' },
      'TX': { zip: 75, name: 'Texas' },
      'WI': { zip: 53, name: 'Wisconsin' },
      'MN': { zip: 55, name: 'Minnesota' },
      'MI': { zip: 49, name: 'Michigan' },
      'NY': { zip: 10, name: 'New York' },
      'MA': { zip: 2,  name: 'Massachusetts' },
      'NJ': { zip: 8,  name: 'New Jersey' },
      'FL': { zip: 33, name: 'Florida' },
      'IL': { zip: 60, name: 'Illinois' },
      'OH': { zip: 44, name: 'Ohio' }
    };

    const stateNames = Object.entries(REGIONS).reduce((acc, [k, v]) => {
      acc[v.name.toLowerCase()] = v.zip;
      acc[k.toLowerCase()] = v.zip;
      return acc;
    }, /** @type {Record<string,number>} */ ({}));

    /**
     * Roughly score a dealer's proximity to a query (lower = closer).
     * Pure heuristic for prototype use.
     * @param {string} dealerMeta — e.g. "Janesville, WI 53545"
     * @param {string} query — user input
     * @returns {number} fake-distance score, or -1 if non-match
     */
    const dealerScore = (dealerMeta, query) => {
      const q = query.trim().toLowerCase();
      if (!q) return 0;
      const meta = dealerMeta.toLowerCase();
      // Direct substring (city / state name match)
      if (meta.indexOf(q) !== -1) return 5;
      // Zip prefix match (user zip 47403 → dealer zip 47XXX)
      const userZip = q.match(/\d{5}/)?.[0];
      const dealerZip = dealerMeta.match(/\d{5}/)?.[0];
      if (userZip && dealerZip) {
        const prefix = (userZip.slice(0, 1) === dealerZip.slice(0, 1)) ? 1 : 0;
        const prefix2 = (userZip.slice(0, 2) === dealerZip.slice(0, 2)) ? 1 : 0;
        if (prefix2) return 10;  // same 2-digit prefix — close
        if (prefix) return 100;  // same first digit — same region
        const diff = Math.abs(parseInt(userZip.slice(0, 2), 10) - parseInt(dealerZip.slice(0, 2), 10));
        return diff * 30;        // approximate "miles" via zip-prefix delta
      }
      // State name in query maps to zip prefix
      for (const [name, zip] of Object.entries(stateNames)) {
        if (q.indexOf(name) !== -1) {
          if (dealerZip) {
            const dealerZipNum = parseInt(dealerZip.slice(0, 2), 10);
            if (dealerZipNum === zip) return 10;
            return Math.abs(dealerZipNum - zip) * 30;
          }
        }
      }
      return -1;
    };

    const applyDealerFilter = (query, radiusMiles) => {
      const groups = new Map();
      let totalShown = 0;
      cards.forEach((card) => {
        if (!(card instanceof HTMLElement)) return;
        const meta = card.querySelector('.dealer-meta');
        const text = meta ? (meta.textContent || '') : '';
        const score = dealerScore(text, query);
        const radius = radiusMiles === 'any' ? Number.POSITIVE_INFINITY : parseInt(radiusMiles, 10);
        const visible = !query.trim() || (score >= 0 && score <= radius);
        card.style.display = visible ? '' : 'none';
        if (visible) {
          totalShown++;
          // Track which group this card belongs to (look up to nearest h2)
          const groupH = card.closest('.dealer-list')?.previousElementSibling;
          if (groupH instanceof HTMLElement) groups.set(groupH, (groups.get(groupH) || 0) + 1);
        }
      });
      // Hide group headers when they have no visible cards
      groupHeaders.forEach((h) => {
        if (!(h instanceof HTMLElement)) return;
        h.style.display = groups.has(h) ? '' : 'none';
      });
      // Also hide empty dealer-list containers
      document.querySelectorAll('.dealer-list').forEach((list) => {
        if (!(list instanceof HTMLElement)) return;
        const hasVisible = Array.from(list.querySelectorAll('.dealer-card')).some((c) => c instanceof HTMLElement && c.style.display !== 'none');
        list.style.display = hasVisible ? '' : 'none';
      });
      return totalShown;
    };

    const showResult = (count, query, radius) => {
      if (!resultEl || !resetBtn) return;
      if (!query.trim()) {
        resultEl.setAttribute('hidden', '');
        resetBtn.setAttribute('hidden', '');
        return;
      }
      resultEl.removeAttribute('hidden');
      resetBtn.removeAttribute('hidden');
      const safeQ = query.replace(/[<>&"]/g, '');
      if (count === 0) {
        resultEl.innerHTML = `<strong>No dealers found</strong> for &ldquo;${safeQ}&rdquo;. Try a different radius or call <a href="tel:+18556955330">(855) 695-5330</a>.`;
      } else {
        const within = radius === 'any' ? 'matching' : `within ${radius} miles of`;
        resultEl.innerHTML = `<strong>${count} dealer${count === 1 ? '' : 's'}</strong> ${within} &ldquo;${safeQ}&rdquo;.`;
      }
    };

    dealerSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!(zipInput instanceof HTMLInputElement) || !(radiusSelect instanceof HTMLSelectElement)) return;
      const q = zipInput.value;
      const r = radiusSelect.value;
      const count = applyDealerFilter(q, r);
      showResult(count, q, r);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (zipInput instanceof HTMLInputElement) zipInput.value = '';
        applyDealerFilter('', 'any');
        if (resultEl) resultEl.setAttribute('hidden', '');
        resetBtn.setAttribute('hidden', '');
      });
    }
  }

  /* ===== Gallery lightbox ===== */
  const galleryGrid = document.querySelector('.gallery-grid');
  if (galleryGrid) {
    const tiles = Array.from(galleryGrid.querySelectorAll('.gallery-tile'));
    if (tiles.length > 0) {
      // Build the lightbox skeleton (only once)
      const lb = document.createElement('div');
      lb.className = 'gx-lightbox';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Gallery image viewer');
      lb.innerHTML = `
        <div class="gx-stage">
          <button class="gx-prev" type="button" aria-label="Previous image">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <img class="gx-img" src="" alt="" />
          <button class="gx-next" type="button" aria-label="Next image">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button class="gx-close" type="button" aria-label="Close gallery">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div class="gx-cap">
          <div class="gx-cap-meta">
            <span class="gx-cap-eyebrow"></span>
            <h2 class="gx-cap-title"></h2>
          </div>
          <span class="gx-counter"></span>
        </div>
      `;
      document.body.appendChild(lb);

      const imgEl = lb.querySelector('.gx-img');
      const eyebrowEl = lb.querySelector('.gx-cap-eyebrow');
      const titleEl = lb.querySelector('.gx-cap-title');
      const counterEl = lb.querySelector('.gx-counter');
      let activeIdx = 0;

      const show = (i) => {
        activeIdx = ((i % tiles.length) + tiles.length) % tiles.length;
        const tile = tiles[activeIdx];
        const img = tile.querySelector('img');
        const eyebrow = tile.querySelector('.gallery-meta');
        const title = tile.querySelector('.gallery-title');
        if (img instanceof HTMLImageElement && imgEl instanceof HTMLImageElement) {
          imgEl.src = img.src;
          imgEl.alt = img.alt || '';
        }
        if (eyebrowEl) eyebrowEl.textContent = eyebrow ? (eyebrow.textContent || '') : '';
        if (titleEl) titleEl.textContent = title ? (title.textContent || '') : '';
        if (counterEl) counterEl.textContent = `${activeIdx + 1} / ${tiles.length}`;
      };
      const openLb = (i) => {
        show(i);
        lb.classList.add('open');
        document.body.classList.add('cart-open');
      };
      const closeLb = () => {
        lb.classList.remove('open');
        document.body.classList.remove('cart-open');
      };

      tiles.forEach((tile, i) => {
        tile.addEventListener('click', (e) => {
          if ((e.target instanceof Element) && e.target.closest('a')) return;
          openLb(i);
        });
        tile.setAttribute('tabindex', '0');
        tile.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(i); }
        });
      });

      lb.querySelector('.gx-close')?.addEventListener('click', closeLb);
      lb.querySelector('.gx-prev')?.addEventListener('click', () => show(activeIdx - 1));
      lb.querySelector('.gx-next')?.addEventListener('click', () => show(activeIdx + 1));
      lb.addEventListener('click', (e) => {
        if (e.target === lb || (e.target instanceof Element && e.target.classList.contains('gx-stage'))) {
          closeLb();
        }
      });
      document.addEventListener('keydown', (e) => {
        if (!lb.classList.contains('open')) return;
        if (e.key === 'Escape') closeLb();
        else if (e.key === 'ArrowLeft') show(activeIdx - 1);
        else if (e.key === 'ArrowRight') show(activeIdx + 1);
      });
    }
  }

  /* ===== Track order: reveal demo timeline on submit ===== */
  const trackForm = document.getElementById('trackForm');
  const trackResult = document.getElementById('trackResult');
  const trackOrderNum = document.getElementById('trackOrderNum');
  if (trackForm && trackResult) {
    trackForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const orderField = document.getElementById('trkOrder');
      const emailField = document.getElementById('trkEmail');
      if (orderField instanceof HTMLInputElement && !orderField.value) { orderField.focus(); return; }
      if (emailField instanceof HTMLInputElement && !emailField.value) { emailField.focus(); return; }
      if (trackOrderNum && orderField instanceof HTMLInputElement && orderField.value) {
        trackOrderNum.textContent = orderField.value;
      }
      trackResult.removeAttribute('hidden');
      trackResult.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ===== Sign-in placeholder — no-op submit with disabled UX feedback ===== */
  const signInForm = document.getElementById('signInForm');
  if (signInForm) {
    signInForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailField = document.getElementById('siEmail');
      const passField = document.getElementById('siPassword');
      if (emailField instanceof HTMLInputElement && !emailField.value) { emailField.focus(); return; }
      if (passField instanceof HTMLInputElement && !passField.value) { passField.focus(); return; }
      const submit = signInForm.querySelector('button[type="submit"]');
      if (submit instanceof HTMLButtonElement) {
        submit.textContent = 'Sign-in is a prototype – call (855) 695-5330';
        submit.disabled = true;
        submit.style.opacity = '0.7';
      }
    });
  }

  /* ============================================================
     Product index — used for header search autocomplete.
     Sourced from the same SKUs that appear on category pages.
     Each entry's href points to a PDP when one exists, else
     to the corresponding category page.
     ============================================================ */
  const PRODUCT_INDEX = [
    // Axles
    { sku: '20-2168ex', name: 'Can-Am DS450 X-33 Axle', make: 'Can-Am', tier: 'X-33', price: '1070.00', href: 'product-axle-20-2168ex.html', category: 'Axles' },
    { sku: '20-1137',   name: "Arctic Cat dvx400 '04-08 Heavy Duty Axle", make: 'Arctic Cat', tier: 'Heavy Duty', price: '686.00', href: 'axles.html', category: 'Axles' },
    { sku: '20-1137sp', name: "Arctic Cat dvx400 '04-08 Eliminator Axle", make: 'Arctic Cat', tier: 'Eliminator', price: '790.00', href: 'axles.html', category: 'Axles' },
    { sku: '20-1137ex', name: "Arctic Cat dvx400 '04-08 X-33 Axle", make: 'Arctic Cat', tier: 'X-33', price: '961.00', href: 'axles.html', category: 'Axles' },
    { sku: '20-1168p',  name: "Can-Am DS450 '08-15 Eliminator Axle", make: 'Can-Am', tier: 'Eliminator', price: '764.00', href: 'axles.html', category: 'Axles' },
    { sku: '20-1115sp', name: 'Honda ATC200X / ATC250R Eliminator Axle', make: 'Honda', tier: 'Eliminator', price: '793.00', href: 'axles.html', category: 'Axles' },
    { sku: '20-1151sp', name: 'Honda TRX250R / 86-89 Eliminator Axle', make: 'Honda', tier: 'Eliminator', price: '764.00', href: 'axles.html', category: 'Axles' },
    // Suspension
    { sku: '20-1700',   name: 'Universal A-arm Anti-Roll Sway Bar Kit', make: 'Universal A-arm', tier: 'Anti-roll bar', price: '665.00', href: 'product-suspension-20-1700.html', category: 'Suspension' },
    { sku: '20-1700a',  name: 'Honda TRX450R Anti-Roll Sway Bar Kit', make: 'Honda', tier: 'Anti-roll bar', price: '665.00', href: 'suspension.html', category: 'Suspension' },
    { sku: '20-1700r',  name: 'Yamaha Raptor 700 Anti-Roll Sway Bar Kit', make: 'Yamaha', tier: 'Anti-roll bar', price: '665.00', href: 'suspension.html', category: 'Suspension' },
    { sku: '20-1700s',  name: 'Suzuki LT-R450 Anti-Roll Sway Bar Kit', make: 'Suzuki', tier: 'Anti-roll bar', price: '665.00', href: 'suspension.html', category: 'Suspension' },
    { sku: '20-1008',   name: 'Honda TRX450R Front Lowering Kit', make: 'Honda', tier: 'Lowering kit', price: '154.00', href: 'suspension.html', category: 'Suspension' },
    { sku: 'das-9h',    name: 'Honda TRX450R Rear Lowering Kit', make: 'Honda', tier: 'Lowering kit', price: '205.00', href: 'suspension.html', category: 'Suspension' },
    { sku: '20-1007',   name: "Arctic Cat dvx400 '04-07 Front Lowering Kit", make: 'Arctic Cat', tier: 'Lowering kit', price: '154.00', href: 'suspension.html', category: 'Suspension' },
    // Wheel components
    { sku: '20-1331',   name: 'Honda ATC250R / 350X / TRX250R Standard Hubs', make: 'Honda', tier: 'Standard', price: '294.00', href: 'product-hubs-20-1331.html', category: 'Wheel components' },
    { sku: '20-1033b',  name: 'Honda X-33 Billet Rear Wheel Hubs', make: 'Honda', tier: 'X-33', price: '438.00', href: 'wheel-components.html', category: 'Wheel components' },
    { sku: '20-1033bc', name: 'Can-Am X-33 Billet Rear Wheel Hubs', make: 'Can-Am', tier: 'X-33', price: '438.00', href: 'wheel-components.html', category: 'Wheel components' },
    { sku: '20-1331x',  name: 'Honda ATC250R / 350X / TRX250R Extended Hubs', make: 'Honda', tier: 'Extended', price: '317.00', href: 'wheel-components.html', category: 'Wheel components' },
    { sku: '20-1880',   name: 'Aluminum Lug Nuts (silver)', make: 'Universal', tier: 'Lug nuts', price: '96.00', href: 'wheel-components.html', category: 'Wheel components' },
    { sku: '20-1880bl', name: 'Aluminum Lug Nuts (blue anodized)', make: 'Universal', tier: 'Lug nuts', price: '96.00', href: 'wheel-components.html', category: 'Wheel components' },
    { sku: '20-1821',   name: 'Front Spindle Nuts — pair (silver)', make: 'Universal', tier: 'Spindle', price: '79.00', href: 'wheel-components.html', category: 'Wheel components' },
    // Spacers
    { sku: '4110p',     name: 'EZ Composite Wheel Spacers (4/110)', make: '4/110 bolt', tier: 'EZ Composite', price: '159.00', href: 'product-spacers-4110p.html', category: 'Spacers' },
    { sku: '4110',      name: 'EZ Composite Wheel Spacers (4/110)', make: '4/110 bolt', tier: 'EZ Composite', price: '159.00', href: 'spacers-accessories.html', category: 'Spacers' },
    { sku: 'utv4110h',  name: 'EZ Aluminum Wheel Spacers (UTV 4/110)', make: 'UTV 4/110', tier: 'EZ Aluminum', price: '221.00', href: 'spacers-accessories.html', category: 'Spacers' },
    { sku: 'utv4137',   name: 'EZ Aluminum Wheel Spacers (UTV 4/137)', make: 'UTV 4/137', tier: 'EZ Aluminum', price: '221.00', href: 'spacers-accessories.html', category: 'Spacers' },
    { sku: 'utv4156',   name: 'EZ Aluminum Wheel Spacers (UTV 4/156)', make: 'UTV 4/156', tier: 'EZ Aluminum', price: '221.00', href: 'spacers-accessories.html', category: 'Spacers' }
  ];

  /* ===== Header search autocomplete dropdown ===== */
  // Local lookups — `searchInput` / `searchForm` are also `const`-declared
  // later in the file, so referencing them here would hit the TDZ and halt
  // the entire IIFE (which would break the cart and every other handler).
  const searchInputAc = document.getElementById('navSearch');
  const searchFormAc = document.getElementById('navSearchForm');
  if (searchInputAc && searchFormAc && searchInputAc instanceof HTMLInputElement) {
    // Build the suggestion dropdown DOM (lazily, attached after form)
    const sug = document.createElement('div');
    sug.className = 'nav-sug';
    sug.setAttribute('role', 'listbox');
    sug.setAttribute('aria-label', 'Search suggestions');
    sug.hidden = true;
    searchFormAc.appendChild(sug);

    const formatPriceShort = (s) => '$' + s.replace(/\.00$/, '').replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1,');

    const buildSug = (q) => {
      const ql = q.trim().toLowerCase();
      if (!ql) { sug.hidden = true; sug.innerHTML = ''; return; }
      const hits = PRODUCT_INDEX.filter((p) => {
        const hay = (p.name + ' ' + p.sku + ' ' + p.make + ' ' + p.tier + ' ' + p.category).toLowerCase();
        return hay.indexOf(ql) !== -1;
      }).slice(0, 6);
      if (hits.length === 0) {
        sug.innerHTML = `<div class="nav-sug-empty">No matches for &ldquo;${ql.replace(/[<>&"]/g, '')}&rdquo;</div>`;
        sug.hidden = false;
        return;
      }
      const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const highlight = (txt) => {
        const lower = txt.toLowerCase();
        const idx = lower.indexOf(ql);
        if (idx === -1) return esc(txt);
        return esc(txt.slice(0, idx)) + '<mark>' + esc(txt.slice(idx, idx + ql.length)) + '</mark>' + esc(txt.slice(idx + ql.length));
      };
      sug.innerHTML = hits.map((p, i) => `
        <a class="nav-sug-item" role="option" href="${p.href}" data-idx="${i}" tabindex="-1">
          <span class="nav-sug-cat">${esc(p.category)}</span>
          <span class="nav-sug-name">${highlight(p.name)}</span>
          <span class="nav-sug-meta">
            <span class="nav-sug-sku">${highlight(p.sku)}</span>
            <span class="nav-sug-price">${formatPriceShort(p.price)}</span>
          </span>
        </a>
      `).join('') + `
        <a class="nav-sug-all" href="axles.html?q=${encodeURIComponent(q)}">
          See all results <svg width="12" height="12"><use href="#i-arrow"/></svg>
        </a>
      `;
      sug.hidden = false;
    };

    let highlightedIdx = -1;
    const updateHighlight = () => {
      sug.querySelectorAll('.nav-sug-item').forEach((it, i) => {
        if (i === highlightedIdx) it.classList.add('highlighted');
        else it.classList.remove('highlighted');
      });
    };

    searchInputAc.addEventListener('input', () => {
      highlightedIdx = -1;
      buildSug(searchInputAc.value);
    });
    searchInputAc.addEventListener('focus', () => { if (searchInputAc.value) buildSug(searchInputAc.value); });
    searchInputAc.addEventListener('keydown', (e) => {
      if (sug.hidden) return;
      const items = sug.querySelectorAll('.nav-sug-item');
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        highlightedIdx = Math.min(items.length - 1, highlightedIdx + 1);
        updateHighlight();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        highlightedIdx = Math.max(0, highlightedIdx - 1);
        updateHighlight();
      } else if (e.key === 'Enter' && highlightedIdx >= 0) {
        e.preventDefault();
        const item = items[highlightedIdx];
        if (item instanceof HTMLAnchorElement) location.href = item.href;
      }
    });
    document.addEventListener('click', (e) => {
      if (sug.hidden) return;
      if (!(e.target instanceof Element)) return;
      if (e.target.closest('#navSearchForm')) return;
      sug.hidden = true;
    });
  }

  /* ===== Nav search: live filter on category pages, redirect elsewhere ===== */
  const searchForm = document.getElementById('navSearchForm');
  const searchInput = document.getElementById('navSearch');

  /**
   * @param {HTMLElement} grid
   * @param {string} query
   * @returns {number} number of matching cards
   */
  const applyProductFilter = (grid, query) => {
    const q = query.trim().toLowerCase();
    const cards = grid.querySelectorAll('.product-card');
    let matches = 0;
    cards.forEach((card) => {
      if (!(card instanceof HTMLElement)) return;
      if (!q) {
        card.style.display = '';
        matches++;
        return;
      }
      const haystack = (
        (card.querySelector('.pdc-name')?.textContent || '') + ' ' +
        (card.querySelector('.pdc-make')?.textContent || '') + ' ' +
        (card.querySelector('.pdc-sku')?.textContent || '')
      ).toLowerCase();
      if (haystack.indexOf(q) !== -1) {
        card.style.display = '';
        matches++;
      } else {
        card.style.display = 'none';
      }
    });
    return matches;
  };

  /**
   * Update the "Showing 1-X of Y" badge on category pages to reflect filter.
   * @param {number} matches
   * @param {number} total
   * @param {string} q
   */
  const updateShowingBadge = (matches, total, q) => {
    const badge = document.querySelector('.cat-showing');
    if (!badge) return;
    if (!q.trim()) {
      badge.innerHTML = `Showing <strong>1&ndash;${Math.min(12, total)}</strong> of ${total}`;
      return;
    }
    if (matches === 0) {
      badge.innerHTML = `<strong>No matches</strong> for &ldquo;${q.replace(/[<>&"]/g, '')}&rdquo;`;
    } else {
      badge.innerHTML = `<strong>${matches}</strong> match${matches === 1 ? '' : 'es'} for &ldquo;${q.replace(/[<>&"]/g, '')}&rdquo;`;
    }
  };

  if (searchForm && searchInput) {
    const grid = document.querySelector('.product-grid');
    const isCategoryPage = !!grid && !!document.querySelector('.cat-hero');
    // Total product count parsed from the existing cat-count strong tag, falls back to 12
    const totalCount = (() => {
      const el = document.querySelector('.cat-count strong');
      const n = el ? parseInt((el.textContent || '0').replace(/,/g, ''), 10) : 12;
      return isNaN(n) ? 12 : n;
    })();

    // On category pages — live filter as user types + handle URL ?q= preload
    if (isCategoryPage && grid instanceof HTMLElement) {
      const params = new URLSearchParams(location.search);
      const initialQ = params.get('q') || '';
      if (initialQ) {
        searchInput.value = initialQ;
        const m = applyProductFilter(grid, initialQ);
        updateShowingBadge(m, totalCount, initialQ);
      }
      searchInput.addEventListener('input', () => {
        const m = applyProductFilter(grid, searchInput.value);
        updateShowingBadge(m, totalCount, searchInput.value);
      });
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        searchInput.blur();
      });
    } else {
      // Off-category page — submit redirects to axles.html?q=...
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (!q) return;
        location.href = 'axles.html?q=' + encodeURIComponent(q);
      });
    }
  }

  /* ===== Shop mega-menu (desktop nav) ===== */
  const shopLink = document.getElementById('shopLink');
  const shopMega = document.getElementById('shopMega');
  if (shopLink && shopMega) {
    let hoverTimer = 0;
    const openShop = () => {
      shopLink.setAttribute('aria-expanded', 'true');
      shopMega.removeAttribute('hidden');
    };
    const closeShop = () => {
      shopLink.setAttribute('aria-expanded', 'false');
      shopMega.setAttribute('hidden', '');
    };
    // Hover open with small delay to prevent flicker
    const wrap = shopLink.closest('.shop-wrap');
    if (wrap) {
      wrap.addEventListener('mouseenter', () => {
        window.clearTimeout(hoverTimer);
        openShop();
      });
      wrap.addEventListener('mouseleave', () => {
        hoverTimer = window.setTimeout(closeShop, 180);
      });
    }
    // Click on the Shop link toggles too (and prevents navigation when on home — we want the panel)
    shopLink.addEventListener('click', (e) => {
      if (location.pathname.endsWith('/') || location.pathname.endsWith('index.html')) {
        // On home, let the anchor navigation happen — but if mega is already open, navigating is fine
        return;
      }
      // On inner pages, prevent default and just open the panel
      if (shopLink.getAttribute('aria-expanded') !== 'true') {
        e.preventDefault();
        openShop();
      }
    });
    // Keyboard: Escape closes
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && shopLink.getAttribute('aria-expanded') === 'true') {
        closeShop();
        shopLink.focus();
      }
    });
    // Click outside closes
    document.addEventListener('click', (e) => {
      if (shopLink.getAttribute('aria-expanded') !== 'true') return;
      if (!(e.target instanceof Element)) return;
      if (e.target.closest('.shop-wrap')) return;
      closeShop();
    });
  }

  /* ===== Account dropdown ===== */
  const acctBtn = document.getElementById('acctBtn');
  const acctMenu = document.getElementById('acctMenu');
  if (acctBtn && acctMenu) {
    const closeAcct = () => {
      acctBtn.setAttribute('aria-expanded', 'false');
      acctMenu.setAttribute('hidden', '');
    };
    const openAcct = () => {
      acctBtn.setAttribute('aria-expanded', 'true');
      acctMenu.removeAttribute('hidden');
      const first = acctMenu.querySelector('a[role="menuitem"]');
      if (first && typeof first.focus === 'function') first.focus();
    };
    acctBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (acctBtn.getAttribute('aria-expanded') === 'true') closeAcct();
      else openAcct();
    });
    document.addEventListener('click', (e) => {
      if (acctBtn.getAttribute('aria-expanded') !== 'true') return;
      if (!(e.target instanceof Element)) return;
      if (e.target.closest('#acctMenu') || e.target.closest('#acctBtn')) return;
      closeAcct();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && acctBtn.getAttribute('aria-expanded') === 'true') {
        closeAcct();
        acctBtn.focus();
      }
    });
  }

  /* ============================================================
     Checkout page
     ============================================================ */
  const ckForm = document.querySelector('.checkout-form');
  const ckLineHost = document.querySelector('[data-ck-lines]');
  const ckEmptyHost = document.querySelector('[data-ck-empty]');
  const ckSubtotalEl = document.querySelector('[data-ck-subtotal]');
  const ckShippingEl = document.querySelector('[data-ck-shipping]');
  const ckTaxEl = document.querySelector('[data-ck-tax]');
  const ckTotalEl = document.querySelector('[data-ck-total]');
  const ckSuccessEl = document.getElementById('ckSuccess');
  const ckOrderNumEl = document.getElementById('ckOrderNum');
  const freeShipToggle = document.querySelector('[data-ship-free-toggle]');

  /**
   * Render the order-summary panel on checkout based on cart + selected shipping.
   * Tax is a flat 8.5% (estimate) — clearly labelled as estimate in the UI.
   */
  const renderCheckout = () => {
    if (!ckLineHost) return;
    const lines = cartRead();
    const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);

    // Shipping logic — free over $200 (ground), $14.95 otherwise; express is always $32.00
    const selectedShip = (document.querySelector('input[name="ship"]:checked') || {}).value || 'ground';
    let shipping = 0;
    if (selectedShip === 'express') shipping = 32.00;
    else shipping = subtotal >= 200 ? 0 : 14.95;

    const tax = subtotal * 0.085;
    const total = subtotal + shipping + tax;

    if (lines.length === 0) {
      ckLineHost.innerHTML = '';
      if (ckEmptyHost) ckEmptyHost.removeAttribute('hidden');
    } else {
      if (ckEmptyHost) ckEmptyHost.setAttribute('hidden', '');
      ckLineHost.innerHTML = lines.map((l) => {
        const escName = l.name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const escSku = l.sku.replace(/&/g, '&amp;');
        return `
        <li class="ck-summary-line">
          <div>
            <div class="ck-line-name"><span class="qty">${l.qty}&times;</span>${escName}</div>
            <span class="ck-line-sku">SKU ${escSku}</span>
          </div>
          <span class="ck-line-total">${formatMoney(l.qty * l.price)}</span>
        </li>`;
      }).join('');
    }

    if (ckSubtotalEl) ckSubtotalEl.textContent = formatMoney(subtotal);
    if (ckShippingEl) ckShippingEl.textContent = shipping === 0 ? 'Free' : formatMoney(shipping);
    if (ckTaxEl) ckTaxEl.textContent = formatMoney(tax);
    if (ckTotalEl) ckTotalEl.textContent = formatMoney(total);

    // Update the free-shipping pill in the ship-options row
    if (freeShipToggle) {
      if (subtotal >= 200) {
        freeShipToggle.textContent = 'Free';
        freeShipToggle.classList.add('is-free');
      } else {
        freeShipToggle.textContent = '$14.95';
        freeShipToggle.classList.remove('is-free');
      }
    }
  };

  if (ckForm) {
    renderCheckout();
    document.querySelectorAll('input[name="ship"]').forEach((r) => r.addEventListener('change', renderCheckout));

    ckForm.addEventListener('submit', (e) => {
      e.preventDefault();
      // Minimal validation — confirm required fields filled and at least one cart line
      const lines = cartRead();
      if (lines.length === 0) {
        const emailField = document.getElementById('ckEmail');
        if (emailField && emailField instanceof HTMLInputElement) emailField.focus();
        return;
      }
      const required = ckForm.querySelectorAll('input[required], select[required]');
      let firstInvalid = null;
      required.forEach((el) => {
        if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) {
          if (!el.value) {
            el.setAttribute('aria-invalid', 'true');
            if (!firstInvalid) firstInvalid = el;
          } else {
            el.removeAttribute('aria-invalid');
          }
        }
      });
      if (firstInvalid && typeof firstInvalid.focus === 'function') {
        firstInvalid.focus();
        return;
      }

      // Stamp an order number, clear cart, show success
      const orderNum = 'DB-' + String(Math.floor(100000 + (performance.now() % 900000))).padStart(6, '0');
      if (ckOrderNumEl) ckOrderNumEl.textContent = orderNum;
      cartClear();
      ckForm.style.display = 'none';
      const summary = document.querySelector('.ck-summary');
      if (summary && summary instanceof HTMLElement) summary.style.display = 'none';
      if (ckSuccessEl) {
        ckSuccessEl.removeAttribute('hidden');
        ckSuccessEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }
})();
