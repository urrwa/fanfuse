/** Continuous in-page video expansion, based on the reference's scroll geometry. */
(function () {
  'use strict';

  function init() {
    var seq = document.getElementById('scroll-sequence');
    if (!seq) return;
    var scene = seq.querySelector('.scroll-scene');
    var card = seq.querySelector('.scroll-video-wrap');
    var video = card && card.querySelector('video');
    var overlay = seq.querySelector('.scroll-video-overlay');
    var textWrap = seq.querySelector('.scroll-text-wrap');
    var text = seq.querySelector('.scroll-text-inner');
    var fade = seq.querySelector('.scroll-scene-bottom-fade');
    if (!scene || !card || !video) return;

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    var vw = 0, vh = 0, gap = 0, startW = 0, startH = 0, textHeight = 0;
    var frame = 0, resizeTimer = 0, nearViewport = true;
    function clamp(v) { return Math.max(0, Math.min(1, v)); }
    function lerp(a, b, p) { return a + (b - a) * p; }
    function px(v) { return Math.round(v * 100) / 100 + 'px'; }

    seq.setAttribute('data-scroll-version', 'continuous-v2');
    seq.style.setProperty('--scroll-page-bg', getComputedStyle(document.body).backgroundColor);
    card.style.opacity = '1';
    if (textWrap) textWrap.style.opacity = '1';

    // Keep one playing video throughout entry, expansion, hold, and release.
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.preload = 'auto';
    if (!video.getAttribute('poster')) video.poster = 'fast-hero-models-sea-poster-v4.webp';
    if (!video.getAttribute('src')) {
      var mobile = window.innerWidth < 601;
      var source = mobile ? video.dataset.mobileSrc || video.dataset.desktopSrc : video.dataset.desktopSrc || video.dataset.mobileSrc;
      if (source) { video.src = source; video.load(); }
    }
    function playback() {
      if (document.hidden || !nearViewport) { video.pause(); return; }
      var playing = video.play();
      if (playing && playing.catch) playing.catch(function () {});
    }
    playback();

    function measure() {
      vw = scene.clientWidth || document.documentElement.clientWidth;
      vh = document.documentElement.clientHeight || window.innerHeight;
      gap = vh * .2;
      startW = vw <= 760 ? vw * .84 : Math.min(vw * .38, vh * .9);
      startH = startW * 2 / 3;
      textHeight = text ? text.scrollHeight : 0;
      // Match the reference: expand, hold one viewport, then let the text
      // travel with the page. The final half-viewport provides the release.
      seq.style.height = reduced.matches ? 'auto' : px(gap + startH + 2.5 * vh + textHeight);
      render();
    }

    function render() {
      frame = 0;
      if (reduced.matches) {
        card.style.removeProperty('width');
        card.style.removeProperty('height');
        card.style.removeProperty('top');
        card.style.removeProperty('left');
        card.style.removeProperty('bottom');
        card.style.removeProperty('transform');
        card.style.removeProperty('border-radius');
        if (text) text.style.transform = 'none';
        if (overlay) overlay.style.background = 'rgba(0,0,0,0)';
        if (fade) fade.style.opacity = '0';
        seq.setAttribute('data-scroll-phase', 'static');
        return;
      }

      var y = window.scrollY;
      var seqRect = seq.getBoundingClientRect();
      var sceneRect = scene.getBoundingClientRect();
      var seqTop = seqRect.top + y;
      var videoStart = seqTop + gap;
      var entryStart = videoStart - vh;
      var fullAt = videoStart + startH;
      var progress = clamp((y - entryStart) / (fullAt - entryStart));
      var width = lerp(startW, vw, progress);
      var height = lerp(startH, vh, progress);

      // The card exists in the document from the first frame. Its upward
      // travel is continuous with the page; opacity never hides it.
      var viewportTop = videoStart - y + startH * progress;
      var localTop = progress < 1 ? viewportTop - sceneRect.top : 0;
      card.style.width = px(width);
      card.style.height = px(height);
      card.style.top = px(localTop);
      card.style.bottom = 'auto';
      card.style.left = px((vw - width) / 2);
      card.style.transform = 'none';
      card.style.borderRadius = px(20 * (1 - progress));

      // A fixed document position gives text a normal 1:1 upward scroll.
      // Subtract the sticky scene's position so release is also continuous.
      var textDocumentTop = fullAt + 2 * vh;
      if (text) text.style.transform = 'translate3d(0,' + px(textDocumentTop - y - sceneRect.top) + ',0)';
      if (overlay) overlay.style.background = 'rgba(0,0,0,' + (.45 * clamp((y - fullAt) / (vh * .7))).toFixed(3) + ')';
      if (fade) fade.style.opacity = clamp((y - (textDocumentTop - vh)) / (vh * .65));

      seq.setAttribute('data-scroll-phase', progress < 1 ? 'entry' : sceneRect.top < -1 ? 'release' : y < textDocumentTop - vh ? 'hold' : 'text');
    }

    function requestRender() { if (!frame) frame = requestAnimationFrame(render); }
    window.addEventListener('scroll', requestRender, { passive: true });
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(measure, 80);
    }, { passive: true });
    document.addEventListener('visibilitychange', playback);
    if (reduced.addEventListener) reduced.addEventListener('change', measure);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        nearViewport = entries[0].isIntersecting;
        playback();
      }, { rootMargin: '100% 0px' }).observe(scene);
    }
    if ('ResizeObserver' in window && text) {
      new ResizeObserver(function () {
        if (Math.abs(text.scrollHeight - textHeight) > 1) measure();
      }).observe(text);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    measure();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
