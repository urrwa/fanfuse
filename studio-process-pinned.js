(function () {
  'use strict';
  var section = document.querySelector('#how.process-pinned');
  if (!section) return;
  var cards = Array.from(section.querySelectorAll('.process-card'));
  var buttons = Array.from(section.querySelectorAll('.process-step'));
  var stack = section.querySelector('.process-stack');
  var reduced = matchMedia('(prefers-reduced-motion:reduce)');
  var mobile = matchMedia('(max-width:760px)');
  var frame = 0, active = -1, staticMode = false, lastStatic = null;
  var sectionTop = 0, sectionHeight = 1, hold = 0, step = 1, travel = 1, lastPosition = -1;

  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function setActive(index) {
    if (index === active && staticMode === lastStatic) return;
    active = index; lastStatic = staticMode;
    cards.forEach(function (card, i) {
      card.classList.toggle('is-current', i === index);
      card.setAttribute('aria-hidden', String(!staticMode && i !== index));
      card.inert = !staticMode && i !== index;
    });
    buttons.forEach(function (button, i) {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    section.setAttribute('data-process-index', String(index));
    // Decode the next image before it starts entering the viewport.
    [index, index + 1].forEach(function (i) {
      if (cards[i]) cards[i].querySelector('img').loading = 'eager';
    });
  }
  function paint() {
    frame = 0;
    if (staticMode) { setActive(Math.max(0, active)); return; }
    // Earlier pinned sections can change height after a responsive layout update.
    sectionTop = section.getBoundingClientRect().top + scrollY;
    var position = clamp((scrollY - sectionTop - hold) / step, 0, cards.length - 1);
    if (position === lastPosition) return;
    lastPosition = position;
    cards.forEach(function (card, i) {
      var relative = i - position;
      var depth = Math.max(0, -relative);
      var y = relative > 0 ? relative * travel : -Math.min(depth, 3) * 14;
      var scale = relative > 0 ? 1 : 1 - Math.min(depth, 3) * .032;
      card.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0) scale(' + scale.toFixed(4) + ')';
      card.style.visibility = relative > 1.15 || depth > 3.1 ? 'hidden' : 'visible';
      card.style.zIndex = String(i + 1);
    });
    setActive(Math.round(position));
    section.setAttribute('data-process-position', position.toFixed(3));
  }
  function queue() { if (!frame) frame = requestAnimationFrame(paint); }
  function measure() {
    staticMode = reduced.matches || innerHeight < 640;
    section.classList.toggle('process-static', staticMode);
    var height = innerHeight;
    hold = height * .16;
    step = height * (mobile.matches ? .72 : .82);
    sectionHeight = height + hold * 2 + step * (cards.length - 1);
    if (staticMode) section.style.removeProperty('--process-scroll-height');
    else section.style.setProperty('--process-scroll-height', sectionHeight + 'px');
    sectionTop = section.getBoundingClientRect().top + scrollY;
    travel = stack.getBoundingClientRect().height + (mobile.matches ? 64 : 82);
    lastStatic = null; lastPosition = -1;
    if (staticMode) cards.forEach(function (card) { card.style.visibility = 'visible'; });
    paint();
  }
  function choose(index, focus) {
    index = clamp(index, 0, cards.length - 1);
    if (focus) buttons[index].focus({preventScroll: true});
    if (staticMode) {
      setActive(index);
      cards[index].scrollIntoView({behavior: reduced.matches ? 'auto' : 'smooth', block: 'center'});
    } else {
      sectionTop = section.getBoundingClientRect().top + scrollY;
      window.scrollTo({top: sectionTop + hold + step * index, behavior: 'smooth'});
    }
  }
  buttons.forEach(function (button, index) { button.addEventListener('click', function () { choose(index, false); }); });
  section.querySelector('.process-nav').addEventListener('keydown', function (event) {
    var current = buttons.indexOf(document.activeElement), index = current;
    if (current < 0) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') index++;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') index--;
    else if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = cards.length - 1;
    else return;
    event.preventDefault(); choose(index, true);
  });
  window.addEventListener('scroll', function () {
    if (!staticMode) queue();
  }, {passive: true});
  window.addEventListener('resize', measure, {passive: true});
  if (reduced.addEventListener) reduced.addEventListener('change', measure);
  if (mobile.addEventListener) mobile.addEventListener('change', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  section.classList.add('process-ready');
  measure();
})();
