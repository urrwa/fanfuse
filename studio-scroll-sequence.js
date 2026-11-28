/**
 * FANFUSE STUDIOS — CINEMATIC SCROLL SEQUENCE
 *
 * 7-stage scroll composition:
 * 0–1:   Hero in view                       (stages 1–2: hero + breathing space)
 * 1–2:   Small rounded video enters         (stage 3)
 * 2–3:   Video expands to fullscreen        (stage 4)
 * 3–4:   Overlay darkens + text scrolls in  (stage 5)
 * 4–5:   Text scrolls out                   (stage 6)
 * 5+:    Release → Services section appears (stage 7)
 */

(function () {
  'use strict';

  // ── easing ──────────────────────────────────────────────────────
  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function clamp01(v) {
    return Math.min(1, Math.max(0, v));
  }
  function mapRange(v, inMin, inMax, outMin, outMax) {
    return lerp(outMin, outMax, clamp01((v - inMin) / (inMax - inMin)));
  }

  // ── wait for DOM ─────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    initScrollSequence();
    // Photo slider is handled by the inline hero-split-behavior script
  });

  // ══════════════════════════════════════════════════════════════════
  //  SCROLL SEQUENCE
  // ══════════════════════════════════════════════════════════════════
  function initScrollSequence() {
    // If reduced-motion, skip
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      showVideoStatic();
      return;
    }

    var seq  = document.getElementById('scroll-sequence');
    if (!seq) return;

    var scene      = seq.querySelector('.scroll-scene');
    var videoWrap  = seq.querySelector('.scroll-video-wrap');
    var videoEl    = seq.querySelector('.scroll-video-wrap video');
    var overlay    = seq.querySelector('.scroll-video-overlay');
    var textWrap   = seq.querySelector('.scroll-text-wrap');
    var textInner  = seq.querySelector('.scroll-text-inner');
    var bottomFade = seq.querySelector('.scroll-scene-bottom-fade');

    if (!scene || !videoWrap || !videoEl) return;

    // Load video src lazily
    var isMobile = window.innerWidth < 601;
    var src = isMobile
      ? (videoEl.dataset.mobileSrc || videoEl.dataset.desktopSrc)
      : (videoEl.dataset.desktopSrc || videoEl.dataset.mobileSrc);
    if (src && !videoEl.src) {
      videoEl.src = src;
      videoEl.load();
    }
    videoEl.play().catch(function () {});

    // ── stage breakpoints (fraction of sequence scroll height) ──
    // We'll define scroll-height in vh units below.
    // Phase boundaries (0–1 within sequence):
    var PH = {
      heroOut:    0.15,   // hero exits viewport
      vidStart:   0.22,   // small video card enters
      vidFull:    0.45,   // video fills viewport
      overlayIn:  0.50,   // overlay starts darkening
      overlayMax: 0.60,   // overlay fully dark
      textIn:     0.60,   // text begins appearing / scrolling
      textOut:    0.85,   // text has exited
      release:    0.95,   // sequence releases
    };

    // Total scroll height of the sequence element (px).
    // We want ~600vh worth of scroll travel.
    var TOTAL_H = window.innerHeight * 6;
    seq.style.height = TOTAL_H + 'px';

    // ── dimensions ──
    var vw = window.innerWidth;
    var vh = window.innerHeight;

    // Video card: start small+rounded at bottom, end full+square
    var CARD_START = {
      w: Math.min(680, vw * 0.68),   // initial width px
      h: Math.min(420, vh * 0.52),   // initial height px
      r: 20,                          // border-radius px
      bottom: -60,                    // bottom offset px (card peeking in)
    };
    // End state: fills viewport
    var CARD_END = {
      w: vw,
      h: vh,
      r: 0,
      bottom: 0,
    };

    // ── text height for travel calculation ──
    var textTravelPx = 0;

    function updateTextTravel() {
      if (textInner) {
        textTravelPx = textInner.scrollHeight + vh * 0.6;
      }
    }
    updateTextTravel();

    // ── render frame ──
    function render() {
      var seqRect = seq.getBoundingClientRect();
      var scrolledIntoSeq = -seqRect.top;
      var progress = scrolledIntoSeq / TOTAL_H;
      progress = clamp01(progress);

      // ── PHASE 2–3: video card enters + grows ──
      var cardProgress = mapRange(progress, PH.vidStart, PH.vidFull, 0, 1);
      var eCP = easeInOut(clamp01(cardProgress));

      var cardW      = lerp(CARD_START.w, CARD_END.w, eCP);
      var cardH      = lerp(CARD_START.h, CARD_END.h, eCP);
      var cardR      = lerp(CARD_START.r, CARD_END.r, eCP);
      var cardBottom = lerp(CARD_START.bottom, CARD_END.bottom, eCP);
      var cardLeft   = (vw - cardW) / 2;

      // Before vidStart: card is hidden below viewport
      var cardVisible = progress >= PH.vidStart;
      var cardOpacity = mapRange(progress, PH.vidStart, PH.vidStart + 0.04, 0, 1);

      videoWrap.style.width         = cardW + 'px';
      videoWrap.style.height        = cardH + 'px';
      videoWrap.style.borderRadius  = cardR + 'px';
      videoWrap.style.bottom        = cardBottom + 'px';
      videoWrap.style.left          = cardLeft + 'px';
      videoWrap.style.transform     = 'none';
      videoWrap.style.opacity       = cardVisible ? cardOpacity : '0';
      videoWrap.style.pointerEvents = cardVisible ? 'auto' : 'none';

      // ── PHASE 4–5: overlay darkens ──
      var overlayAlpha = mapRange(progress, PH.overlayIn, PH.overlayMax, 0, 0.62);
      if (overlay) {
        overlay.style.background = 'rgba(0,0,0,' + overlayAlpha + ')';
      }

      // ── PHASE 5–6: text scrolls ──
      if (textWrap && textInner) {
        // Text visible during textIn → textOut
        var textVisible = progress >= PH.textIn && progress <= PH.textOut + 0.05;
        textWrap.style.opacity = textVisible ? '1' : '0';

        if (textVisible) {
          // Travel: text starts below, rises upward, exits at top
          var textProgress = mapRange(progress, PH.textIn, PH.textOut, 0, 1);
          // start: bottom of container, end: top
          var translateY = lerp(vh * 0.5, -textTravelPx, easeInOut(textProgress));
          textInner.style.transform = 'translateY(' + translateY + 'px)';
        }
      }

      // ── PHASE 6–7: soft bottom fade before release ──
      if (bottomFade) {
        var fadeAlpha = mapRange(progress, PH.textOut, PH.release, 0, 1);
        bottomFade.style.opacity = fadeAlpha;
      }

      // ── Video playback: start when card first visible ──
      if (cardVisible && videoEl.paused) {
        videoEl.play().catch(function () {});
      }
    }

    // ── Scroll listener (passive) ──
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!ticking) {
        requestAnimationFrame(function () {
          render();
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });

    // Initial render
    render();

    // Handle resize
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        vw = window.innerWidth;
        vh = window.innerHeight;
        CARD_END.w = vw;
        CARD_END.h = vh;
        TOTAL_H = vh * 6;
        seq.style.height = TOTAL_H + 'px';
        updateTextTravel();
        render();
      }, 150);
    }, { passive: true });
  }

  // Fallback for reduced-motion
  function showVideoStatic() {
    var videoWrap = document.querySelector('.scroll-video-wrap');
    if (!videoWrap) return;
    var videoEl = videoWrap.querySelector('video');
    if (videoEl) {
      var src = videoEl.dataset.desktopSrc || videoEl.dataset.mobileSrc;
      if (src) { videoEl.src = src; videoEl.load(); }
      videoEl.play().catch(function () {});
    }
    videoWrap.style.width        = '90vw';
    videoWrap.style.height       = '56vw';
    videoWrap.style.maxHeight    = '70vh';
    videoWrap.style.borderRadius = '16px';
    videoWrap.style.bottom       = '0';
    videoWrap.style.left         = '5vw';
    videoWrap.style.transform    = 'none';
    videoWrap.style.opacity      = '1';
    // Show text too
    var textWrap = document.querySelector('.scroll-text-wrap');
    if (textWrap) textWrap.style.opacity = '1';
  }

})();
