// Move the button inside an unmoving interaction area, then ease it back on exit.
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.magnetic-zone, .case-all-zone').forEach(zone => {
    const button = zone.querySelector('.magnetic, .case-all');
    const isCaseButton = button.classList.contains('case-all');
    const label = button.querySelector('.magnetic-label');
    let targetX = 0, targetY = 0, x = 0, y = 0, frame = 0;
    let downAt = null, dragged = false;

    let lastTime = 0;
    function animate(time) {
      const delta = lastTime ? Math.min(time - lastTime, 48) : 16.7;
      lastTime = time;
      const ease = 1 - Math.exp(-delta / 95);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      button.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (label) label.style.transform = `translate3d(${x * .18}px, ${y * .18}px, 0)`;
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > .08) frame = requestAnimationFrame(animate);
      else { frame = 0; lastTime = 0; }
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(animate); }
    function move(event) {
      if (event.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const bounds = zone.getBoundingClientRect();
      const strength = isCaseButton ? .18 : .38;
      const limit = isCaseButton ? 10 : 45;
      targetX = Math.max(-limit, Math.min(limit, (event.clientX - bounds.left - bounds.width / 2) * strength));
      targetY = Math.max(-limit, Math.min(limit, (event.clientY - bounds.top - bounds.height / 2) * strength));
      if (downAt && Math.hypot(event.clientX - downAt.x, event.clientY - downAt.y) > 7) dragged = true;
      schedule();
    }
    function reset() { targetX = targetY = 0; downAt = null; button.classList.remove('is-dragging'); schedule(); }
    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerleave', reset);
    button.addEventListener('pointercancel', reset);
    button.addEventListener('dragstart', event => event.preventDefault());
    window.addEventListener('blur', reset);
    button.addEventListener('pointerdown', event => { downAt = { x: event.clientX, y: event.clientY }; dragged = false; button.classList.add('is-dragging'); });
    window.addEventListener('pointerup', () => { downAt = null; button.classList.remove('is-dragging'); });
    button.addEventListener('click', event => { if (dragged) { event.preventDefault(); event.stopImmediatePropagation(); dragged = false; } }, true);
  });
}

/* Each pill owns its sweep so one can drain while its neighbour is filling. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const hover = matchMedia('(any-hover: hover)');
  for (const pill of document.querySelectorAll('.contact-pill, .filters .filter')) {
    const ink = pill.querySelector('.contact-ink');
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
      pill.dataset.wave = y > ink.offsetHeight * .54 ? 'retreat' : 'out';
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
    document.addEventListener('site-route-start', reset);
  }
})();
