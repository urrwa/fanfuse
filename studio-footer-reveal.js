(function () {
  'use strict';
  var region = document.querySelector('#studio-footer.studio-footer-reveal');
  if (!region) return;
  var base = region.querySelector('.reveal-footer-base');
  var invitation = region.querySelector('#cta');
  var frame = 0;

  function measure() {
    frame = 0;
    // A footer taller than the viewport stays in normal flow so every link remains reachable.
    region.classList.toggle('footer-can-pin', base.getBoundingClientRect().height <= window.innerHeight - 16);
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(measure);
  }
  invitation.addEventListener('keydown', function (event) {
    if (event.key !== 'Tab' || event.shiftKey || !event.target.closest('.footer-photo-apply')) return;
    if (!region.classList.contains('footer-can-pin')) return;
    if (invitation.getBoundingClientRect().bottom <= base.getBoundingClientRect().top + 1) return;
    // Uncover only when tabbing from the CTA, leaving footer link clicks free to navigate.
    var target = Math.max(0, region.getBoundingClientRect().bottom + window.scrollY - window.innerHeight);
    var root = document.documentElement;
    var previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo({top: target, behavior: 'auto'});
    root.style.scrollBehavior = previous;
  });
  window.addEventListener('resize', queue, {passive: true});
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(base);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
  measure();
})();
