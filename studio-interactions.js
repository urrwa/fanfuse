/**
 * studio-interactions.js  v3.0 · 2026-11-28
 * Fanfuse Studios — scroll interactions
 *   1. Phive-style text-reveal (#about) — photo full-bleed BEHIND text
 *   2. Palmer-style circular orbit (#spots)
 *   3. Showcase SCROLL-driven cinematic frame expand (#showcase)
 *   4. CTA footer entrance (#cta)
 */

;(function () {
  'use strict'

  /* ─── Utility: scroll progress 0→1 of an element entering the viewport ─── */
  function scrollProgress (el, multiplier) {
    multiplier = multiplier || 1
    var rect = el.getBoundingClientRect()
    var vh = window.innerHeight
    var total = vh + rect.height * multiplier
    var gone = vh - rect.top
    return Math.min(1, Math.max(0, gone / total))
  }

  function lerp (a, b, t) { return a + (b - a) * t }

  /* ─── RAF singleton ─── */
  var _rafCBs = []
  function addRAF (fn) {
    _rafCBs.push(fn)
    if (_rafCBs.length === 1) rafTick()
  }
  function removeRAF (fn) {
    _rafCBs = _rafCBs.filter(function (f) { return f !== fn })
  }
  function rafTick () {
    _rafCBs.forEach(function (fn) { fn() })
    if (_rafCBs.length) requestAnimationFrame(rafTick)
  }

  /* ═══════════════════════════════════════════════════════════════
     1. PHIVE TEXT REVEAL — #about
        The photo is repositioned as a full-bleed BEHIND the text.
        It scales up from a contained frame and fades in as user
        scrolls the section into view.
  ═══════════════════════════════════════════════════════════════ */
  function initAboutReveal () {
    var section = document.querySelector('#about')
    if (!section) return
    var fig = section.querySelector('.studio-visual')
    var copy = section.querySelector('.studio-editorial-grid > div')
    if (!fig || !copy) return

    var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // Mark section so CSS re-layouts it as a stacked/overlay grid
    section.classList.add('phive-reveal-section')
    fig.classList.add('phive-reveal-fig')

    if (prefersReduced) return

    // Initial hidden state driven by JS
    fig.style.opacity = '0'
    fig.style.transform = 'scale(1.08) translateY(32px)'
    fig.style.transition = 'none'
    fig.style.willChange = 'transform, opacity'

    var entered = false

    function update () {
      var p = scrollProgress(section, 1.0)

      if (p < 0.04) {
        if (entered) {
          fig.style.transition = 'none'
          fig.style.opacity = '0'
          fig.style.transform = 'scale(1.08) translateY(32px)'
          entered = false
        }
        return
      }

      if (!entered) {
        entered = true
        fig.style.transition = 'opacity 1.1s cubic-bezier(0.16,1,0.3,1), transform 1.2s cubic-bezier(0.16,1,0.3,1)'
      }

      // 0.04 → 0.55: photo rises and settles
      var reveal = Math.min(1, (p - 0.04) / 0.51)
      var ty = (1 - reveal) * 32
      var scale = 1.08 - reveal * 0.08

      fig.style.opacity = Math.min(1, reveal * 1.4).toString()
      fig.style.transform = 'scale(' + scale.toFixed(3) + ') translateY(' + ty.toFixed(1) + 'px)'
    }

    addRAF(update)
  }

  /* ═══════════════════════════════════════════════════════════════
     2. PALMER ORBIT — #spots
        Scroll-driven + drag + keyboard circular arc of destination cards
        Falls back to existing carousel on mobile / reduced-motion
  ═══════════════════════════════════════════════════════════════ */
  function initOrbit () {
    var section = document.querySelector('#spots')
    if (!section) return

    var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    var origCards = Array.from(section.querySelectorAll('button.spot-film'))
    if (origCards.length < 3) return

    var TOTAL = origCards.length
    var STEP = 360 / TOTAL
    var RADIUS_X = 320
    var RADIUS_Y = 90
    var CARD_W = 192
    var CARD_H = 260

    var wrap = null
    var stage = null
    var currentAngle = 0
    var targetAngle = 0
    var cloneCards = []
    var active = false
    var dragging = false
    var didDrag = false       // true once pointer moved >6px — suppresses post-drag click
    var pendingPointerId = null
    var dragStartX = 0
    var dragStartAngle = 0

    function buildOrbit () {
      wrap = document.createElement('div')
      wrap.className = 'orbit-wrap'
      wrap.setAttribute('role', 'region')
      wrap.setAttribute('aria-label', 'Destination carousel — drag or use arrow keys')
      wrap.setAttribute('tabindex', '0')

      stage = document.createElement('div')
      stage.className = 'orbit-stage'
      wrap.appendChild(stage)

      origCards.forEach(function (orig, i) {
        var clone = document.createElement('button')
        clone.className = 'orbit-card'
        clone.type = 'button'
        clone.setAttribute('data-orbit-index', i)
        clone.setAttribute('aria-label', (orig.dataset.spotName || 'Destination') + ' — click to view film')

        // Image
        var img = orig.querySelector('img')
        if (img) {
          var ci = img.cloneNode(true)
          ci.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none'
          clone.appendChild(ci)
        } else {
          clone.style.background = '#15130F'
        }

        // Overlay
        var ov = document.createElement('div')
        ov.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;padding:16px 12px;background:linear-gradient(to bottom,transparent 50%,rgba(11,10,9,.72) 100%);z-index:2;pointer-events:none'

        var nm = document.createElement('span')
        nm.style.cssText = 'font-family:Inter,sans-serif;font-size:10px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#EDE8E0'
        nm.textContent = orig.dataset.spotName || ''

        var pl = document.createElement('span')
        pl.setAttribute('aria-hidden', 'true')
        pl.style.cssText = 'display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;border:1px solid rgba(191,159,92,.4);background:rgba(11,10,9,.35)'
        pl.innerHTML = '<svg width="11" height="11" viewBox="0 0 12 12" fill="#BF9F5C"><path d="M3 2l7 4-7 4V2z"/></svg>'

        ov.appendChild(pl)
        ov.appendChild(nm)
        clone.appendChild(ov)

        clone.addEventListener('click', function (e) {
          // If pointer was dragged, suppress this click entirely
          if (didDrag) { e.stopPropagation(); return }

          var idx = parseInt(clone.dataset.orbitIndex, 10)
          var spotName = orig.dataset.spotName || ''

          // Check whether this card is visually the front card
          var diff = idx * STEP - currentAngle
          while (diff > 180) diff -= 360
          while (diff < -180) diff += 360

          if (Math.abs(diff) < STEP * 0.6) {
            // Front card — open the player for this destination directly
            // Resolve via data-spot-name (most reliable) then fall back to index
            var target = spotName
              ? document.querySelector('.spot-film[data-spot-name="' + spotName + '"]')
              : origCards[idx]
            if (target) target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
          } else {
            // Not front yet — snap to it; next click opens the player
            targetAngle = currentAngle + diff
          }
        })

        stage.appendChild(clone)
        cloneCards.push(clone)
      })

      wrap.addEventListener('pointerdown', onPD)
      document.addEventListener('pointermove', onPM, { passive: true })
      document.addEventListener('pointerup', onPU)
      wrap.addEventListener('keydown', onKey)

      var viewport = section.querySelector('.spots-viewport')
      if (viewport) section.insertBefore(wrap, viewport)
      else section.appendChild(wrap)
    }

    function positionCards (angle) {
      cloneCards.forEach(function (card, i) {
        var deg = (i * STEP - angle + 7200) % 360
        var rad = deg * Math.PI / 180
        var x = Math.sin(rad) * RADIUS_X
        var y = -Math.cos(rad) * RADIUS_Y
        var z = Math.cos(rad)
        var scale = 0.55 + (z + 1) * 0.5 * 0.45
        var opacity = 0.22 + (z + 1) * 0.5 * 0.78
        var zIdx = Math.round((z + 1) * 50)

        card.style.transform = 'translate(calc(-50% + ' + x.toFixed(1) + 'px), calc(-50% + ' + y.toFixed(1) + 'px)) scale(' + scale.toFixed(3) + ')'
        card.style.opacity = opacity.toFixed(3)
        card.style.zIndex = zIdx
        card.style.pointerEvents = (z > 0.55) ? 'auto' : 'none'
        card.style.left = '50%'
        card.style.top = '50%'
        card.style.width = CARD_W + 'px'
        card.style.height = CARD_H + 'px'
        card.style.position = 'absolute'
      })
    }

    function snapNearest () {
      targetAngle = Math.round(targetAngle / STEP) * STEP
    }

    function onPD (e) {
      // Don't capture yet — wait for real drag movement so button clicks work
      dragging = true
      didDrag = false
      pendingPointerId = e.pointerId
      dragStartX = e.clientX
      dragStartAngle = targetAngle
      // Do NOT call setPointerCapture or preventDefault here
    }
    function onPM (e) {
      if (!dragging) return
      var dx = e.clientX - dragStartX
      if (!didDrag && Math.abs(dx) > 6) {
        // Crossed drag threshold — now capture and prevent further clicks
        didDrag = true
        try { wrap.setPointerCapture(pendingPointerId) } catch (ex) {}
      }
      if (didDrag) {
        targetAngle = dragStartAngle - dx * 0.42
      }
    }
    function onPU () {
      if (!dragging) return
      dragging = false
      if (didDrag) snapNearest()
      // didDrag stays true until after any click event that follows pointerup fires
      requestAnimationFrame(function () { didDrag = false })
    }
    function onKey (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { targetAngle -= STEP; e.preventDefault() }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { targetAngle += STEP; e.preventDefault() }
    }

    function rafLoop () {
      if (!active) return
      var scrollDeg = scrollProgress(section, 1.6) * 180
      var target = dragging ? targetAngle : lerp(scrollDeg, targetAngle, 0.4)
      currentAngle = lerp(currentAngle, target, 0.08)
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

    function check () {
      if (window.innerWidth >= 900) {
        if (!wrap) buildOrbit()
        activate()
      } else {
        deactivate()
      }
    }

    check()
    var rt
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(check, 160) })
  }

  /* ═══════════════════════════════════════════════════════════════
     3. SHOWCASE SCROLL-DRIVEN CINEMATIC EXPAND — #showcase
        A contained letterbox frame expands into full-width
        cinematic view as the section scrolls into the viewport.
        Each card opens in an expanding border-radius + scale clip.
        Click still delegates to the existing spots player.
  ═══════════════════════════════════════════════════════════════ */
  function initShowcaseExpand () {
    var section = document.querySelector('#showcase')
    if (!section) return
    var cinematicWrap = section.querySelector('#showcase-cinematic')
    var cinematicVideo = cinematicWrap ? cinematicWrap.querySelector('.showcase-cinematic-video') : null
    var cinematicLabel = cinematicWrap ? cinematicWrap.querySelector('.showcase-cinematic-label') : null
    var grid = section.querySelector('.film-grid')
    var cards = Array.from(section.querySelectorAll('.film-card'))
    if (!grid || cards.length < 2) return

    section.classList.add('showcase-expand-ready')

    var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // ── Scroll-driven cinematic video frame ──
    // Frame starts contained (72% wide, border-radius 20px)
    // and expands to full width (100%) with radius → 6px as section scrolls in.
    if (cinematicWrap && !prefersReduced) {
      function updateCinematic () {
        var p = scrollProgress(section, 0.9)
        var t = Math.min(1, Math.max(0, (p - 0.08) / 0.55))

        // Width: 72% → 100%
        var pct = 72 + t * 28
        // Border radius: 20px → 6px
        var radius = 20 - t * 14

        cinematicWrap.style.width = pct.toFixed(1) + '%'
        cinematicWrap.style.borderRadius = radius.toFixed(1) + 'px'
      }
      addRAF(updateCinematic)
    } else if (cinematicWrap && prefersReduced) {
      // Static: fully expanded for reduced-motion users
      cinematicWrap.style.width = '100%'
      cinematicWrap.style.borderRadius = '6px'
    }

    // ── Sync cinematic video src to hovered/active film card ──
    // Map spot names to local video files via existing spot-film buttons
    function getLocalSrc (spotName) {
      var btn = document.querySelector('.spot-film[data-spot-name="' + spotName + '"]')
      return btn ? (btn.dataset.localSrc || '') : ''
    }

    function setCinematicSpot (spotName) {
      if (!cinematicVideo) return
      var src = getLocalSrc(spotName)
      if (src && cinematicVideo.getAttribute('src') !== src) {
        cinematicVideo.setAttribute('src', src)
        cinematicVideo.load()
        cinematicVideo.play().catch(function () {})
      }
      if (cinematicLabel) {
        cinematicLabel.textContent = spotName + ' · showreel'
      }
    }

    // ── Individual card: hover to preview in cinematic frame, click to open player ──
    cards.forEach(function (card) {
      var spotName = card.dataset.filmSpot || ''

      card.addEventListener('mouseenter', function () {
        cards.forEach(function (c) { c.classList.remove('film-expanded') })
        card.classList.add('film-expanded')
        if (spotName) setCinematicSpot(spotName)
      })

      card.addEventListener('focus', function () {
        cards.forEach(function (c) { c.classList.remove('film-expanded') })
        card.classList.add('film-expanded')
        if (spotName) setCinematicSpot(spotName)
      })

      card.addEventListener('mouseleave', function () {
        setTimeout(function () {
          if (!card.matches(':hover')) card.classList.remove('film-expanded')
        }, 60)
      })

      // Click → open player via existing spot-film button
      card.addEventListener('click', function (e) {
        var target = document.querySelector('.spot-film[data-spot-name="' + spotName + '"]')
        if (target) {
          e.stopPropagation()
          target.click()
        }
      })
    })

    // Collapse on outside click
    document.addEventListener('click', function (e) {
      if (!section.contains(e.target)) {
        cards.forEach(function (c) { c.classList.remove('film-expanded') })
      }
    })
  }

  /* ═══════════════════════════════════════════════════════════════
     4. CTA FOOTER ENTRANCE — #cta
  ═══════════════════════════════════════════════════════════════ */
  function initFooterEntrance () {
    var cta = document.querySelector('#cta, .footer-invitation')
    if (!cta) return

    var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    cta.classList.add('cta-entrance')

    var items = [
      cta.querySelector('h2'),
      cta.querySelector('p, .footer-invitation-copy'),
      cta.querySelector('a.footer-apply, a[href*="apply"]')
    ].filter(Boolean)

    items.forEach(function (el, i) {
      el.classList.add('cta-entrance-item')
      el.style.transitionDelay = (i * 0.14) + 's'
    })

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          cta.classList.add('cta-entered')
          io.disconnect()
        }
      })
    }, { threshold: 0.15 })

    io.observe(cta)
  }

  /* ─── BOOT ─── */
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
