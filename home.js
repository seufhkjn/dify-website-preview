// Observe the real navigation height, including changes after fonts load.
const shell = document.querySelector('.site-shell');
const header = shell.querySelector('.site-header');
function updateHeroArtPosition() {
  const hero = document.querySelector('.hero');
  const container = hero?.querySelector('.container');
  if (!hero || !container) return;
  if (!SiteLayout.isDesktop()) {
    hero.style.removeProperty('--hero-art-right');
    return;
  }
  // Align with the content edge, excluding the Container’s right padding.
  const containerPaddingRight = Number.parseFloat(getComputedStyle(container).paddingRight) || 0;
  const right = hero.getBoundingClientRect().right - container.getBoundingClientRect().right + containerPaddingRight;
  hero.style.setProperty('--hero-art-right', `${right}px`);
}
function updateVideoPosition() {
  const heroContent = document.querySelector('.hero > .container');
  const videoContainer = document.querySelector('.video-container');
  if (!heroContent || !videoContainer) return;
  if (!SiteLayout.isDesktop()) {
    shell.style.removeProperty('--video-content-offset');
    return;
  }
  // Anchor the final card top to the actual copy bounds, independent of scroll.
  const targetTop = heroContent.getBoundingClientRect().bottom + 60;
  const containerTop = videoContainer.getBoundingClientRect().top;
  shell.style.setProperty('--video-content-offset', `${targetTop - containerTop}px`);
}
// Keep the small-screen first viewport stable when browser chrome collapses.
// A new width or orientation represents a real layout change, not scrolling.
let smallScreenViewport = null;
function updateViewportLayout() {
  const viewport = document.documentElement.clientWidth;
  const scale = Math.min(1, viewport / 390);
  shell.style.width = scale < 1 ? '390px' : '';
  shell.style.zoom = scale < 1 ? String(scale) : '';
  shell.style.setProperty('--navigation-width', scale < 1 ? '390px' : '100%');
  shell.style.setProperty('--navigation-height', `${header.offsetHeight}px`);
  if (!SiteLayout.isDesktop()) {
    const orientation = window.screen.orientation?.type
      ?? (typeof window.orientation === 'number' ? window.orientation : null);
    if (!smallScreenViewport || smallScreenViewport.width !== viewport
      || smallScreenViewport.orientation !== orientation) {
      smallScreenViewport = { width: viewport, height: window.innerHeight, orientation };
    }
    // Also compensate the complete-layout zoom below 390px.
    shell.style.setProperty('--viewport-height', `${smallScreenViewport.height / scale}px`);
  } else {
    smallScreenViewport = null;
    shell.style.removeProperty('--viewport-height');
  }
  updateHeroArtPosition();
  updateVideoPosition();
}
updateViewportLayout();
new ResizeObserver(updateViewportLayout).observe(header);
window.addEventListener('resize', updateViewportLayout);
window.visualViewport?.addEventListener('resize', updateViewportLayout);
const heroContent = document.querySelector('.hero > .container');
if (heroContent) new ResizeObserver(() => {
  updateHeroArtPosition();
  updateVideoPosition();
}).observe(heroContent);
document.fonts.ready.then(updateVideoPosition);

// Play one reversible entrance: enter at 100px; reverse only at the page top.
const videoViewport = SiteLayout.matchMedia('(min-width: 1024px)');
const reducedVideoMotion = SiteLayout.matchMedia('(prefers-reduced-motion: reduce)');
const videoCard = document.querySelector('.video-card');
const videoRoot = document.documentElement;
let videoAnimation = null;
let videoVisible = false;

function updateVideoReveal() {
  if (!videoCard) return;
  if (!videoViewport.matches) {
    videoAnimation?.cancel();
    videoAnimation = null;
    videoVisible = false;
    videoRoot.classList.remove('video-has-entered', 'video-is-animating');
    return;
  }
  if (!videoAnimation) {
    videoAnimation = videoCard.animate([
      { transform: 'translateY(96px)', opacity: 0 },
      { transform: 'translateY(0)', opacity: 1 },
    ], { duration: 750, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' });
    videoAnimation.pause();
    videoAnimation.currentTime = 0;
    videoAnimation.onfinish = () => videoRoot.classList.remove('video-is-animating');
  }

  const scrollPosition = Math.max(0, window.scrollY);
  const nextVisible = scrollPosition >= 100 ? true : scrollPosition === 0 ? false : videoVisible;
  if (nextVisible === videoVisible) return;
  videoVisible = nextVisible;
  videoRoot.classList.toggle('video-has-entered', videoVisible);
  if (reducedVideoMotion.matches) {
    videoAnimation.pause();
    videoAnimation.currentTime = videoVisible ? 750 : 0;
    videoRoot.classList.remove('video-is-animating');
  } else {
    videoRoot.classList.add('video-is-animating');
    videoAnimation.updatePlaybackRate(videoVisible ? 1 : -1);
    videoAnimation.play();
  }
}
updateVideoReveal();
window.addEventListener('scroll', updateVideoReveal, { passive: true });
videoViewport.addEventListener('change', updateVideoReveal);

// Keep entrance translation separate from the centered hover-scale transform.
const clientWall = document.querySelector('.client-wall');
if (clientWall) {
  const logos = [...clientWall.querySelectorAll('.client-logos .client-logo')];
  const testimonials = [...clientWall.querySelectorAll('.client-quote')];
  const animatedQuotesViewport = SiteLayout.matchMedia('(min-width: 1024px)');
  const reducedMotion = SiteLayout.matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Set();
  let armed = true;
  let initial = true;
  let previousScroll = window.scrollY;
  let pendingFrame = false;

  function showClients() {
    animations.forEach(animation => animation.cancel());
    animations.clear();
    clientWall.classList.remove('is-entrance-pending');
  }

  function animateClient(element, delay) {
    const entrance = element.animate([
      { translate: '0 40px', opacity: 0 },
      { translate: '0 0', opacity: 1 },
    ], { duration: 650, delay, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' });
    animations.add(entrance);
    entrance.onfinish = () => {
      animations.delete(entrance);
      entrance.cancel();
    };
  }

  function playClients() {
    showClients();
    const logoStagger = 60;
    const entranceItems = animatedQuotesViewport.matches ? [...logos, ...testimonials] : logos;
    entranceItems.forEach((item, index) => animateClient(item, index * logoStagger));
  }

  function updateClientEntrance() {
    pendingFrame = false;
    const scroll = window.scrollY;
    const movingDown = scroll > previousScroll;
    previousScroll = scroll;
    const firstUpdate = initial;
    initial = false;
    if (reducedMotion.matches) {
      showClients();
      armed = false;
      return;
    }
    const bounds = clientWall.getBoundingClientRect();
    if (bounds.top >= window.innerHeight) {
      // Rearm only while completely below the viewport; upward visits stay still.
      if (!armed || firstUpdate) {
        showClients();
        clientWall.classList.add('is-entrance-pending');
        armed = true;
      }
    } else if (bounds.bottom <= 0) {
      showClients();
      armed = false;
    } else if (armed && (movingDown || firstUpdate) && bounds.top <= window.innerHeight * .9) {
      armed = false;
      playClients();
    }
  }

  function scheduleClientEntrance() {
    if (pendingFrame) return;
    pendingFrame = true;
    requestAnimationFrame(updateClientEntrance);
  }

  updateClientEntrance();
  window.addEventListener('scroll', scheduleClientEntrance, { passive: true });
  window.addEventListener('resize', scheduleClientEntrance);
  window.addEventListener('pageshow', scheduleClientEntrance);
  reducedMotion.addEventListener('change', scheduleClientEntrance);
  animatedQuotesViewport.addEventListener('change', () => {
    if (!animatedQuotesViewport.matches) {
      animations.forEach(animation => {
        if (animation.effect.target.closest('.client-quotes')) {
          animation.cancel();
          animations.delete(animation);
        }
      });
    }
    scheduleClientEntrance();
  });
}

// Cards keep their grid positions while a temporary pointer offset follows the mouse.
const editionsDragViewport = SiteLayout.matchMedia('(min-width: 1024px)');
document.querySelectorAll('.edition-card').forEach(card => {
  let drag = null;

  function releaseCard() {
    if (!drag) return;
    const pointerId = drag.pointerId;
    drag = null;
    card.classList.remove('is-dragging');
    card.style.removeProperty('--card-drag-x');
    card.style.removeProperty('--card-drag-y');
    if (card.hasPointerCapture(pointerId)) card.releasePointerCapture(pointerId);
  }

  card.addEventListener('pointerdown', event => {
    if (!editionsDragViewport.matches || event.pointerType !== 'mouse' || event.button !== 0 || drag) return;
    if (event.target.closest('button, a, input, textarea, select, [contenteditable="true"]')) return;
    event.preventDefault();
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    card.setPointerCapture(event.pointerId);
    card.classList.add('is-dragging');
  });
  card.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    card.style.setProperty('--card-drag-x', `${event.clientX - drag.x}px`);
    card.style.setProperty('--card-drag-y', `${event.clientY - drag.y}px`);
  });
  const endPointerDrag = event => {
    if (drag && event.pointerId === drag.pointerId) releaseCard();
  };
  card.addEventListener('pointerup', endPointerDrag);
  card.addEventListener('pointercancel', endPointerDrag);
  card.addEventListener('lostpointercapture', endPointerDrag);
  window.addEventListener('blur', releaseCard);
  editionsDragViewport.addEventListener('change', releaseCard);
});

// Replay only on downward approaches. Reset invisibly once the grid is below the viewport.
document.querySelectorAll('.editions-grid, [data-edition-entrance]').forEach(editionsGrid => {
  const entranceSection = editionsGrid.closest('section');
  const hasNestedItems = !!editionsGrid.querySelector('[data-edition-item]');
  const sequential = editionsGrid.dataset.editionEntrance === 'sequence';
  const sequenceGap = 240;
  const entrances = [...editionsGrid.querySelectorAll('.edition-card, .cloud-plan-card, .cloud-approach-card, [data-edition-item]')].map(card => {
    const wrapper = document.createElement('div');
    wrapper.className = 'edition-reveal';
    card.before(wrapper);
    wrapper.append(card);
    return wrapper;
  });
  const entranceViewport = SiteLayout.matchMedia('(min-width: 1024px)');
  const entranceReducedMotion = SiteLayout.matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Map();
  const mobileArmed = new Set();
  let nextMobileStart = 0;
  let armed = false;
  let previousScroll = window.scrollY;
  let framePending = false;
  let desktopMode = entranceViewport.matches;

  function showCard(wrapper) {
    animations.get(wrapper)?.forEach(animation => animation.cancel());
    animations.delete(wrapper);
    wrapper.classList.remove('is-reveal-pending');
  }

  function showCards() {
    entrances.forEach(showCard);
  }

  function animateCard(wrapper, delay = 0) {
    showCard(wrapper);
    const timing = {
      duration: 750,
      delay,
      easing: 'cubic-bezier(.22, 1, .36, 1)',
      fill: 'both',
    };
    // Fade the backdrop-filter owner, keeping its ancestors fully opaque.
    const slide = wrapper.animate([
      { transform: 'translateY(128px)' },
      { transform: 'translateY(0)' },
    ], timing);
    const fade = wrapper.firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], timing);
    const running = new Set([slide, fade]);
    animations.set(wrapper, running);
    running.forEach(animation => {
      animation.onfinish = () => {
        running.delete(animation);
        animation.cancel();
        if (!running.size && animations.get(wrapper) === running) animations.delete(wrapper);
      };
    });
  }

  function updateEditionsEntrance() {
    framePending = false;
    const scroll = window.scrollY;
    const movingDown = scroll > previousScroll;
    previousScroll = scroll;
    if (desktopMode !== entranceViewport.matches) {
      desktopMode = entranceViewport.matches;
      armed = false;
      mobileArmed.clear();
      showCards();
    }
    if (entranceReducedMotion.matches) {
      armed = false;
      mobileArmed.clear();
      showCards();
      return;
    }
    const bounds = editionsGrid.getBoundingClientRect();
    if (!desktopMode) {
      // Keep stacked groups in reading order even during a fast swipe.
      if (bounds.top >= window.innerHeight) nextMobileStart = 0;
      const now = performance.now();
      // Layout offsets stay fixed while an individual wrapper animates down/up.
      // The Cloud pricing hero puts Sandbox last on narrow screens.
      const firstOffset = editionsGrid.classList.contains('pricing-grid')
        ? Math.min(...entrances.map(card => card.offsetTop))
        : entrances[0]?.offsetTop || 0;
      entrances.forEach(wrapper => {
        const top = bounds.top + wrapper.offsetTop - firstOffset;
        const bottom = top + wrapper.offsetHeight;
        if (top >= window.innerHeight) {
          if (!mobileArmed.has(wrapper)) {
            showCard(wrapper);
            wrapper.classList.add('is-reveal-pending');
            mobileArmed.add(wrapper);
          }
        } else if (bottom <= 0) {
          mobileArmed.delete(wrapper);
          showCard(wrapper);
        } else if (mobileArmed.has(wrapper) && movingDown && top <= window.innerHeight * .9) {
          mobileArmed.delete(wrapper);
          const delay = sequential ? Math.max(0, nextMobileStart - now) : 0;
          animateCard(wrapper, delay);
          if (sequential) nextMobileStart = now + delay + sequenceGap;
        }
      });
      return;
    }
    const sectionBounds = entranceSection.getBoundingClientRect();
    const visibleHeight = Math.max(0, Math.min(sectionBounds.bottom, window.innerHeight) - Math.max(sectionBounds.top, 0));
    if (sectionBounds.top >= window.innerHeight) {
      if (!armed) {
        showCards();
        entrances.forEach(wrapper => wrapper.classList.add('is-reveal-pending'));
        armed = true;
      }
    } else if (sectionBounds.bottom <= 0) {
      armed = false;
      showCards();
    } else if (armed && movingDown && (visibleHeight >= sectionBounds.height * .5 ||
        (hasNestedItems && (visibleHeight >= window.innerHeight || bounds.top <= window.innerHeight * .5)))) {
      armed = false;
      showCards();
      if (sequential) {
        entrances.forEach((wrapper, index) => animateCard(wrapper, index * sequenceGap));
      } else {
        [0, 2, 1].forEach((index, order) => {
          if (entrances[index]) animateCard(entrances[index], order * 90);
        });
      }
    }
  }

  function scheduleEditionsEntrance() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(updateEditionsEntrance);
  }

  updateEditionsEntrance();
  window.addEventListener('scroll', scheduleEditionsEntrance, { passive: true });
  window.addEventListener('resize', scheduleEditionsEntrance);
  window.addEventListener('pageshow', scheduleEditionsEntrance);
  entranceViewport.addEventListener('change', scheduleEditionsEntrance);
  entranceReducedMotion.addEventListener('change', scheduleEditionsEntrance);
});

// Retain touch feedback for 500ms after release; do not delay mouse release.
(() => {
  const footer = document.querySelector('.site-footer');
  if (!footer) return;
  let pressed = null;
  let pointerId = null;
  let touchId = null;
  let touchPress = false;
  let startX = 0;
  let startY = 0;
  let releaseTimer = 0;
  let lastTouchAt = -Infinity;
  const clearPress = () => {
    clearTimeout(releaseTimer);
    pressed?.classList.remove('is-pressed');
    pressed = null;
    pointerId = touchId = null;
  };
  const beginPress = (target, x, y, isTouch) => {
    const button = target.closest('.footer-item, .footer-social-link');
    if (!button || !footer.contains(button)) return false;
    clearPress();
    pressed = button;
    touchPress = isTouch;
    startX = x;
    startY = y;
    pressed.classList.add('is-pressed');
    return true;
  };
  const releasePress = () => {
    if (!pressed) return;
    const remaining = touchPress ? 500 : 0;
    clearTimeout(releaseTimer);
    if (remaining) releaseTimer = setTimeout(clearPress, remaining);
    else clearPress();
  };
  const movePress = (x, y) => {
    if (pressed && Math.hypot(x - startX, y - startY) > 8) clearPress();
  };
  footer.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    if (event.pointerType === 'mouse' && performance.now() - lastTouchAt < 700) return;
    const isTouch = event.pointerType === 'touch';
    if (isTouch) lastTouchAt = performance.now();
    if (beginPress(event.target, event.clientX, event.clientY, isTouch)) pointerId = event.pointerId;
  });
  document.addEventListener('pointermove', event => {
    if (event.pointerId === pointerId) movePress(event.clientX, event.clientY);
  }, { passive: true });
  document.addEventListener('pointerup', event => {
    if (event.pointerId === pointerId) releasePress();
  });
  document.addEventListener('pointercancel', event => {
    if (event.pointerId === pointerId) clearPress();
  });
  // Touch Events also cover browsers that do not deliver a usable Pointer Event sequence.
  footer.addEventListener('touchstart', event => {
    lastTouchAt = performance.now();
    if (event.touches.length !== 1) { clearPress(); return; }
    const touch = event.changedTouches[0];
    if (!touch) return;
    if (pressed && touchPress) { touchId = touch.identifier; return; }
    if (beginPress(event.target, touch.clientX, touch.clientY, true)) touchId = touch.identifier;
  }, { passive: true });
  document.addEventListener('touchmove', event => {
    const touch = Array.from(event.changedTouches).find(touch => touch.identifier === touchId);
    if (touch) movePress(touch.clientX, touch.clientY);
  }, { passive: true });
  document.addEventListener('touchend', event => {
    if (Array.from(event.changedTouches).some(touch => touch.identifier === touchId)) releasePress();
  }, { passive: true });
  document.addEventListener('touchcancel', clearPress, { passive: true });
  footer.addEventListener('pointerout', event => {
    if (event.pointerType === 'mouse' && !touchPress && pressed && !pressed.contains(event.relatedTarget)) clearPress();
  });
  window.addEventListener('scroll', clearPress, { passive: true });
  window.addEventListener('blur', clearPress);
  document.addEventListener('visibilitychange', clearPress);
})();
