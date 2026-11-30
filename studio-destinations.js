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
    { name: 'Cyprus',  sub: 'Golden Coast',      img: 'ai-editorial-bodrum.webp' },
    { name: 'Dubai',   sub: 'Rooftop Skyline',   img: 'ai-editorial-dubai.webp' },
    { name: 'Bali',    sub: 'Jungle Villa',      img: 'ai-editorial-bali.webp' },
    { name: 'Marbella',sub: 'Coastal Terrace',   img: 'ai-editorial-marbella.webp' },
    { name: 'Ibiza',   sub: 'Sunset Cove',       img: 'ai-editorial-ibiza.webp' },
    { name: 'Studio',  sub: 'Cinematic Set',     img: 'ai-editorial-production.webp' },
  ];

  const N = DESTINATIONS.length;

  /* ── Config ─────────────────────────────────────────────────── */
  // Scroll runway per step (matches reference: ~327px)
  const PX_PER_STEP = 320;
  // Extra runway at end so the last item lingers
  const LINGER_PX   = 300;

  /* ── Orbit geometry (responsive) ───────────────────────────── */
  // Hex angles: thumbnails placed every 60° around a full circle
  // Ref start: "top" thumb = -90°, then clockwise
  const BASE_ANGLES_DEG = [-90, -30, 30, 90, 150, -150]; // deg — matches hex

  function orbitParams(vw, vh) {
    // Orbit radius: scale with viewport, capped
    const r = Math.min(vw * 0.38, vh * 0.33, 260);
    // Center: horizontally centred, vertically ~54% from top
    const cx = vw / 2;
    const cy = vh * 0.52;
    // Thumb sizes
    const thumbNormal   = Math.max(52, Math.min(vw * 0.09, 72));
    const thumbSelected = thumbNormal * 1.38;
    return { r, cx, cy, thumbNormal, thumbSelected };
  }

  /* ── State ──────────────────────────────────────────────────── */
  let currentIndex   = 0;   // 0-5
  let orbitAngle     = 0;   // current accumulated rotation in degrees
  let rafPending     = false;
  let clickOverride  = false; // true when user clicked a thumb — suppress scroll override briefly

  /* ── DOM refs ───────────────────────────────────────────────── */
  let section, sticky, bgSlides, thumbEls, nameEl, subEl, counterEl;

  /* ── Init ───────────────────────────────────────────────────── */
  function init() {
    section = document.getElementById('destinations');
    if (!section) return;

    // Set section height to give enough scroll runway
    const totalRunway = window.innerHeight + N * PX_PER_STEP + LINGER_PX;
    section.style.height = totalRunway + 'px';

    sticky     = section.querySelector('.orbit-sticky');
    bgSlides   = section.querySelectorAll('.orbit-bg-slide');
    thumbEls   = section.querySelectorAll('.orbit-thumb');
    nameEl     = section.querySelector('.orbit-destination-name');
    subEl      = section.querySelector('.orbit-destination-sub');
    counterEl  = section.querySelector('.orbit-counter');

    // Set initial active state
    setActive(0, true);
    positionThumbs(true);

    // Scroll listener
    window.addEventListener('scroll', onScroll, { passive: true });
    // Resize listener
    window.addEventListener('resize', onResize, { passive: true });

    // Click on thumbs
    thumbEls.forEach((el, i) => {
      el.addEventListener('click', () => onThumbClick(i));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') onThumbClick(i); });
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

    const sectionTop  = section.getBoundingClientRect().top + window.scrollY;
    const scrolled    = window.scrollY - sectionTop;

    if (scrolled < 0) {
      // Above section — snap to first
      if (currentIndex !== 0) selectStep(0);
      return;
    }

    // Calculate which step we're on
    const rawStep = scrolled / PX_PER_STEP;
    const step    = Math.min(Math.floor(rawStep), N - 1);
    const frac    = rawStep - Math.floor(rawStep); // 0–1 within this step

    // Target angle: each step rotates orbit by 60° clockwise
    // The "top" position is always the selected one
    const targetAngle = step * 60 + frac * 60;

    // Update orbit with smooth interpolation
    orbitAngle = targetAngle;
    positionThumbs(false);

    // Active index: snap to nearest whole step
    const snapped = Math.min(Math.round(rawStep), N - 1);
    if (snapped !== currentIndex) {
      selectStep(snapped);
    }
  }

  /* ── Select a destination ───────────────────────────────────── */
  function selectStep(idx) {
    if (idx < 0 || idx >= N) return;
    currentIndex = idx;
    setActive(idx, false);
  }

  function setActive(idx, instant) {
    // BG crossfade
    bgSlides.forEach((s, i) => {
      s.classList.toggle('orbit-active', i === idx);
    });

    // Thumb classes
    thumbEls.forEach((el, i) => {
      el.classList.toggle('orbit-selected', i === idx);
      el.classList.toggle('orbit-back', false); // recalculated in positionThumbs
    });

    // Title
    if (nameEl) {
      nameEl.classList.remove('orbit-visible');
      subEl && subEl.classList.remove('orbit-visible');
      // Brief pause then show new title
      const delay = instant ? 0 : 60;
      setTimeout(() => {
        if (nameEl) nameEl.textContent = DESTINATIONS[idx].name;
        if (subEl)  subEl.textContent  = DESTINATIONS[idx].sub;
        nameEl && nameEl.classList.add('orbit-visible');
        subEl  && subEl.classList.add('orbit-visible');
      }, delay);
    }

    // Counter
    if (counterEl) {
      counterEl.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
    }
  }

  /* ── Position thumbnails around orbit ──────────────────────── */
  function positionThumbs(instant) {
    if (!sticky || !thumbEls.length) return;

    const vw = sticky.clientWidth  || window.innerWidth;
    const vh = sticky.clientHeight || window.innerHeight;
    const { r, cx, cy, thumbNormal, thumbSelected } = orbitParams(vw, vh);

    thumbEls.forEach((el, i) => {
      // Each thumb's base angle + current orbit rotation
      const baseDeg  = BASE_ANGLES_DEG[i];
      const finalDeg = baseDeg + orbitAngle;
      const finalRad = (finalDeg * Math.PI) / 180;

      // Position on orbit
      const tx = cx + r * Math.cos(finalRad);
      const ty = cy + r * Math.sin(finalRad);

      const isSelected = (i === currentIndex);

      // Which thumb is at the "top" (closest to -90°)?
      // The one at baseDeg + orbitAngle ≈ -90°
      const normalizedAngle = ((finalDeg % 360) + 360) % 360;
      // "Back" = bottom half of orbit (sin > 0.3)
      const sinA = Math.sin(finalRad);
      const isBack = sinA > 0.3 && !isSelected;

      el.classList.toggle('orbit-back', isBack);

      // Depth-based scale modifier: front=1.0, side=0.92, back=0.80
      let depthScale = 1 - (sinA + 1) / 2 * 0.22; // range 0.78–1.0
      if (isSelected) depthScale = 1;

      const size = isSelected ? thumbSelected : thumbNormal * depthScale;

      // Counter-rotate the image inside to stay upright
      // The orbit rotates by orbitAngle, so counter by -orbitAngle
      const counterRotate = -orbitAngle;

      if (instant) {
        el.style.transition = 'none';
      } else {
        el.style.transition = '';
      }

      el.style.width  = size + 'px';
      el.style.height = size + 'px';
      // Position: top-left corner of the thumb
      el.style.left = (tx - size / 2) + 'px';
      el.style.top  = (ty - size / 2) + 'px';
      // Counter-rotate inner image to keep it upright
      const img = el.querySelector('img');
      if (img) img.style.transform = `rotate(${counterRotate}deg)`;

      // z-index: selected on top, back behind
      el.style.zIndex = isSelected ? 10 : isBack ? 1 : 5;

      // Opacity handled by CSS classes, but reinforce for depth
      if (!isSelected && !isBack) {
        el.style.opacity = Math.max(0.55, 1 - (sinA + 1) / 2 * 0.35).toFixed(2);
      } else {
        el.style.opacity = '';
      }
    });

    if (instant) {
      // Re-enable transitions after a frame
      requestAnimationFrame(() => {
        thumbEls.forEach(el => { el.style.transition = ''; });
      });
    }
  }

  /* ── Thumb click ────────────────────────────────────────────── */
  function onThumbClick(idx) {
    if (idx === currentIndex) return;

    clickOverride = true;

    // Calculate the scroll position that would put this step in view
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const targetScroll = sectionTop + idx * PX_PER_STEP;

    window.scrollTo({ top: targetScroll, behavior: 'smooth' });

    // After scroll settles, re-enable scroll control
    setTimeout(() => { clickOverride = false; }, 800);
  }

  /* ── Resize ─────────────────────────────────────────────────── */
  function onResize() {
    if (!section) return;
    const totalRunway = window.innerHeight + N * PX_PER_STEP + LINGER_PX;
    section.style.height = totalRunway + 'px';
    positionThumbs(true);
  }

  /* ── Boot ───────────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
