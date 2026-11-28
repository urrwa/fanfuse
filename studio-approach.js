(function(){
  'use strict';
  var section=document.getElementById('stats');
  var reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
  if(section&&section.classList.contains('studio-approach')){
    var cards=Array.from(section.querySelectorAll('.approach-card'));
    var frame=0,visible=new Set();
    function paint(){
      frame=0;
      visible.forEach(function(card){
        var rect=card.getBoundingClientRect();
        var progress=(window.innerHeight/2-rect.top-rect.height/2)/(window.innerHeight+rect.height);
        var offset=reduced.matches?0:Math.max(-16,Math.min(16,progress*38));
        card.style.setProperty('--approach-photo-y',offset.toFixed(2)+'px');
      });
    }
    function queue(){if(!frame)frame=requestAnimationFrame(paint);}
    if('IntersectionObserver' in window){
      var observer=new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.isIntersecting)visible.add(entry.target);else visible.delete(entry.target);});queue();},{rootMargin:'80px 0px'});
      cards.forEach(function(card){observer.observe(card);});
      window.addEventListener('scroll',queue,{passive:true});
      window.addEventListener('resize',queue,{passive:true});
    }
    if(reduced.addEventListener)reduced.addEventListener('change',queue);
    cards.forEach(function(card){
      card.addEventListener('click',function(event){
        if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button)return;
        var tab=document.getElementById(card.getAttribute('data-service-target'));
        var services=document.getElementById('services');
        if(!tab||!services||!services.classList.contains('services-ready'))return;
        event.preventDefault();
        tab.click();
        if(services.classList.contains('services-unpinned'))services.scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'start'});
      });
    });
  }
  // Keep autoplay muted. An audio control is offered only when the source has audio.
  var sequence=document.getElementById('scroll-sequence');
  var video=sequence&&sequence.querySelector('video');
  if(!video)return;
  var sound=document.createElement('button');
  sound.className='reel-sound';sound.type='button';sound.hidden=true;
  sound.setAttribute('aria-pressed','false');sound.setAttribute('aria-label','Turn reel sound on');
  sound.innerHTML='<span class="reel-sound-label">Sound off</span><span class="reel-sound-track" aria-hidden="true"></span>';
  sequence.querySelector('.scroll-scene').appendChild(sound);
  function audioAvailable(){
    return video.hasAttribute('data-has-audio')||video.mozHasAudio===true||!!(video.audioTracks&&video.audioTracks.length)||Number(video.webkitAudioDecodedByteCount)>0;
  }
  function syncSound(){
    if(audioAvailable()){sound.hidden=false;sequence.removeAttribute('aria-hidden');}
    var playing=!video.muted;
    sound.setAttribute('aria-pressed',String(playing));
    sound.setAttribute('aria-label',playing?'Turn reel sound off':'Turn reel sound on');
    sound.querySelector('.reel-sound-label').textContent=playing?'Sound on':'Sound off';
  }
  ['loadedmetadata','loadeddata','canplay','playing','timeupdate','volumechange'].forEach(function(name){video.addEventListener(name,syncSound);});
  sound.addEventListener('click',function(){video.muted=!video.muted;if(!video.muted){video.volume=1;var play=video.play();if(play&&play.catch)play.catch(function(){video.muted=true;syncSound();});}syncSound();});
  syncSound();
})();
