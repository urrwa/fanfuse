/**
 * studio-interactions.js  v2.0 · 2026-11-28
 * Fanfuse Studios — scroll interactions
 *   1. Phive-style text-reveal (#about)
 *   2. Palmer-style circular orbit (#spots)
 *   3. Showcase cinematic expand (#showcase)
 *   4. CTA footer entrance (#cta / .footer-invitation)
 *
 * Constraints:
 *   - never breaks existing carousel JS or spots player dialog
 *   - reduced-motion safe
 *   - mobile: orbit degrades to existing carousel, no horizontal overflow
 *   - keyboard navigable
 */

;(function () {
  'use strict'

  /* ─── Utility: scroll progress (0–1) of an element through the viewport ─── */
  function scrollProgress (el, multiplier) {
    multiplier = multiplier || 1
    const rect = el.getBoundingClientRect()
    const vh = window.innerHeight
    const total = vh + rect.height * multiplier
    const gone = vh - rect.top
    return Math.min(1, Math.max(0, gone / total))
  }

  /* ─── Utility: lerp ─── */
  function lerp (a, b, t) { return a + (b - a) * t }

  /* ─── Utility: RAF loop singleton ─── */
  var _rafCallbacks = []
  function addRAF (fn) {
    _rafCallbacks.push(fn)
    if (_rafCallbacks.length === 1) tick()
  }
  function removeRAF (fn) {
    _rafCallbacks = _rafCallbacks.filter(function (f) { return f !== fn })
  }
  function tick () {
    _rafCallbacks.forEach(function (fn) { fn() })
    if (_rafCallbacks.length) requestAnimationFrame(tick)
  }

  /* ═══════════════════════════════════════════════
     1. PHIVE TEXT REVEAL — #about
        Photo rises from behind text as user scrolls in
  ═══════════════════════════════════════════════ */
  function initAboutReveal () {
    var section = document.querySelector('#about')
    if (!section) return

    var fig = section.querySelector('.studio-visual')
    if (!fig) return

    // Respect reduced motion
    var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    // Attach classes
    section.classList.add('phive-reveal-section')
    fig.classList.add('phive-reveal-fig')

    // Initial hidden state
    fig.style.opacity = '0'
    fig.style.transform = 'translateY(60px) scale(1.06)'
    fig.style.willChange = 'transform, opacity'
    fig.style.transition = 'none'

    var entered = false

    function update () {
      var p = scrollProgress(section, 1.2)

      if (p < 0.05) {
        fig.style.opacity = '0'
        fig.style.transform = 'translateY(60px) scale(1.06)'
        entered = false
        return
      }

      if (!entered) {
        entered = true
        // Let CSS transition take over for the first entrance
        fig.style.transition = 'opacity 0.9s cubic-bezier(0.16,1,0.3,1), transform 0.9s cubic-bezier(0.16,1,0.3,1)'
      }

      // 0.05–0.5: reveal
      var reveal = Math.min(1, (p - 0.05) / 0.45)
      var ty = (1 - reveal) * 60
      var scale = 1.06 - reveal * 0.06

      fig.style.opacity = reveal.toString()
      fig.style.transform = 'translateY(' + ty + 'px) scale(' + scale + ')'
    }

    addRAF(update)
  }

  /* ═══════════════════════════════════════════════
     2. PALMER ORBIT — #spots
        Scroll-driven circular arc of destination cards
        Falls back to existing carousel on mobile
  ═══════════════════════════════════════════════ */
  function initOrbit () {
    var section = document.querySelector('#spots')
    if (!section) return

    var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    var origCards = Array.from(section.querySelectorAll('button.spot-film'))
    if (origCards.length < 3) return

    var TOTAL = origCards.length
    var STEP = 360 / TOTAL
    var RADIUS_X = 320   // horizontal radius (px)
    var RADIUS_Y = 90    // vertical squash — flattened ellipse depth
    var CARD_W = 192
    var CARD_H = 260

    var wrap, stage
    var currentAngle = 0
    var targetAngle = 0
    var cloneCards = []
    var active = false
    var dragging = false
    var dragStartX = 0
    var dragStartAngle = 0

    function buildOrbit () {
      // Container
      wrap = document.createElement('div')
      wrap.className = 'orbit-wrap'
      wrap.setAttribute('aria-label', 'Destination destinations carousel — drag or use arrow keys')
      wrap.setAttribute('role', 'region')

      stage = document.createElement('div')
      stage.className = 'orbit-stage'
      wrap.appendChild(stage)

      // Clone each original card
      origCards.forEach(function (orig, i) {
        var clone = document.createElement('button')
        clone.className = 'orbit-card'
        clone.setAttribute('type', 'button')
        clone.setAttribute('data-orbit-index', i)
        clone.setAttribute('aria-label', (orig.dataset.spotName || 'Destination') + ' — click to view film')

        // Pull image
        var img = orig.querySelector('img')
        if (img) {
          var ci = img.cloneNode(true)
          ci.style.position = 'absolute'
          ci.style.inset = '0'
          ci.style.width = '100%'
          ci.style.height = '100%'
          ci.style.objectFit = 'cover'
          clone.appendChild(ci)
        } else {
          // Fallback: coloured placeholder
          clone.style.background = '#15130F'
        }

        // Label overlay
        var overlay = document.createElement('div')
        overlay.style.cssText = [
          'position:absolute', 'inset:0', 'display:flex',
          'flex-direction:column', 'align-items:center',
          'justify-content:flex-end', 'gap:8px', 'padding:16px 12px',
          'background:linear-gradient(to bottom,transparent 50%,rgba(11,10,9,.72) 100%)',
          'z-index:2'
        ].join(';')

        var nameEl = document.createElement('span')
        nameEl.style.cssText = [
          'font-family:Inter,sans-serif', 'font-size:10px',
          'font-weight:600', 'letter-spacing:.14em',
          'text-transform:uppercase', 'color:#EDE8E0'
        ].join(';')
        nameEl.textContent = orig.dataset.spotName || ''

        var playEl = document.createElement('span')
        playEl.setAttribute('aria-hidden', 'true')
        playEl.style.cssText = [
          'display:flex', 'align-items:center', 'justify-content:center',
          'width:40px', 'height:40px', 'border-radius:50%',
          'border:1px solid rgba(191,159,92,.45)',
          'background:rgba(11,10,9,.38)'
        ].join(';')
        playEl.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="#BF9F5C"><path d="M3 2l7 4-7 4V2z"/></svg>'

        overlay.appendChild(playEl)
        overlay.appendChild(nameEl)
        clone.appendChild(overlay)

        // Click: rotate to this card first; if already front, delegate to original
        clone.addEventListener('click', function () {
          var idx = parseInt(clone.dataset.orbitIndex, 10)
          var angleDiff = idx * STEP - targetAngle
          // Normalise to [-180, 180]
          while (angleDiff > 180) angleDiff -= 360
          while (angleDiff < -180) angleDiff += 360

          if (Math.abs(angleDiff) < STEP / 2) {
            // Already front — delegate
            var orig2 = origCards[idx]
            if (orig2) orig2.click()
          } else {
            targetAngle = idx * STEP
          }
        })

        stage.appendChild(clone)
        cloneCards.push(clone)
      })

      // Drag on wrap
      wrap.addEventListener('pointerdown', onPointerDown)
      document.addEventListener('pointermove', onPointerMove, { passive: true })
      document.addEventListener('pointerup', onPointerUp)

      // Keyboard on wrap
      wrap.setAttribute('tabindex', '0')
      wrap.addEventListener('keydown', onKey)

      // Insert before the existing viewport (keep orig in DOM)
      var viewport = section.querySelector('.spots-viewport')
      if (viewport) {
        section.insertBefore(wrap, viewport)
      } else {
        section.appendChild(wrap)
      }
    }

    function positionCards (angle) {
      cloneCards.forEach(function (card, i) {
        var deg = (i * STEP - angle + 3600) % 360
        // Convert deg → radians for sin/cos
        var rad = deg * Math.PI / 180
        var x = Math.sin(rad) * RADIUS_X
        var y = -Math.cos(rad) * RADIUS_Y   // negative: front card is up

        // Z depth: front = cos(rad) ≈ 1, back = -1
        var z = Math.cos(rad)   // 1 at front, -1 at back

        // Visual weight
        var scale = 0.55 + (z + 1) * 0.5 * 0.45   // 0.55 – 1.0
        var opacity = 0.22 + (z + 1) * 0.5 * 0.78  // 0.22 – 1.0
        var zIndex = Math.round((z + 1) * 50)        // 0 – 100

        card.style.transform = [
          'translate(-50%, -50%)',
          'translate(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px)',
          'scale(' + scale.toFixed(3) + ')'
        ].join(' ')
        card.style.opacity = opacity.toFixed(3)
        card.style.zIndex = zIndex
        card.style.pointerEvents = (z > 0.6) ? 'auto' : 'none'
        card.style.left = '50%'
        card.style.top = '50%'
        card.style.width = CARD_W + 'px'
        card.style.height = CARD_H + 'px'
        card.style.position = 'absolute'
      })
    }

    function snapToNearest () {
      // Find nearest step
      var nearest = Math.round(targetAngle / STEP) * STEP
      targetAngle = nearest
    }

    /* pointer drag */
    function onPointerDown (e) {
      dragging = true
      dragStartX = e.clientX
      dragStartAngle = targetAngle
      wrap.setPointerCapture(e.pointerId)
      e.preventDefault()
    }
    function onPointerMove (e) {
      if (!dragging) return
      var dx = e.clientX - dragStartX
      targetAngle = dragStartAngle - dx * 0.4
    }
    function onPointerUp () {
      if (!dragging) return
      dragging = false
      snapToNearest()
    }

    /* keyboard */
    function onKey (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        targetAngle -= STEP
        e.preventDefault()
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        targetAngle += STEP
        e.preventDefault()
      }
    }

    /* scroll drive */
    function getScrollAngle () {
      var p = scrollProgress(section, 1.6)
      return p * 180
    }

    function rafLoop () {
      if (!active) return

      if (!dragging) {
        // Mix scroll + user target
        var scrollAngle = getScrollAngle()
        var blended = scrollAngle + (targetAngle - scrollAngle) * 0.5
        currentAngle = lerp(currentAngle, blended, 0.07)
      } else {
        currentAngle = lerp(currentAngle, targetAngle, 0.12)
      }

      positionCards(currentAngle)
    }

    function activate () {
      if (active) return
      active = true
      section.classList.add('orbit-active')
      addRAF(rafLoop)
    }

    function deactivate () {
      if (!active) return
      active = false
      section.classList.remove('orbit-active')
      removeRAF(rafLoop)
    }

    function checkBreakpoint () {
      if (window.innerWidth >= 900) {
        if (!wrap) buildOrbit()
        activate()
      } else {
        deactivate()
      }
    }

    checkBreakpoint()

    var resizeTimer
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(checkBreakpoint, 180)
    })
  }

  /* ═══════════════════════════════════════════════
     3. SHOWCASE CINEMATIC EXPAND — #showcase
        Hovered/focused card "opens" wider; click
        delegates to the existing spots player dialog
  ═══════════════════════════════════════════════ */
  function initShowcaseExpand () {
    var section = document.querySelector('#showcase')
    if (!section) return

    var cards = Array.from(section.querySelectorAll('.film-card'))
    if (cards.length < 2) return

    section.classList.add('showcase-expand-ready')

    // Inject SVG play icon into each card if not present
    cards.forEach(function (card) {
      if (!card.querySelector('.film-play')) {
        var btn = document.createElement('span')
        btn.className = 'film-play'
        btn.setAttribute('aria-hidden', 'true')
        btn.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M4 2.5l9 5.5-9 5.5V2.5z" fill="currentColor"/></svg>'
        card.appendChild(btn)
      }

      // Hover expand
      card.addEventListener('mouseenter', function () {
        cards.forEach(function (c) { c.classList.remove('film-expanded') })
        card.classList.add('film-expanded')
      })

      card.addEventListener('focus', function () {
        cards.forEach(function (c) { c.classList.remove('film-expanded') })
        card.classList.add('film-expanded')
      })

      card.addEventListener('mouseleave', function () {
        // Keep expanded briefly for smooth UX
        setTimeout(function () {
          if (!card.matches(':hover')) {
            card.classList.remove('film-expanded')
          }
        }, 80)
      })

      // Click: find matching spot-film and delegate
      card.addEventListener('click', function (e) {
        // Don't prevent — just delegate
        var spotName = card.dataset.filmSpot || ''
        var target = document.querySelector(
          '.spot-film[data-spot-name="' + spotName + '"]'
        )
        if (target) {
          target.click()
        }
      })
    })

    // Collapse on clicking outside
    document.addEventListener('click', function (e) {
      if (!section.contains(e.target)) {
        cards.forEach(function (c) { c.classList.remove('film-expanded') })
      }
    })
  }

  /* ═══════════════════════════════════════════════
     4. CTA FOOTER ENTRANCE — #cta
        Children stagger in on scroll entrance
  ═══════════════════════════════════════════════ */
  function initFooterEntrance () {
    var cta = document.querySelector('#cta, .footer-invitation')
    if (!cta) return

    var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    cta.classList.add('cta-entrance')

    // Pick the main children to stagger
    var items = [
      cta.querySelector('h2'),
      cta.querySelector('p, .footer-invitation-copy'),
      cta.querySelector('a, .footer-apply')
    ].filter(Boolean)

    items.forEach(function (el, i) {
      el.classList.add('cta-entrance-item')
      el.style.transitionDelay = (i * 0.14) + 's'
    })

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          cta.classList.add('cta-entered')
          io.disconnect()
        }
      })
    }, { threshold: 0.18 })

    io.observe(cta)
  }

  /* ═══════════════════════════════════════════════
     BOOT
  ═══════════════════════════════════════════════ */
  function init () {
    initAboutReveal()
    initOrbit()
    initShowcaseExpand()
    initFooterEntrance()
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
