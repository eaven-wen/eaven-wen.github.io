(() => {
  const opener = document.querySelector('.location-mark');
  const dialog = document.querySelector('#signature-dialog');
  const closeButton = dialog.querySelector('.signature-close');
  const signature = dialog.querySelector('.signature-art');
  let drag = null;

  opener.addEventListener('click', () => {
    if (typeof dialog.showModal !== 'function') return;
    dialog.showModal();
    document.body.classList.add('signature-is-open');
    window.siteScroll?.stop();
    closeButton.focus();
  });

  document.addEventListener('site-route-start', () => { if (dialog.open) dialog.close(); });
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('signature-is-open');
    if (!document.documentElement.classList.contains('route-changing') && !document.body.classList.contains('menu-is-open')) window.siteScroll?.start();
    signature.style.removeProperty('--signature-x');
    signature.style.removeProperty('--signature-y');
    delete signature.dataset.x;
    delete signature.dataset.y;
    if (!opener.closest('[hidden]')) opener.focus({ preventScroll: true });
  });

  signature.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    drag = {
      startX: event.clientX,
      startY: event.clientY,
      x: Number(signature.dataset.x || 0),
      y: Number(signature.dataset.y || 0)
    };
    signature.setPointerCapture(event.pointerId);
  });
  signature.addEventListener('pointermove', event => {
    if (!drag) return;
    const x = Math.max(-innerWidth * .3, Math.min(innerWidth * .3, drag.x + event.clientX - drag.startX));
    const y = Math.max(-innerHeight * .3, Math.min(innerHeight * .3, drag.y + event.clientY - drag.startY));
    signature.style.setProperty('--signature-x', `${x}px`);
    signature.style.setProperty('--signature-y', `${y}px`);
    signature.dataset.x = x;
    signature.dataset.y = y;
  });
  signature.addEventListener('pointerup', () => { drag = null; });
  signature.addEventListener('pointercancel', () => { drag = null; });
})();
