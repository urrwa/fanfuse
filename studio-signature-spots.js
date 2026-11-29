(function(){
  'use strict';
  var section=document.getElementById('signature-spots');
  if(!section)return;
  var track=section.querySelector('.signature-track');
  var cards=Array.from(track.querySelectorAll('.signature-card'));
  var dots=Array.from(section.querySelectorAll('.signature-dot'));
  var count=cards.length;if(!count)return;
  var reduced=matchMedia('(prefers-reduced-motion:reduce)');
  var active=0,step=0,span=0,frame=0,settle=0,resetting=false,hovered=false,focused=false,near=false;
  var pointer=null,originX=0,originScroll=0,dragged=false,ignoreClick=false;
  // Two hidden copies make the reference's continuous loop seamless.
  var before=document.createDocumentFragment(),after=document.createDocumentFragment();
  cards.forEach(function(card){
    [before,after].forEach(function(fragment){var clone=card.cloneNode(true);clone.setAttribute('aria-hidden','true');clone.setAttribute('tabindex','-1');clone.removeAttribute('id');clone.addEventListener('click',function(){if(!ignoreClick)card.click();});fragment.appendChild(clone);});
  });
  track.insertBefore(before,cards[0]);track.appendChild(after);
  function mark(index){active=((index%count)+count)%count;dots.forEach(function(dot,i){dot.setAttribute('aria-current',String(i===active));});}
  function jump(left){resetting=true;var behavior=track.style.scrollBehavior,snap=track.style.scrollSnapType;track.style.scrollBehavior='auto';track.style.scrollSnapType='none';track.scrollLeft=left;requestAnimationFrame(function(){track.style.scrollBehavior=behavior;track.style.scrollSnapType=snap;resetting=false;});}
  function measure(){step=cards[0].getBoundingClientRect().width;span=step*count;if(span)jump(span+active*step);}
  function normalize(){if(!span||resetting||pointer!==null)return;var left=track.scrollLeft;if(left<span*.5)jump(left+span);else if(left>span*1.5)jump(left-span);}
  function paint(){frame=0;if(step)mark(Math.round(track.scrollLeft/step));clearTimeout(settle);settle=setTimeout(normalize,170);}
  function move(index){if(!step)return;normalize();track.scrollTo({left:span+index*step,behavior:reduced.matches?'auto':'smooth'});mark(index);}
  track.addEventListener('scroll',function(){if(!frame)frame=requestAnimationFrame(paint);},{passive:true});
  track.addEventListener('scrollend',normalize);
  dots.forEach(function(dot,index){dot.addEventListener('click',function(){move(index);});});
  track.addEventListener('keydown',function(event){if(event.key==='ArrowRight'){event.preventDefault();move((active+1)%count);}else if(event.key==='ArrowLeft'){event.preventDefault();move((active-1+count)%count);}else if(event.key==='Home'){event.preventDefault();move(0);}else if(event.key==='End'){event.preventDefault();move(count-1);}});
  section.addEventListener('mouseenter',function(){hovered=true;});section.addEventListener('mouseleave',function(){hovered=false;});
  section.addEventListener('focusin',function(){focused=true;});section.addEventListener('focusout',function(event){focused=Boolean(event.relatedTarget&&section.contains(event.relatedTarget));});
  track.addEventListener('pointerdown',function(event){if(event.pointerType!=='mouse'||event.button!==0)return;pointer=event.pointerId;originX=event.clientX;originScroll=track.scrollLeft;dragged=false;ignoreClick=false;});
  track.addEventListener('pointermove',function(event){if(event.pointerId!==pointer)return;var delta=event.clientX-originX;if(Math.abs(delta)>7){dragged=true;ignoreClick=true;track.classList.add('is-dragging');if(!track.hasPointerCapture(pointer))track.setPointerCapture(pointer);}if(dragged){event.preventDefault();track.scrollLeft=originScroll-delta;}});
  function release(event){if(event.pointerId!==pointer)return;var id=pointer;pointer=null;track.classList.remove('is-dragging');if(track.hasPointerCapture(id))track.releasePointerCapture(id);if(dragged){var index=Math.round(track.scrollLeft/step);track.scrollTo({left:index*step,behavior:reduced.matches?'auto':'smooth'});}setTimeout(function(){ignoreClick=false;},0);}
  track.addEventListener('pointerup',release);track.addEventListener('pointercancel',release);
  track.addEventListener('click',function(event){if(ignoreClick){event.preventDefault();event.stopPropagation();}},true);
  if('IntersectionObserver' in window)new IntersectionObserver(function(entries){near=entries[0].isIntersecting;},{rootMargin:'150px 0px'}).observe(section);else near=true;
  setInterval(function(){if(!near||reduced.matches||document.hidden||hovered||focused||pointer!==null||document.querySelector('dialog[open]'))return;normalize();track.scrollBy({left:step,behavior:'smooth'});},4500);
  window.addEventListener('resize',measure,{passive:true});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(measure);
  measure();mark(0);
})();
