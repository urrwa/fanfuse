(function () {
  'use strict';
  var section = document.querySelector('#how.process-pinned');
  if (!section) return;
  var stack = section.querySelector('.process-stack');
  var cards = Array.from(section.querySelectorAll('.process-card'));
  var buttons = Array.from(section.querySelectorAll('.process-step'));
  var reduced = matchMedia('(prefers-reduced-motion:reduce)');
  var frame = 0, active = -1, staticMode = false;
  var lastScroll = -1, lastStackTop = -1;
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
  function setActive(index) {
    if (index === active) return;
    active = index;
    cards.forEach(function (card, i) { card.classList.toggle('is-current', i === index); });
    buttons.forEach(function (button, i) {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    section.setAttribute('data-process-index', String(index));
  }
  function paint() {
    frame = 0;
    if (staticMode) return;
    // Read the current document position: preceding scroll sections can resize.
    var stackTop = stack.getBoundingClientRect().top + scrollY;
    if (scrollY === lastScroll && stackTop === lastStackTop) return;
    lastScroll = scrollY; lastStackTop = stackTop;
    var center = scrollY + innerHeight * .5;
    var closest = 0, nearest = Infinity;
    cards.forEach(function (card, i) {
      var cardCenter = stackTop + card.offsetTop + card.offsetHeight * .5;
      var distance = center - cardCenter;
      // Adjacent pairs travel at subtly different speeds, in both scroll directions.
      var drift = clamp(distance * (i % 2 ? .07 : -.09), -70, 70);
      card.style.transform = 'translate3d(0,' + drift.toFixed(2) + 'px,0)';
      var proximity = Math.abs(distance - drift);
      if (proximity < nearest) { nearest = proximity; closest = i; }
      if (Math.abs(distance) < innerHeight * 1.6) card.querySelector('img').loading = 'eager';
    });
    setActive(closest);
  }
  function queue() { if (!frame) frame = requestAnimationFrame(paint); }
  function measure() {
    staticMode = reduced.matches || innerHeight < 600;
    section.classList.toggle('process-static', staticMode);
    section.classList.toggle('process-ready', !staticMode);
    section.style.removeProperty('--process-scroll-height');
    cards.forEach(function (card) {
      card.removeAttribute('aria-hidden');
      card.inert = false;
      card.style.removeProperty('visibility');
      card.style.removeProperty('z-index');
      if (staticMode) card.style.removeProperty('transform');
    });
    lastScroll = -1; lastStackTop = -1;
    if (staticMode) setActive(Math.max(0, active));
    else paint();
  }
  function choose(index, focus) {
    index = clamp(index, 0, cards.length - 1);
    if (focus) buttons[index].focus({preventScroll: true});
    if (staticMode) {
      setActive(index);
      cards[index].scrollIntoView({behavior: reduced.matches ? 'auto' : 'smooth', block: 'center'});
    } else {
      var top = stack.getBoundingClientRect().top + scrollY + cards[index].offsetTop;
      window.scrollTo({top: top + cards[index].offsetHeight * .5 - innerHeight * .5, behavior: 'smooth'});
    }
  }
  buttons.forEach(function (button, i) { button.addEventListener('click', function () { choose(i, false); }); });
  section.querySelector('.process-nav').addEventListener('keydown', function (event) {
    var index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') index++;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') index--;
    else if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = cards.length - 1;
    else return;
    event.preventDefault(); choose(index, true);
  });
  window.addEventListener('scroll', queue, {passive: true});
  window.addEventListener('resize', measure, {passive: true});
  if (reduced.addEventListener) reduced.addEventListener('change', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  section.setAttribute('data-process-style', 'floating');
  measure();
})();
