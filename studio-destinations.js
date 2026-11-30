/**
 * studio-destinations.js
 * Orbit-wheel scroll animation for #destinations section.
 * Hexagonal orbit — 6 thumbnails, sticky viewport, scroll-driven rotation.
 * No external dependencies.
 */
(function () {
  'use strict';

  /* ── Destination data ───────────────────────────────────────── */
  const DESTINATIONS = [
    { name: 'Cyprus',   sub: 'Golden Coast',    img: 'ai-editorial-cyprus.webp'   },
    { name: 'Dubai',    sub: 'Rooftop Skyline', img: 'ai-editorial-dubai.webp'    },
    { name: 'Bali',     sub: 'Jungle Villa',    img: 'ai-editorial-bali.webp'     },
    { name: 'Marbella', sub: 'Coastal Terrace', img: 'ai-editorial-marbella.webp' },
    { name: 'Ibiza',    sub: 'Sunset Cove',     img: 'ai-editorial-ibiza.webp'    },
    { name: 'Studio',   sub: 'Cinematic Set',   img: 'ai-editorial-studio.webp'   },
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
  // User-verified at both 1296×676 and 638×676:
  //   visible orbit radius ≈ 280px at both widths.
  //   Safe formula: r = min(vw*0.44, vh*0.42)
  //   cy ≈ 0.775 * vh  (keeps active top circle below 60px header)
  //
  // Thumb sizes (desktop reference: normal≈104, selected≈140, ring≈184):
  //   normal   = clamp(64, vw*0.075, 104)   px
  //   selected = normal * 1.35
  //   ring     = selected + 2*RING_PAD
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
    // We use requestAnimationFrame × 2 + setTimeout to let fonts/images finish layout.
    if (window.location.hash === '#destinations') {
      alignToHashAfterLoad();
    }
  }

  /* ── Hash alignment on initial load ────────────────────────── */
  // Runs only once at load when hash is #destinations.
  // Aligns section top to window top (scroll position = section.offsetTop),
  // then ticks the initial orbit state. Does NOT hijack scroll afterward.
  function alignToHashAfterLoad() {
    // Two rAF + 120ms covers font-swap + image layout settle
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (!section) return;
          const sectionTop = section.getBoundingClientRect().top + window.scrollY;
          // Only align if we're within a small margin of the section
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

    positionThumbs(pos, false);

    // Snap active index
    const snapped = Math.min(Math.round(pos), N - 1);
    if (snapped !== currentIndex) selectStep(snapped);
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

  /* ── Position thumbnails using Framer reference formula ─────── */
  //   offset  = (index - pos + N) % N   ; then wrap so |offset| ≤ N/2
  //   angle   = (-90 + offset * STEP) * PI/180
  //   x       = cx + r * cos(angle) - size/2
  //   y       = cy + r * sin(angle) - size/2
  //
  // As pos increases by 1, item[n+1]'s offset shrinks toward 0 → arrives at top (-90°).
  // No CSS rotate on button or img — positioning is entirely via left/top.
  function positionThumbs(pos, instant) {
    if (!sticky || !thumbEls.length) return;

    const vw = sticky.clientWidth  || window.innerWidth;
    const vh = sticky.clientHeight || window.innerHeight;
    const { r, cx, cy, thumbNormal, thumbSelected, ringSize } = orbitParams(vw, vh);

    thumbEls.forEach((el, i) => {
      // Relative offset from selected position, shortest-arc wrapped
      let offset = (i - pos + N) % N;
      if (offset > N / 2) offset -= N;         // −3 … +3

      // Angle: -90° is "top". Offset -1 is 60° before top (clockwise next).
      const angleDeg = -90 + offset * STEP;
      const angleRad = angleDeg * Math.PI / 180;

      const sinA = Math.sin(angleRad);
      const isSelected = i === currentIndex;

      // Depth: items on the near arc (sinA < 0) are in front
      const isBack = sinA > 0.3 && !isSelected;
      el.classList.toggle('orbit-back', isBack);

      // Size
      let depthScale = 1 - (sinA + 1) / 2 * 0.22;
      if (isSelected) depthScale = 1;
      const size = isSelected ? thumbSelected : thumbNormal * depthScale;

      // Position (top-left of thumb circle)
      const x = cx + r * Math.cos(angleRad) - size / 2;
      const y = cy + r * Math.sin(angleRad) - size / 2;

      if (instant) el.style.transition = 'none';
      else         el.style.transition = '';

      el.style.width  = size + 'px';
      el.style.height = size + 'px';
      el.style.left   = x + 'px';
      el.style.top    = y + 'px';
      // No rotation on button or img

      el.style.zIndex  = isSelected ? 10 : isBack ? 1 : 5;
      el.style.opacity = (!isSelected && !isBack)
        ? Math.max(0.55, 1 - (sinA + 1) / 2 * 0.35).toFixed(2)
        : '';

      // Position the glass ring around the selected thumb
      if (isSelected && ringEl) {
        const rx = cx + r * Math.cos(angleRad) - ringSize / 2;
        const ry = cy + r * Math.sin(angleRad) - ringSize / 2;

        if (instant) ringEl.style.transition = 'none';
        else         ringEl.style.transition = '';

        ringEl.style.width  = ringSize + 'px';
        ringEl.style.height = ringSize + 'px';
        ringEl.style.left   = rx + 'px';
        ringEl.style.top    = ry + 'px';
        ringEl.style.zIndex = '9'; // just below selected thumb (10)
        // Inner mask radius = half the thumb size, as % of ring element
        const innerPct = ((thumbSelected / 2) / (ringSize / 2) * 100).toFixed(1) + '%';
        ringEl.style.setProperty('--ring-inner', innerPct);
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
    // Also update visual immediately so click feels responsive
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
    positionThumbs(pos, true);
  }

  /* ── Boot ───────────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
