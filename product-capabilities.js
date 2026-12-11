/* Shared content, with layout-specific carousel and input behavior. */
(() => {
  const section = document.querySelector('.product-capabilities');
  if (!section) return;
  const categories = section.querySelector('.capability-categories');
  const content = section.querySelector('.capability-content');
  const buttons = [...categories.querySelectorAll('button')];
  const panels = [...content.querySelectorAll('.capability-panel')];
  const imageBoxes = panels.map(panel => panel.querySelector('.capability-image-box'));
  const frameRatio = box => Number(box.dataset.imageAspect)
    || Number(box.querySelector('img').getAttribute('height')) / Number(box.querySelector('img').getAttribute('width'));
  const desktop = SiteLayout.matchMedia('(min-width: 1024px)');
  const tablet = SiteLayout.matchMedia('(min-width: 768px) and (max-width: 1023px)');
  const mobile = SiteLayout.matchMedia('(max-width: 767px)');
  const carouselEnabled = () => desktop.matches || tablet.matches || mobile.matches;
  let tabletLocked = false;
  const reducedMotion = SiteLayout.matchMedia('(prefers-reduced-motion: reduce)');
  const canvasViewport = SiteLayout.matchMedia('(min-width: 1024px)');
  let restingRowHeight = 0;
  let mobileImageState = null;
  function updateRowHeight() {
    if (!carouselEnabled()) {
      content.style.removeProperty('--capability-row-height');
      return;
    }
    // Resting image ratios and copy are already reserved. Only an image's
    // hover expansion/collapse can grow beyond that fixed baseline.
    const height = (tablet.matches || mobile.matches) ? restingRowHeight
      : Math.max(restingRowHeight, ...imageBoxes.map(box => box.getBoundingClientRect().height));
    content.style.setProperty('--capability-row-height', `${height}px`);
  }
  function measureRestingRow() {
    if (!carouselEnabled()) { updateRowHeight(); return; }
    if (mobile.matches) {
      const reference = panels.find(panel => panel.id === (section.dataset.mobileReferencePanel || 'capability-plugins')) || panels[0];
      const referenceBox = reference.querySelector('.capability-image-box');
      const referenceImage = referenceBox.querySelector('img');
      const inset = Number.parseFloat(getComputedStyle(referenceBox).getPropertyValue('--capability-image-inset')) || 0;
      const ratio = frameRatio(referenceBox);
      const imageHeight = (referenceBox.offsetWidth - inset * 2) * ratio + inset * 2;
      const copySpace = Math.max(reference.querySelector('.capability-copy').offsetHeight + 48,
        ...panels.map(panel => panel.querySelector('.capability-copy').offsetHeight));
      content.style.setProperty('--capability-mobile-copy-space', `${copySpace}px`);
      content.style.setProperty('--capability-mobile-rest-height', `${imageHeight}px`);
      restingRowHeight = Math.ceil(copySpace + imageHeight);
      updateRowHeight();
      return;
    }
    restingRowHeight = Math.ceil(Math.max(...panels.map((panel, index) => {
      const box = imageBoxes[index];
      const image = box.querySelector('img');
      const inset = Number.parseFloat(getComputedStyle(box).getPropertyValue('--capability-image-inset')) || 0;
      const ratio = frameRatio(box);
      const imageHeight = (box.offsetWidth - inset * 2) * ratio + inset * 2;
      const copyHeight = panel.querySelector('.capability-copy').offsetHeight;
      return (tablet.matches || mobile.matches) ? copyHeight + 48 + imageHeight : Math.max(imageHeight, copyHeight);
    })));
    updateRowHeight();
  }
  // One persistent canvas frame sits outside every image's opacity animation.
  const canvasFrame = document.createElement('div');
  canvasFrame.className = 'capability-shared-canvas';
  canvasFrame.setAttribute('aria-hidden', 'true');
  canvasFrame.append(panels[0].querySelector('.capability-box-chrome').cloneNode(true));
  content.append(canvasFrame);
  content.classList.add('has-shared-canvas');
  let canvasInitialized = false;
  function updateCanvas(index, animate = true) {
    if (!canvasViewport.matches) {
      content.style.removeProperty('--capability-canvas-height');
      canvasInitialized = false;
      return;
    }
    const box = panels[index].querySelector('.capability-image-box');
    const inset = Number.parseFloat(getComputedStyle(box).getPropertyValue('--capability-image-inset')) || 0;
    const width = box.offsetWidth;
    const height = box.classList.contains('is-expanded') ? width
      : (width - inset * 2) * frameRatio(box) + inset * 2;
    const instant = !animate || !canvasInitialized || reducedMotion.matches;
    canvasFrame.style.transition = instant ? 'none' : '';
    canvasFrame.style.height = `${height}px`;
    if (instant) {
      content.style.setProperty('--capability-canvas-height', `${canvasFrame.getBoundingClientRect().height}px`);
      canvasFrame.style.transition = '';
    }
    canvasInitialized = true;
  }
  // The image viewport uses the frame's actual animated height each frame,
  // so its padded edges stay aligned throughout both switching and hover.
  new ResizeObserver(entries => {
    if (!canvasViewport.matches) return;
    content.style.setProperty('--capability-canvas-height', `${entries[0].contentRect.height}px`);
    updateRowHeight();
  }).observe(canvasFrame);

  const hovered = new Set();
  let active = 0;
  let displayed = 0;
  let fade = null;
  let fadeVersion = 0;
  let timer;
  let visible = false;
  let mobileAutoplayStarted = false;
  let mobileDirection = 1;
  const stop = () => { clearTimeout(timer); timer = undefined; };
  function schedule() {
    stop();
    if (!carouselEnabled() || reducedMotion.matches || document.hidden || !visible
      || (mobile.matches && !mobileAutoplayStarted)
      || ((tablet.matches || mobile.matches) && tabletLocked)
      || gesture
      || (desktop.matches && (hovered.size || section.contains(document.activeElement)))) return;
    timer = setTimeout(advance, Number(section.dataset.rotationMs));
  }
  function advance() {
    if (!mobile.matches) { select((active + 1) % panels.length); return; }
    if (active === panels.length - 1) mobileDirection = -1;
    else if (active === 0) mobileDirection = 1;
    select(active + mobileDirection, true, mobileDirection);
  }
  function applyPanels(index, stagger = false) {
    panels.forEach((panel, i) => {
      panel.classList.toggle('is-active', i === index);
      panel.classList.toggle('is-copy-entering', i === index && stagger);
      // Keep inactive pairs measurable in the shared grid cell.
      panel.hidden = false;
      panel.inert = carouselEnabled() && i !== index;
      panel.setAttribute('aria-hidden', String(carouselEnabled() && i !== index));
    });
  }
  function showImage(index) {
    displayed = index;
    panels.forEach((panel, i) => panel.classList.toggle('is-image-active', i === index));
    updateRowHeight();
  }
  function select(index, animate = true, direction = 1) {
    if (mobile.matches) { selectMobile(index, animate, direction); return; }
    clearMobileMotion();
    const unchanged = index === active;
    active = index;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
    schedule();
    if (animate && unchanged && fade) return;
    const outgoing = panels[displayed].querySelector('.capability-image-viewport');
    const opacity = Number(getComputedStyle(outgoing).opacity);
    const version = ++fadeVersion;
    fade?.cancel();
    fade = null;
    if (section.hasAttribute('data-stable-image-switching') && desktop.matches && index !== displayed
      && imageBoxes[displayed].matches(':hover') && imageBoxes[displayed].classList.contains('is-expanded')) {
      // Keyboard switching under the pointer continues the existing expanded canvas.
      imageBoxes[index].classList.add('is-expanded');
    }
    updateCanvas(index, animate);
    // Reveal heading, body and CTA in sequence without fading the text.
    applyPanels(index, animate && desktop.matches && !reducedMotion.matches && !unchanged);
    if (!animate || !carouselEnabled() || reducedMotion.matches || index === displayed) {
      showImage(index);
      return;
    }
    // Fade the outgoing image, then reveal the new image.
    // Capture the current opacity so rapid category changes do not flash.
    fade = outgoing.animate([{ opacity }, { opacity: 0 }], {
      duration: 180, easing: 'ease-out', fill: 'forwards',
    });
    fade.finished.then(async () => {
      if (section.hasAttribute('data-stable-image-switching')) {
        // Decode the destination before revealing it, including a cold-cache HD image.
        await panels[index].querySelector('img').decode().catch(() => {});
      }
      if (version !== fadeVersion) return;
      showImage(index);
      fade.cancel();
      fade = panels[index].querySelector('.capability-image-viewport').animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 220, easing: 'ease-in', fill: 'forwards',
      });
      return fade.finished.then(() => {
        if (version !== fadeVersion) return;
        fade.cancel();
        fade = null;
      });
    }).catch(() => { /* A newer selection or layout change cancelled this fade. */ });
  }
  // A single ordered rail moves only enough to reveal the selected category.
  const rail = document.createElement('div');
  rail.className = 'capability-mobile-track';
  const railButtons = Array.from({ length: panels.length }, (_, i) => {
    const index = i % panels.length;
    const button = buttons[index].cloneNode(true);
    button.removeAttribute('id');
    button.className = 'capability-mobile-button';
    button.dataset.index = index;
    button.addEventListener('click', () => {
      tabletLocked = true;
      select(index, true, index < active ? -1 : 1);
    });
    button.addEventListener('keydown', event => {
      const delta = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!delta) return;
      event.preventDefault();
      const next = stepMobile(delta);
      railButtons[next].focus({ preventScroll: true });
    });
    rail.append(button);
    return button;
  });
  const underline = document.createElement('span');
  underline.className = 'capability-mobile-underline';
  underline.setAttribute('aria-hidden', 'true');
  rail.append(underline);
  categories.append(rail);
  let mobileMotion = [];
  let mobileVersion = 0;
  let railPosition = 0;
  let gesture = null;
  let suppressClickUntil = 0;
  function clearMobileMotion() {
    ++mobileVersion;
    mobileMotion.forEach(animation => animation.cancel());
    mobileMotion = [];
    panels.forEach(panel => panel.classList.remove('is-sliding-out'));
  }
  function positionRail(index, animate) {
    const oldPosition = railPosition;
    railButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    const selected = railButtons[index];
    const scale = categories.getBoundingClientRect().width / categories.offsetWidth || 1;
    const bounds = selected.getBoundingClientRect();
    const left = (bounds.left - rail.getBoundingClientRect().left) / scale;
    const width = bounds.width / scale;
    // Keep the initial rail origin until the selected label exceeds the right inset.
    const available = categories.clientWidth - 64;
    railPosition = Math.min(0, available - left - width);
    rail.style.transform = `translateX(${railPosition}px)`;
    // Attach the line to the label itself so even intermediate rail frames
    // cannot introduce a separate position or width lag.
    selected.append(underline);
    if (animate) {
      const options = { duration: 500, easing: 'cubic-bezier(.22,.61,.36,1)' };
      mobileMotion.push(rail.animate([
        { transform: `translateX(${oldPosition}px)` }, { transform: `translateX(${railPosition}px)` },
      ], options));
    }
  }
  function selectMobile(index, animate = true, direction = 1) {
    if (mobileImageState && index !== mobileImageState.index) closeMobileImage(true);
    const previous = active;
    const moving = animate && previous !== index && !reducedMotion.matches;
    clearMobileMotion();
    ++fadeVersion;
    fade?.cancel(); fade = null;
    active = index;
    if (moving) mobileDirection = direction;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    applyPanels(index);
    showImage(index);
    positionRail(index, moving);
    if (moving) {
      const outgoing = panels[previous];
      outgoing.classList.add('is-sliding-out');
      const distance = content.clientWidth * direction;
      const options = { duration: 500, easing: 'cubic-bezier(.22,.61,.36,1)' };
      mobileMotion.push(outgoing.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-distance}px)` }], options));
      mobileMotion.push(panels[index].animate([{ transform: `translateX(${distance}px)` }, { transform: 'translateX(0)' }], options));
      const version = mobileVersion;
      Promise.all(mobileMotion.map(animation => animation.finished)).then(() => {
        if (version === mobileVersion) clearMobileMotion();
      }).catch(() => {});
    }
    schedule();
  }
  function stepMobile(direction) {
    tabletLocked = true;
    const next = Math.max(0, Math.min(panels.length - 1, active + direction));
    if (next !== active) select(next, true, direction);
    else stop();
    return next;
  }
  // Lock horizontal intent early, but change screens only on release.
  // Touch events survive browser pointer cancellation on slightly diagonal swipes.
  function beginGesture(id, x, y, source) {
    gesture = { id, x, y, source, started: performance.now(), axis: null };
    stop();
  }
  function moveGesture(x, y) {
    if (!gesture) return;
    const dx = Math.abs(x - gesture.x);
    const dy = Math.abs(y - gesture.y);
    if (!gesture.axis && Math.max(dx, dy) >= 8) {
      if (dx > dy * 1.1) gesture.axis = 'x';
      else if (dy > dx * 1.1) gesture.axis = 'y';
    }
  }
  function endGesture(x, y) {
    if (!gesture) return;
    moveGesture(x, y);
    const dx = x - gesture.x;
    const dy = y - gesture.y;
    const elapsed = Math.max(1, performance.now() - gesture.started);
    const horizontal = gesture.axis === 'x' || (!gesture.axis && Math.abs(dx) > Math.abs(dy) * 1.1);
    const quickFlick = elapsed <= 300 && Math.abs(dx) >= 12 && Math.abs(dx) / elapsed >= 0.06;
    gesture = null;
    if (horizontal && (Math.abs(dx) >= 18 || quickFlick)) {
      tabletLocked = true;
      suppressClickUntil = performance.now() + 600;
      const direction = dx < 0 ? 1 : -1;
      stepMobile(direction);
    } else schedule();
  }
  function cancelGesture() { gesture = null; schedule(); }
  [categories, content].forEach(region => {
    region.addEventListener('touchstart', event => {
      if (!mobile.matches || event.target.closest('.is-mobile-image-expanded')) return;
      if (event.touches.length !== 1) { cancelGesture(); return; }
      const touch = event.touches[0];
      beginGesture(touch.identifier, touch.clientX, touch.clientY, 'touch');
    }, { passive: true });
    region.addEventListener('touchmove', event => {
      if (gesture?.source !== 'touch') return;
      if (event.touches.length !== 1) { cancelGesture(); return; }
      const touch = [...event.touches].find(touch => touch.identifier === gesture.id);
      if (!touch) return;
      moveGesture(touch.clientX, touch.clientY);
      // Leave taps, vertical scroll, pinch and long-press menus to the browser.
      if (gesture.axis === 'x' && event.cancelable) event.preventDefault();
    }, { passive: false });
    region.addEventListener('pointerdown', event => {
      if (!mobile.matches || event.target.closest('.is-mobile-image-expanded') || event.pointerType === 'touch' || !event.isPrimary || event.button !== 0) return;
      beginGesture(event.pointerId, event.clientX, event.clientY, 'pointer');
    });
    region.addEventListener('pointermove', event => {
      if (gesture?.source === 'pointer' && gesture.id === event.pointerId) moveGesture(event.clientX, event.clientY);
    });
    region.addEventListener('pointercancel', () => {
      if (gesture?.source === 'pointer') cancelGesture();
    });
    region.addEventListener('contextmenu', () => { gesture = null; tabletLocked = true; stop(); });
    region.addEventListener('click', event => {
      if (mobile.matches && performance.now() < suppressClickUntil) {
        event.preventDefault(); event.stopImmediatePropagation();
      }
    }, true);
  });
  window.addEventListener('touchend', event => {
    if (gesture?.source !== 'touch') return;
    const touch = [...event.changedTouches].find(touch => touch.identifier === gesture.id);
    if (touch) endGesture(touch.clientX, touch.clientY);
  }, { passive: true });
  window.addEventListener('touchcancel', () => { if (gesture?.source === 'touch') cancelGesture(); }, { passive: true });
  window.addEventListener('pointerup', event => {
    if (gesture?.source === 'pointer' && gesture.id === event.pointerId) endGesture(event.clientX, event.clientY);
  });
  mobile.addEventListener('change', () => {
    mobileAutoplayStarted = false;
    sectionObserver.unobserve(section);
    sectionObserver.observe(section);
    closeMobileImage(true);
    tabletLocked = false; gesture = null;
    clearMobileMotion(); configureImageOpeners();
    select(active, false); measureRestingRow();
  });
  buttons.forEach((button, index) => {
    button.addEventListener('pointerenter', event => {
      if (desktop.matches && event.pointerType !== 'touch') select(index);
    });
    button.addEventListener('click', () => {
      if (tablet.matches) tabletLocked = true;
      select(index);
    });
    button.addEventListener('focus', () => { if (desktop.matches) select(index); });
    button.addEventListener('keydown', event => {
      const directions = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: buttons.length - 1 - index };
      if (!(event.key in directions)) return;
      event.preventDefault();
      const next = (index + directions[event.key] + buttons.length) % buttons.length;
      buttons[next].focus();
      if (tablet.matches) { tabletLocked = true; select(next); }
    });
  });
  [categories, content].forEach(region => {
    region.addEventListener('pointerenter', event => {
      if (!desktop.matches || event.pointerType === 'touch') return;
      hovered.add(region); stop();
    });
    region.addEventListener('pointerleave', () => { hovered.delete(region); schedule(); });
    region.addEventListener('pointercancel', () => { hovered.delete(region); schedule(); });
  });
  // Nine fixed origins: each third of the box selects 0%, 50%, or 100%.
  // Pointer movement within a cell never changes the image position.
  const hoverInput = SiteLayout.matchMedia('(hover: hover)');
  function resetZoom() {
    imageBoxes.forEach(box => box.classList.remove('is-zoomed', 'is-panning', 'is-expanded'));
    updateCanvas(displayed, false);
  }
  imageBoxes.forEach((box, index) => {
    const image = box.querySelector('img');
    box.style.setProperty('--capability-native-width', image.getAttribute('width'));
    box.style.setProperty('--capability-native-height', image.getAttribute('height'));
    // Desktop and Laptop share the 4px padded image viewport.
    box.style.setProperty('--capability-image-aspect', String(frameRatio(box)));
    box.style.setProperty('--capability-rest-height', 'calc((var(--capability-image-l) - var(--capability-image-inset) * 2) * var(--capability-image-aspect) + var(--capability-image-inset) * 2)');
    let lastCell = null;
    function trackPointer(event) {
      if (!desktop.matches || !hoverInput.matches || event.pointerType === 'touch') return;
      const expanding = !box.classList.contains('is-expanded');
      box.classList.add('is-expanded');
      if (expanding && index === displayed) updateCanvas(index);
      if (reducedMotion.matches) return;
      const bounds = box.querySelector('.capability-image-viewport').getBoundingClientRect();
      const column = Math.max(0, Math.min(2, Math.floor(3 * (event.clientX - bounds.left) / bounds.width)));
      const row = Math.max(0, Math.min(2, Math.floor(3 * (event.clientY - bounds.top) / bounds.height)));
      const cell = row * 3 + column;
      if (cell === lastCell && box.classList.contains('is-zoomed')) return;
      if (lastCell !== null && box.classList.contains('is-zoomed')) {
        // Crossing a cell boundary animates to the new fixed alignment.
        box.classList.add('is-panning');
      }
      lastCell = cell;
      box.style.setProperty('--capability-origin-x', `${column * 50}%`);
      box.style.setProperty('--capability-origin-y', `${row * 50}%`);
      box.classList.add('is-zoomed');
    }
    box.addEventListener('pointerenter', trackPointer);
    box.addEventListener('pointermove', trackPointer);
    // Retain the last origin while scaling back so leaving does not jump.
    function leaveImage() {
      lastCell = null;
      box.classList.remove('is-zoomed', 'is-panning', 'is-expanded');
      // A category change disables the outgoing panel and may fire pointerleave.
      // It must not redirect the canvas back to the outgoing image's height.
      if (index === displayed && index === active) updateCanvas(index);
    }
    box.addEventListener('pointerleave', leaveImage);
    box.addEventListener('pointercancel', leaveImage);
  });
  canvasViewport.addEventListener('change', () => updateCanvas(displayed, false));
  desktop.addEventListener('change', resetZoom);
  hoverInput.addEventListener('change', resetZoom);
  reducedMotion.addEventListener('change', resetZoom);
  section.addEventListener('focusin', () => { if (desktop.matches) stop(); });
  section.addEventListener('focusout', () => queueMicrotask(schedule));
  desktop.addEventListener('change', () => { hovered.clear(); select(active, false); });
  reducedMotion.addEventListener('change', () => select(active, false));
  document.addEventListener('visibilitychange', schedule);
  const sectionObserver = new IntersectionObserver(entries => {
    const wasVisible = visible;
    const entry = entries[0];
    visible = entry.isIntersecting;
    if (!visible) {
      tabletLocked = false;
      mobileAutoplayStarted = false;
      schedule();
    } else if (mobile.matches && !mobileAutoplayStarted && entry.intersectionRatio >= 0.8) {
      // Latch the entry trigger until the whole section leaves again. Partial
      // entry never starts an interval, and recrossing80% cannot skip a screen.
      mobileAutoplayStarted = true;
      if (!tabletLocked && !gesture && !reducedMotion.matches && !document.hidden) advance();
      else schedule();
    } else if (wasVisible !== visible) schedule();
  }, { threshold: [0, 0.8] });
  sectionObserver.observe(section);
  function mobileScale() {
    return content.getBoundingClientRect().width / content.offsetWidth || 1;
  }
  function prepareMobileImageClose(state) {
    const viewport = state.box.querySelector('.capability-image-viewport');
    const image = viewport.querySelector('img');
    const scale = mobileScale();
    const bounds = viewport.getBoundingClientRect();
    const imageBounds = image.getBoundingClientRect();
    const sourceWidth = image.naturalWidth || Number(image.getAttribute('width'));
    const sourceHeight = image.naturalHeight || Number(image.getAttribute('height'));
    const elementWidth = imageBounds.width / scale;
    const elementHeight = imageBounds.height / scale;
    const sourceScale = Math.max(elementWidth / sourceWidth, elementHeight / sourceHeight);
    const startWidth = sourceWidth * sourceScale;
    const startHeight = sourceHeight * sourceScale;
    const inset = Number.parseFloat(getComputedStyle(state.box).getPropertyValue('--capability-image-inset')) || 0;
    const targetWidth = bounds.width / scale;
    const targetHeight = state.restHeight - inset * 2;
    const targetScale = Math.max(targetWidth / sourceWidth, targetHeight / sourceHeight);
    const endWidth = sourceWidth * targetScale;
    const endHeight = sourceHeight * targetScale;
    state.closeImage = {
      width: [startWidth, endWidth],
      height: [startHeight, endHeight],
      x: [(imageBounds.left - bounds.left) / scale + (elementWidth - startWidth) / 2, (targetWidth - endWidth) / 2],
      y: [(imageBounds.top - bounds.top) / scale + (elementHeight - startHeight) / 2, (targetHeight - endHeight) / 2],
    };
    paintMobileClosingImage(state, 0);
  }
  function paintMobileClosingImage(state, progress) {
    for (const [key, [start, end]] of Object.entries(state.closeImage)) {
      state.box.style.setProperty(`--capability-close-image-${key}`, `${start + (end - start) * progress}px`);
    }
  }
  function animateMobileHeight(state, target, finished, durationMs = 600) {
    cancelAnimationFrame(state.animation);
    const start = state.height;
    const started = performance.now();
    const duration = reducedMotion.matches ? 0 : durationMs;
    state.animating = true;
    function frame(now) {
      if (mobileImageState !== state) return;
      const progress = duration ? Math.min(1, (now - started) / duration) : 1;
      const eased = (1 - Math.cos(Math.PI * progress)) / 2;
      state.height = start + (target - start) * eased;
      state.box.style.setProperty('--capability-mobile-image-height', `${state.height}px`);
      const expansion = (state.height - state.restHeight) / (state.expandedHeight - state.restHeight);
      state.copy.style.opacity = String(1 - expansion);
      if (state.closing) paintMobileClosingImage(state, eased);
      if (!state.closing) {
        const viewport = state.box.querySelector('.capability-image-viewport');
        viewport.scrollLeft = Math.max(0, (viewport.scrollWidth - viewport.clientWidth) / 2);
      }
      if (progress < 1) state.animation = requestAnimationFrame(frame);
      else { state.animating = false; finished?.(); }
    }
    state.animation = requestAnimationFrame(frame);
  }
  function closeMobileImage(instant = false) {
    const state = mobileImageState;
    if (!state) return;
    function finish() {
      cancelAnimationFrame(state.animation);
      const restoreFocus = !instant && (state.restoreFocus || state.box.querySelector('.capability-image-collapse') === document.activeElement);
      state.box.classList.remove('is-mobile-image-expanded', 'is-mobile-image-closing', 'is-mobile-image-ready');
      state.box.style.removeProperty('--capability-mobile-image-height');
      state.box.style.removeProperty('--capability-inspection-rest-height');
      ['width', 'height', 'x', 'y'].forEach(key => state.box.style.removeProperty(`--capability-close-image-${key}`));
      state.panel.classList.remove('is-mobile-copy-hidden');
      state.copy.style.removeProperty('opacity');
      state.copy.inert = false;
      state.copy.removeAttribute('aria-hidden');
      state.box.querySelector('.capability-image-viewport').scrollLeft = 0;
      const opener = state.box.querySelector('.capability-image-open');
      opener?.setAttribute('aria-expanded', 'false');
      section.classList.remove('has-mobile-image-expanded');
      mobileImageState = null;
      updateRowHeight();
      if (restoreFocus) opener.focus({ preventScroll: true });
    }
    if (instant) finish();
    else if (!state.closing) {
      state.restoreFocus = state.box.querySelector('.capability-image-collapse') === document.activeElement;
      prepareMobileImageClose(state);
      state.closing = true;
      state.box.classList.add('is-mobile-image-closing');
      // Freeze native panning only after its visible offset has been captured.
      const viewport = state.box.querySelector('.capability-image-viewport');
      viewport.scrollLeft = 0;
      viewport.scrollTop = 0;
      animateMobileHeight(state, state.restHeight, finish);
    }
  }
  function openMobileImage(index) {
    if (!mobile.matches || mobileImageState) return;
    tabletLocked = true; gesture = null; stop();
    clearMobileMotion();
    const box = imageBoxes[index];
    const panel = panels[index];
    const copy = panel.querySelector('.capability-copy');
    const scale = mobileScale();
    const restHeight = box.getBoundingClientRect().height / scale;
    const copySpace = (box.getBoundingClientRect().top - copy.getBoundingClientRect().top) / scale;
    const state = { index, box, panel, copy, restHeight, height: restHeight, expandedHeight: restHeight + copySpace };
    mobileImageState = state;
    box.style.setProperty('--capability-mobile-image-height', `${restHeight}px`);
    box.style.setProperty('--capability-inspection-rest-height', `${restHeight}px`);
    // Fade copy on the same animation clock as the canvas, preserving geometry.
    // The image's negative margin offsets its growing height exactly.
    copy.style.opacity = '1';
    copy.inert = true;
    copy.setAttribute('aria-hidden', 'true');
    panel.classList.add('is-mobile-copy-hidden');
    box.classList.add('is-mobile-image-expanded');
    section.classList.add('has-mobile-image-expanded');
    box.querySelector('.capability-image-open').setAttribute('aria-expanded', 'true');
    box.querySelector('.capability-image-viewport').scrollLeft = 0;
    animateMobileHeight(state, state.expandedHeight, () => {
      if (!state.closing) box.classList.add('is-mobile-image-ready');
    }, 600);
  }
  // The collapse control is outside the scrolling image so it stays fixed at
  // the canvas corner while the original image pans underneath it.
  imageBoxes.forEach(box => {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'capability-image-collapse';
    control.setAttribute('aria-label', 'Collapse image');
    const minus = document.createElement('span');
    minus.setAttribute('aria-hidden', 'true');
    control.append(minus);
    control.addEventListener('click', event => {
      event.preventDefault(); event.stopPropagation();
      closeMobileImage();
    });
    box.append(control);
  });
  let inspectionViewportWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (mobileImageState && window.innerWidth !== inspectionViewportWidth) closeMobileImage(true);
    inspectionViewportWidth = window.innerWidth;
  });
  // Use a normal image link so iPad/Safari owns opening and long-press saving.
  const imageOpeners = imageBoxes.map((box, index) => {
    const image = box.querySelector('img');
    image.draggable = false;
    const link = document.createElement('a');
    link.className = 'capability-image-open';
    link.href = image.src;
    link.setAttribute('aria-label', `Open ${image.alt}`);
    link.addEventListener('click', event => {
      if (!mobile.matches) return;
      event.preventDefault();
      openMobileImage(index);
    });
    link.addEventListener('keydown', event => {
      if (mobile.matches && event.key === ' ') { event.preventDefault(); link.click(); }
    });
    return link;
  });
  function configureImageOpeners() {
    imageBoxes.forEach((box, index) => {
      const viewport = box.querySelector('.capability-image-viewport');
      const button = imageOpeners[index];
      if (mobile.matches) {
        button.setAttribute('role', 'button');
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-label', `Enlarge ${box.querySelector('img').alt}`);
      } else {
        button.removeAttribute('role'); button.removeAttribute('aria-expanded');
        button.setAttribute('aria-label', `Open ${box.querySelector('img').alt}`);
      }
      if ((tablet.matches || mobile.matches) && !button.parentNode) {
        box.insertBefore(button, viewport);
        button.append(viewport);
      } else if (!tablet.matches && !mobile.matches && button.parentNode) {
        box.insertBefore(viewport, button);
        button.remove();
      }
    });
  }
  tablet.addEventListener('change', () => {
    tabletLocked = false;
    hovered.clear();
    resetZoom();
    configureImageOpeners();
    select(active, false);
    measureRestingRow();
  });
  configureImageOpeners();
  const imageSizeObserver = new ResizeObserver(updateRowHeight);
  imageBoxes.forEach(box => imageSizeObserver.observe(box));
  const copySizeObserver = new ResizeObserver(measureRestingRow);
  panels.forEach(panel => copySizeObserver.observe(panel.querySelector('.capability-copy')));
  window.addEventListener('resize', () => {
    measureRestingRow();
    if (mobile.matches) positionRail(active, false);
  });
  desktop.addEventListener('change', measureRestingRow);
  document.fonts.ready.then(() => { measureRestingRow(); if (mobile.matches) positionRail(active, false); });
  measureRestingRow();
  // Avoid blank frames on a later category's first appearance.
  if (carouselEnabled()) panels.forEach(panel => { const image = new Image(); image.src = panel.querySelector('img').src; });
  select(0);
})();
