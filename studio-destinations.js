/**
 * studio-destinations.js  v4
 * Orbit-wheel scroll animation for #destinations section.
 * Hexagonal orbit — 6 thumbnails, sticky viewport, scroll-driven rotation.
 * No external dependencies.
 */
(function () {
  'use strict';

  /* ── Destination data ───────────────────────────────────────── */
  const DESTINATIONS = [
    { name: 'Cyprus',   sub: 'Golden Coast',    img: 'orbit-cinematic-cyprus-20261130.webp'   },
    { name: 'Dubai',    sub: 'Rooftop Skyline', img: 'orbit-cinematic-dubai-20261130.webp'    },
    { name: 'Bali',     sub: 'Jungle Villa',    img: 'orbit-cinematic-bali-20261130.webp'     },
    { name: 'Marbella', sub: 'Coastal Terrace', img: 'orbit-cinematic-marbella-20261130.webp' },
    { name: 'Ibiza',    sub: 'Sunset Cove',     img: 'orbit-cinematic-ibiza-20261130.webp'    },
    { name: 'Studio',   sub: 'Cinematic Set',   img: 'orbit-cinematic-studio-20261130.webp'   },
  ];

  const N    = DESTINATIONS.length;      // 6
  const STEP = 360 / N;                  // 60° per item

  /* ── Config ─────────────────────────────────────────────────── */
  const PX_PER_STEP = 320;
  const LINGER_PX   = 300;
  // Annular ring gap around selected thumb (each side, px)
  const RING_PAD    = 22;

  /* ── Orbit geometry ─────────────────────────────────────────── */
  //
  // Verified at 1296×676 and 638×676: visible radius ≈ 280px both widths.
  //   r  = min(vw*0.44, vh*0.42)
  //   cy = vh * 0.775   (keeps top circle below ~60px header)
  //
  // Thumb sizes:
  //   normal   = clamp(64, vw*0.075, 104) px
  //   selected = normal * 1.35
  //   ring     = selected + 2*RING_PAD   (annular donut, masked center)
  //
  function orbitParams(vw, vh) {
    const r  = Math.min(vw * 0.44, vh * 0.42);
    const cy = vh * 0.775;
    const cx = vw / 2;

    const thumbNormal   = Math.max(64, Math.min(104, vw * 0.075));
    const thumbSelected = thumbNormal * 1.35;
    const ringSize      = thumbSelected + RING_PAD * 2;

    return { r, cx, cy, thumbNormal, thumbSelected, ringSize };
  }

  /* ── State ──────────────────────────────────────────────────── */
  let currentIndex = 0;
  let rafPending   = false;

  /* ── DOM refs ───────────────────────────────────────────────── */
  let section, sticky, bgSlides, thumbEls, ringEl, nameEl, subEl, counterEl;

  /* ── Init ───────────────────────────────────────────────────── */
  function init() {
    section = document.getElementById('destinations');
    if (!section) return;

    section.style.height = (window.innerHeight + N * PX_PER_STEP + LINGER_PX) + 'px';

    sticky    = section.querySelector('.orbit-sticky');
    bgSlides  = section.querySelectorAll('.orbit-bg-slide');
    thumbEls  = section.querySelectorAll('.orbit-thumb');
    ringEl    = section.querySelector('.orbit-ring');
    nameEl    = section.querySelector('.orbit-destination-name');
    subEl     = section.querySelector('.orbit-destination-sub');
    counterEl = section.querySelector('.orbit-counter');

    setActive(0, true);
    positionThumbs(0, true);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    thumbEls.forEach((el, i) => {
      el.addEventListener('click',   () => onThumbClick(i));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onThumbClick(i); }
      });
    });

    // If page loaded with #destinations hash, align scroll once after layout settles.
    // Uses 2×rAF + 120ms to let fonts/images settle. Does NOT hijack ordinary scrolling.
    if (window.location.hash === '#destinations') {
      alignToHashAfterLoad();
    }
  }

  /* ── Hash alignment on initial load ────────────────────────── */
  function alignToHashAfterLoad() {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (!section) return;
          const sectionTop = section.getBoundingClientRect().top + window.scrollY;
          const dist = Math.abs(window.scrollY - sectionTop);
          if (dist < window.innerHeight * 1.5) {
            window.scrollTo({ top: sectionTop, behavior: 'instant' });
          }
          tick();
        }, 120);
      });
    });
  }

  /* ── Scroll handler ─────────────────────────────────────────── */
  function onScroll() {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(tick);
    }
  }

  function tick() {
    rafPending = false;
    if (!section) return;

    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const scrolled   = window.scrollY - sectionTop;

    if (scrolled < 0) {
      if (currentIndex !== 0) selectStep(0);
      positionThumbs(0, false);
      return;
    }

    // pos: continuous fractional index, clamped to [0, N-1]
    const pos = Math.min(scrolled / PX_PER_STEP, N - 1);

    // FIX: snap index BEFORE positioning so ring/sizes use correct currentIndex
    const snapped = Math.min(Math.round(pos), N - 1);
    if (snapped !== currentIndex) selectStep(snapped);

    positionThumbs(pos, false);
  }

  /* ── Select a destination ───────────────────────────────────── */
  function selectStep(idx) {
    if (idx < 0 || idx >= N) return;
    currentIndex = idx;
    setActive(idx, false);
  }

  function setActive(idx, instant) {
    bgSlides.forEach((s, i) => s.classList.toggle('orbit-active', i === idx));

    thumbEls.forEach((el, i) => {
      const sel = i === idx;
      el.classList.toggle('orbit-selected', sel);
      el.setAttribute('aria-pressed', sel ? 'true' : 'false');
      if (sel) el.setAttribute('aria-current', 'true');
      else     el.removeAttribute('aria-current');
    });

    if (nameEl) {
      nameEl.classList.remove('orbit-visible');
      subEl && subEl.classList.remove('orbit-visible');
      const delay = instant ? 0 : 60;
      setTimeout(() => {
        if (nameEl) nameEl.textContent = DESTINATIONS[idx].name;
        if (subEl)  subEl.textContent  = DESTINATIONS[idx].sub;
        nameEl && nameEl.classList.add('orbit-visible');
        subEl  && subEl.classList.add('orbit-visible');
      }, delay);
    }

    if (counterEl) {
      counterEl.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
    }
  }

  /* ── Position thumbnails ────────────────────────────────────── */
  //   offset  = (index - pos + N) % N ; wrap so |offset| ≤ N/2
  //   angle   = (-90 + offset * STEP) * PI/180
  //   x       = cx + r*cos(angle) - size/2
  //   y       = cy + r*sin(angle) - size/2
  //
  // No CSS rotate on button or img — positioning is entirely via left/top.
  function positionThumbs(pos, instant) {
    if (!sticky || !thumbEls.length) return;

    const vw = sticky.clientWidth  || window.innerWidth;
    const vh = sticky.clientHeight || window.innerHeight;
    const { r, cx, cy, thumbNormal, thumbSelected, ringSize } = orbitParams(vw, vh);

    thumbEls.forEach((el, i) => {
      let offset = (i - pos + N) % N;
      if (offset > N / 2) offset -= N;         // −3 … +3

      const angleDeg = -90 + offset * STEP;
      const angleRad = angleDeg * Math.PI / 180;
      const cosA = Math.cos(angleRad);
      const sinA = Math.sin(angleRad);

      const isSelected = i === currentIndex;
      const isBack     = sinA > 0.3 && !isSelected;
      el.classList.toggle('orbit-back', isBack);

      let depthScale = 1 - (sinA + 1) / 2 * 0.22;
      if (isSelected) depthScale = 1;
      const size = isSelected ? thumbSelected : thumbNormal * depthScale;

      const x = cx + r * cosA - size / 2;
      const y = cy + r * sinA - size / 2;

      if (instant) el.style.transition = 'none';
      else         el.style.transition = '';

      el.style.width  = size + 'px';
      el.style.height = size + 'px';
      el.style.left   = x + 'px';
      el.style.top    = y + 'px';

      el.style.zIndex  = isSelected ? 10 : isBack ? 1 : 5;
      el.style.opacity = (!isSelected && !isBack)
        ? Math.max(0.55, 1 - (sinA + 1) / 2 * 0.35).toFixed(2)
        : '';

      // Position glass ring around selected thumb
      if (isSelected && ringEl) {
        const rx = cx + r * cosA - ringSize / 2;
        const ry = cy + r * sinA - ringSize / 2;

        if (instant) ringEl.style.transition = 'none';
        else         ringEl.style.transition = '';

        ringEl.style.width  = ringSize + 'px';
        ringEl.style.height = ringSize + 'px';
        ringEl.style.left   = rx + 'px';
        ringEl.style.top    = ry + 'px';
        ringEl.style.zIndex = '9';

        // FIX: use px not %; radial-gradient at farthest-corner means % > 50%
        // would exceed element bounds. Use px = half thumb diameter.
        const innerPx = (thumbSelected / 2).toFixed(1) + 'px';
        ringEl.style.setProperty('--ring-inner', innerPx);
        ringEl.classList.add('orbit-ring-visible');
      }
    });

    if (instant) {
      requestAnimationFrame(() => {
        thumbEls.forEach(el => { el.style.transition = ''; });
        if (ringEl) ringEl.style.transition = '';
      });
    }
  }

  /* ── Thumb click ────────────────────────────────────────────── */
  function onThumbClick(idx) {
    if (idx === currentIndex) return;
    const sectionTop   = section.getBoundingClientRect().top + window.scrollY;
    const targetScroll = sectionTop + idx * PX_PER_STEP;
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
    selectStep(idx);
    positionThumbs(idx, false);
  }

  /* ── Resize ─────────────────────────────────────────────────── */
  function onResize() {
    if (!section) return;
    section.style.height = (window.innerHeight + N * PX_PER_STEP + LINGER_PX) + 'px';
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const scrolled   = window.scrollY - sectionTop;
    const pos = Math.max(0, Math.min(scrolled / PX_PER_STEP, N - 1));
    // FIX: sync selected index before positioning on resize
    const snapped = Math.min(Math.round(pos), N - 1);
    if (snapped !== currentIndex) selectStep(snapped);
    positionThumbs(pos, true);
  }

  /* ── Boot ───────────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
