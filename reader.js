(() => {
  if (!window.HTMLDialogElement?.prototype.showModal) return;
  const entries = [...document.querySelectorAll('.document-list a[data-preview]')];
  const reader = document.createElement('dialog');
  reader.className = 'doc-reader';
  reader.setAttribute('aria-labelledby', 'reader-title');
  reader.setAttribute('data-lenis-prevent', '');
  reader.innerHTML = `
    <header><strong id="reader-title"></strong><a target="_blank" rel="noopener"></a><button type="button" autofocus>×</button></header>
    <div class="doc-paper" tabindex="0"><img alt="" draggable="false"><p role="status"></p></div>
    <div class="doc-tools">
      <button type="button">←</button><output></output><button type="button">→</button>
      <button type="button">−</button><button type="button"></button><button type="button">+</button>
    </div>`;
  document.body.append(reader);
  const [close, prev, next, minus, reset, plus] = reader.querySelectorAll('button');
  const paper = reader.querySelector('.doc-paper');
  const original = reader.querySelector('a');
  const title = reader.querySelector('strong');
  const status = paper.querySelector('p');
  const local = (en, zh) => document.documentElement.lang === 'zh' ? zh : en;
  const levels = [1, 1.5, 2, 3, 4];
  let index, level, trigger, image, drag;
  function zoom(value, point) {
    const before = image.getBoundingClientRect();
    const frame = paper.getBoundingClientRect();
    const x = point ? point.clientX - frame.x : frame.width / 2;
    const y = point ? point.clientY - frame.y : frame.height / 2;
    level = Math.min(levels.length - 1, Math.max(0, value));
    minus.disabled = level === 0;
    plus.disabled = level === levels.length - 1;
    reset.textContent = levels[level] * 100 + '%';
    paper.classList.toggle('zoomed', !!level);
    if (!image.naturalWidth) return;
    const scale = Math.min(paper.clientWidth / image.naturalWidth, paper.clientHeight / image.naturalHeight);
    image.style.width = Math.floor(image.naturalWidth * scale * levels[level]) + 'px';
    const ratio = image.offsetWidth / (before.width || image.offsetWidth);
    paper.scrollLeft = (frame.x + x - before.x) * ratio - x;
    paper.scrollTop = (frame.y + y - before.y) * ratio - y;
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let swipe = null, waiting;
  const sourceFor = a => /\.pdf$/i.test(a.pathname) ? a.pathname.replace(/\.pdf$/i, '-reader.jpg') : a.href;
  function show(i, direction = 0) {
    swipe = drag = null;
    clearTimeout(waiting);
    index = (i + entries.length) % entries.length;
    const a = entries[index];
    title.textContent = a.querySelector('strong').textContent;
    original.href = a.href;
    const pdf = /\.pdf$/i.test(a.pathname);
    original.textContent = (pdf ? 'PDF' : local('Original','原图')) + ' ↗';
    reader.querySelector('output').textContent = (index + 1) + ' / ' + entries.length;
    status.textContent = '';
    const img = new Image();
    img.draggable = false;
    img.alt = title.textContent;
    img.hidden = true;
    paper.querySelector('img').replaceWith(img);
    image = img;
    waiting = setTimeout(() => {
      if (reader.open && img === image && img.hidden) status.textContent = local('Loading…','加载中…');
    },180);
    level = 0;
    zoom(0);
    img.onload = async () => {
      try { await img.decode(); } catch {}
      if (!img.naturalWidth) return;
      if (img === image) clearTimeout(waiting);
      if (image !== img || !reader.open) return;
      status.textContent = '';
      img.hidden = false;
      zoom(level);
      if (direction && !reduce.matches) {
        img.animate([{opacity:.35,translate:direction * 26 + 'px 0'}, {opacity:1,translate:'0 0'}],
          {duration:260,easing:'cubic-bezier(.2,.8,.24,1)'});
      }
    };
    img.onerror = () => {
      if (img === image) clearTimeout(waiting);
      if (img === image && reader.open) status.textContent = local('Preview unavailable. Open the original above.', '预览暂不可用，请点击上方原件。');
    };
    img.src = sourceFor(a);
  }
  entries.forEach((a,i) => {
    a.setAttribute('aria-haspopup','dialog');
    a.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button) return;
      event.preventDefault();
      trigger = a;
      const labels = local(['Close','Previous','Next','Zoom out','Fit','Zoom in'],['关闭','上一份','下一份','缩小','适应窗口','放大']);
      reader.querySelectorAll('button').forEach((button,k) => button.setAttribute('aria-label', labels[k]));
      document.dispatchEvent(new Event('site-preview-open'));
      window.siteScroll?.stop();
      reader.showModal();
      show(i);
    });
  });
  close.onclick = () => reader.close();
  prev.onclick = () => show(index - 1, -1);
  next.onclick = () => show(index + 1, 1);
  minus.onclick = () => zoom(level - 1);
  plus.onclick = () => zoom(level + 1);
  reset.onclick = () => zoom(0);
  reader.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const action = {ArrowRight:next, ArrowLeft:prev, '+':plus, '=':plus, '-':minus, '0':reset}[e.key];
    if (!action || (level && e.key.startsWith('Arrow'))) return;
    e.preventDefault();
    action.click();
  });
  // Touch arbitration: horizontal paging only at fit, native pan when enlarged.
  let ignoreClick = false;
  paper.addEventListener('pointerdown', e => {
    ignoreClick = false;
    swipe = null;
    if (level || !e.isPrimary || e.pointerType !== 'touch' || window.visualViewport?.scale > 1) return;
    swipe = {x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  paper.addEventListener('pointermove', e => {
    if (swipe?.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    if (Math.hypot(dx,dy) < 9) return;
    ignoreClick = true;
    if (Math.abs(dy) > Math.abs(dx)) swipe = null;
  });
  paper.addEventListener('pointercancel', () => { swipe = null; });
  paper.addEventListener('pointerup', e => {
    if (swipe?.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    swipe = null;
    if (level || Math.abs(dx) < Math.max(40, Math.abs(dy)*1.5)) return;
    ignoreClick = true;
    const direction = dx < 0 ? 1 : -1;
    show(index + direction, direction);
  });
  paper.addEventListener('click', e => {
    if (ignoreClick) { ignoreClick = false; return; }
    if (e.target === paper) reader.close();
    else if (e.target === image && !drag?.moved) zoom(level ? 0 : 2, e);
  });
  paper.addEventListener('pointerdown', e => {
    drag = null;
    if (e.target !== image || !level || e.pointerType === 'touch' || e.button) return;
    image.setPointerCapture(e.pointerId);
    drag = {x:e.clientX, y:e.clientY, left:paper.scrollLeft, top:paper.scrollTop};
  });
  paper.addEventListener('pointermove', e => {
    if (!drag || !image.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx,dy) > 3) drag.moved = true;
    paper.scrollTo(drag.left - dx, drag.top - dy);
  });
  new ResizeObserver(() => { if (reader.open && image) zoom(level); }).observe(paper);
  document.addEventListener('site-route-start', () => reader.close());
  reader.addEventListener('close', () => {
    if (reader.open) return;
    clearTimeout(waiting);
    swipe = drag = null;
    image.removeAttribute('src');
    if (!document.documentElement.classList.contains('route-changing')) {
      window.siteScroll?.start();
      trigger.focus({preventScroll:true});
    }
  });
})();
