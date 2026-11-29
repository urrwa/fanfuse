(function(){
  'use strict';
  var reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
  var cards=Array.from(document.querySelectorAll('.process-editorial-step'));
  var links=Array.from(document.querySelectorAll('.process-editorial-links a'));
  function activate(id){links.forEach(function(link){var selected=link.hash==='#'+id;link.classList.toggle('is-current',selected);if(selected)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current');});}
  if(cards.length)activate(cards[0].id);
  if('IntersectionObserver' in window){
    var observer=new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.isIntersecting)activate(entry.target.id);});},{rootMargin:'-18% 0px -45% 0px',threshold:0});
    cards.forEach(function(card){observer.observe(card);});
    if(!reduced.matches){
      document.documentElement.classList.add('refinement-motion');
      var reveal=new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.isIntersecting){entry.target.classList.add('is-visible');reveal.unobserve(entry.target);}});},{rootMargin:'0px 0px 80px 0px',threshold:.06});
      document.querySelectorAll('.refinement-enter').forEach(function(item){reveal.observe(item);});
    }
  }
})();
