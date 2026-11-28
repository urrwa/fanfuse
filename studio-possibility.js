(function(){
  'use strict';
  var section=document.querySelector('#problem.possibility-portrait');
  if(!section)return;
  var photo=section.querySelector('.possibility-photo');
  if(!photo)return;
  var reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
  var mobile=window.matchMedia('(max-width:760px)');
  var frame=0,visible=true,lastOffset=null;
  function paint(){
    frame=0;
    if(!visible&&!reduced.matches)return;
    var rect=section.getBoundingClientRect();
    var vh=window.innerHeight;
    var progress=Math.max(0,Math.min(1,(vh-rect.top)/(rect.height+vh)));
    // Desktop mirrors the reference's +/-20% overscan. Phones pan within a held viewport.
    var offset=reduced.matches?0:mobile.matches?(0.5-progress)*vh*.8:(progress-.5)*rect.height*.4;
    var value=offset.toFixed(2)+'px';
    if(value!==lastOffset){photo.style.setProperty('--possibility-photo-y',value);lastOffset=value;}
    section.setAttribute('data-portrait-progress',progress.toFixed(3));
  }
  function queue(){if(!frame)frame=window.requestAnimationFrame(paint);}
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){visible=entries[0].isIntersecting;if(visible)queue();},{rootMargin:'200px 0px'}).observe(section);
  }
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue,{passive:true});
  photo.addEventListener('load',queue);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(queue);
  if(reduced.addEventListener)reduced.addEventListener('change',queue);
  if(mobile.addEventListener)mobile.addEventListener('change',queue);
  paint();
})();
