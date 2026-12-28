// One clock for magnetic controls. Integrate in seconds so the response is
// the same on a high-refresh display. Stop writing transforms once at rest.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(any-hover: hover)');
  const moving = new Set();
  let frame = 0, last = 0;

  function paint(item) {
    const {surface, label, x, y} = item;
    surface.style.translate = x || y ? x.toFixed(2) + 'px ' + y.toFixed(2) + 'px' : '';
    if (label) label.style.translate = x || y ? (x * .2).toFixed(2) + 'px ' + (y * .2).toFixed(2) + 'px' : '';
  }
  function tick(time) {
    const dt = last ? Math.min(50, time - last) : 16;
    last = time;
    for (const item of moving) {
      // Two low-pass stages keep velocity when the pointer turns or leaves.
      const follow = 1 - Math.exp(-dt / (item.over ? 24 : 45));
      const settle = 1 - Math.exp(-dt / (item.over ? 43 : 74));
      item.u += (item.tx - item.u) * follow;
      item.v += (item.ty - item.v) * follow;
      item.x += (item.u - item.x) * settle;
      item.y += (item.v - item.y) * settle;
      if (Math.abs(item.tx-item.x) + Math.abs(item.ty-item.y) +
          Math.abs(item.tx-item.u) + Math.abs(item.ty-item.v) < .05) {
        item.x = item.u = item.tx;
        item.y = item.v = item.ty;
        moving.delete(item);
      }
      paint(item);
    }
    frame = moving.size ? requestAnimationFrame(tick) : 0;
    if (!frame) last = 0;
  }
  function schedule(item) {
    moving.add(item);
    if (!frame) frame = requestAnimationFrame(tick);
  }
  const magnets = [];
  function bind(selector, child, strength, limit) {
    for (const zone of document.querySelectorAll(selector)) {
      const surface = child ? zone.querySelector(child) : zone;
      const label = surface.querySelector('.magnetic-label, .nav-label');
      const item = {surface, label, over:false, tx:0, ty:0, u:0, v:0, x:0, y:0};
      magnets.push(item);
      const damp = n => limit * Math.tanh(n * strength / limit);
      function move(event) {
        if (event.pointerType === 'touch' || reduce.matches || !hover.matches || transitioning) return;
        const r = zone.getBoundingClientRect();
        // Subtract the effect from the measurement for controls without a wrapper.
        item.tx = damp(event.clientX - r.left - r.width / 2 + (child ? 0 : item.x));
        item.ty = damp(event.clientY - r.top - r.height / 2 + (child ? 0 : item.y));
        item.over = true;
        schedule(item);
      }
      function release() {
        if (!item.over) return;
        item.over = false;
        item.tx = item.ty = 0;
        schedule(item);
      }
      zone.addEventListener('pointerenter', move);
      zone.addEventListener('pointermove', move);
      zone.addEventListener('pointerleave', release);
      zone.addEventListener('pointercancel', release);
    }
  }
  bind('.magnetic-zone', '.magnetic', .4, 44);
  bind('.case-all-zone', '.case-all', .2, 12);
  bind('.nav-magnet', '.nav-link', .25, 8);
  bind('.filters button, .contact-pill:not(.case-all), .site-nav .language', null, .14, 7);
  bind('.contact-submit', null, .18, 12);

  function reset() {
    cancelAnimationFrame(frame);
    last = frame = 0;
    moving.clear();
    for (const item of magnets) {
      item.over = false;
      item.x = item.y = item.tx = item.ty = item.u = item.v = 0;
      paint(item);
    }
  }
  window.addEventListener('blur', reset);
  document.addEventListener('site-route-covered', reset);
  reduce.addEventListener('change', reset);
  hover.addEventListener('change', reset);

  // Preserve drag cancellation for the round links, including after a fast exit.
  for (const button of document.querySelectorAll('.magnetic, .case-all')) {
    let down, dragged = false;
    button.addEventListener('dragstart', e => e.preventDefault());
    button.addEventListener('pointerdown', e => {
      dragged = false;
      if (e.pointerType === 'touch' || e.button !== 0) return;
      down = e;
      button.classList.add('is-dragging');
    });
    button.addEventListener('pointermove', e => {
      if (down && Math.hypot(e.clientX-down.clientX, e.clientY-down.clientY) > 7) dragged = true;
    });
    const end = () => { down = null; button.classList.remove('is-dragging'); };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('blur', end);
    button.addEventListener('click', e => {
      if (dragged && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); }
      dragged = false;
    }, true);
  }

  // Touch feedback is independent of hover. Never capture a scroll or gallery swipe.
  let press = null;
  const releases = new WeakMap();
  function lift() {
    if (!press) return;
    const {control, animation} = press;
    const from = getComputedStyle(control).scale;
    animation.cancel();
    control.classList.remove('touch-down');
    if (!reduce.matches && from !== 'none') releases.set(control, control.animate(
      [{scale:from}, {scale:'1'}], {duration:285, easing:'cubic-bezier(.16,.86,.24,1)'}));
    press = null;
  }
  document.addEventListener('pointerdown', e => {
    lift();
    if (e.pointerType !== 'touch' || !e.isPrimary || reduce.matches) return;
    const control = e.target.closest('.menu-button, .menu-content a, .menu-content button, .filters button, .contact-pill, .magnetic, .contact-submit, .project-link, .home-entries a, .document-list a, .case-next, .case-back, .outline, .back-to-top, .about-orb, .location-mark, .doc-reader button, .copy-draft, .menu-launch, .language');
    if (!control) return;
    const wide = control.matches('.project-link, .case-next, .document-list a, .home-entries a');
    const from = getComputedStyle(control).scale;
    releases.get(control)?.cancel();
    const animation = control.animate([{scale:from === 'none' ? '1' : from}, {scale:wide ? '.985' : '.943'}],
      {duration:82, easing:'ease-out', fill:'forwards'});
    press = {control, animation, id:e.pointerId, x:e.clientX, y:e.clientY};
    control.classList.add('touch-down');
  }, {passive:true});
  document.addEventListener('pointermove', e => {
    if (press && e.pointerId === press.id && Math.hypot(e.clientX-press.x, e.clientY-press.y) > 8) lift();
  }, {passive:true});
  for (const event of ['pointerup','pointercancel','scroll','site-route-start','visibilitychange']) {
    document.addEventListener(event, lift, {passive:true, capture:true});
  }
  window.addEventListener('blur', lift);
  reduce.addEventListener('change', lift);
})();

/* Each pill owns its sweep so one can drain while its neighbour is filling. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const hover = matchMedia('(any-hover: hover)');
  for (const pill of document.querySelectorAll('.contact-pill, .filters button, .outline')) {
    let ink = pill.querySelector('.contact-ink');
    if (!ink) {
      ink = document.createElement('i');
      ink.className = 'contact-ink';
      ink.setAttribute('aria-hidden', 'true');
      pill.prepend(ink);
    }
    let over = false;
    let focused = false;

    function update() {
      if (over || focused) {
        pill.dataset.wave = 'in';
        return;
      }
      if (pill.dataset.wave !== 'in') return;
      if (!motion.matches) { delete pill.dataset.wave; return; }

      // If the pointer only grazed a pill, withdraw the small visible lip.
      // Once filled, the lower arc travels up and clears the top edge.
      const transform = getComputedStyle(ink).transform;
      const y = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
      pill.dataset.wave = y > ink.offsetHeight * .46 ? 'retreat' : 'out';
    }
    function reset() { over = focused = false; delete pill.dataset.wave; }
    pill.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch' || !hover.matches) return;
      over = true; update();
    });
    pill.addEventListener('pointerleave', () => { over = false; update(); });
    pill.addEventListener('pointercancel', () => { over = false; update(); });
    pill.addEventListener('focus', () => { focused = pill.matches(':focus-visible'); update(); });
    pill.addEventListener('blur', () => { focused = false; update(); });
    ink.addEventListener('transitionend', event => {
      if (event.propertyName === 'transform' && !over && !focused) delete pill.dataset.wave;
    });
    window.addEventListener('blur', reset);
    document.addEventListener('site-route-covered', reset);
    motion.addEventListener('change', reset);
  }
})();
