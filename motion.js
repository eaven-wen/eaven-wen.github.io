(() => {
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.hero');
  const marquee = document.querySelector('.marquee');
  const intro = document.querySelector('.intro-large');
  const introButton = document.querySelector('.intro-side .magnetic-zone');
  const footer = document.querySelector('footer');
  const homePhoto = document.querySelector('#page-home .image-section');
  const photoSurface = homePhoto.querySelector('.image-surface');
  const aboutBody = document.querySelector('.about-body');
  const aboutPhoto = aboutBody.querySelector('.about-portrait');
  let scrollFrame = 0;
  let lenisFrame = 0;
  let heroVisible = true;

  function smoothFrame(time) {
    if (!window.siteScroll || document.hidden) { lenisFrame = 0; return; }
    window.siteScroll.raf(time);
    lenisFrame = requestAnimationFrame(smoothFrame);
  }
  function startSmoothScroll() {
    if (typeof Lenis !== 'function' || motionPreference.matches || window.siteScroll) return;
    window.siteScroll = new Lenis({
      autoRaf: false,
      lerp: .1,
      smoothWheel: true,
      syncTouch: false,
      stopInertiaOnNavigate: true
    });
    if (document.documentElement.matches('.intro-locked, .route-changing') || document.body.matches('.menu-is-open, .signature-is-open')) window.siteScroll.stop();
    if (!document.hidden && !lenisFrame) lenisFrame = requestAnimationFrame(smoothFrame);
  }
  startSmoothScroll();

  // Repeat one measured name far enough to cover the hero throughout a full lap.
  const nameUnit = marquee.firstElementChild;
  function sizeNameTrack() {
    const width = nameUnit.getBoundingClientRect().width;
    const heroWidth = hero.clientWidth;
    if (!width || !heroWidth) return;
    const speed = heroWidth <= 700 ? 48 : Math.max(34, Math.min(heroWidth * .06375, 136));
    marquee.style.setProperty('--name-end', `-${width}px`);
    marquee.style.setProperty('--name-period', `${width / speed}s`);
    const count = Math.ceil(heroWidth / width) + 2;
    while (marquee.children.length > count) marquee.lastElementChild.remove();
    while (marquee.children.length < count) {
      const copy = nameUnit.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      marquee.append(copy);
    }
    for (const copy of Array.from(marquee.children).slice(1)) {
      copy.firstElementChild.textContent = nameUnit.firstElementChild.textContent;
    }
  }
  const nameObserver = new ResizeObserver(sizeNameTrack);
  nameObserver.observe(hero);
  nameObserver.observe(nameUnit);
  sizeNameTrack();

  function updateMarquee() {
    marquee.classList.toggle('is-paused', !heroVisible || document.hidden || motionPreference.matches);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      heroVisible = entries[0].isIntersecting;
      updateMarquee();
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', () => {
    updateMarquee();
    if (document.hidden && lenisFrame) {
      cancelAnimationFrame(lenisFrame);
      lenisFrame = 0;
    } else if (!document.hidden && window.siteScroll && !lenisFrame) {
      lenisFrame = requestAnimationFrame(smoothFrame);
    }
  });
  updateMarquee();

  function paintPhotoEdge(remaining) {
    if (homePhoto.closest('[hidden]')) return;
    const width = photoSurface.clientWidth;
    const height = homePhoto.clientHeight;
    const extension = photoSurface.clientHeight - height;
    // A single fixed-size photo supplies both the rectangular area and curved edge.
    const controlY = height + 2 * extension * remaining;
    photoSurface.style.clipPath = "path('M0 0 H" + width + " V" + height + " Q" + width / 2 + " " + controlY + " 0 " + height + " Z')";
  }

  function paintScroll() {
    scrollFrame = 0;
    if (motionPreference.matches) { paintPhotoEdge(.32); return; }
    if (!document.querySelector('#page-home').hidden) {
      const heroRect = hero.getBoundingClientRect();
      if (heroRect.bottom > 0 && heroRect.top < innerHeight) {
        const traveled = Math.max(0, Math.min(hero.offsetHeight, -heroRect.top));
        hero.style.setProperty('--portrait-shift', `${(traveled * .13).toFixed(1)}px`);
        hero.style.setProperty('--role-shift', `${(-traveled * .08).toFixed(1)}px`);
        hero.style.setProperty('--name-shift', `${(-traveled * .12).toFixed(1)}px`);
      }
      const introRect = introButton.parentElement.getBoundingClientRect();
      if (introRect.bottom > 0 && introRect.top < innerHeight) {
        const progress = Math.max(-1, Math.min(1, (innerHeight * .55 - introRect.top) / innerHeight));
        introButton.style.setProperty('--about-button-shift', `${(-progress * 22).toFixed(1)}px`);
      }
    }
    if (aboutPhoto && !document.querySelector('#page-about').hidden) {
      const photoRect = aboutPhoto.getBoundingClientRect();
      if (photoRect.top < innerHeight && photoRect.bottom > 0) {
        const progress = Math.max(0, Math.min(1, (innerHeight * .96 - photoRect.top) / (innerHeight * 1.1)));
        const eased = progress * progress * (3 - 2 * progress);
        const travel = (innerHeight - 2 * photoRect.top - photoRect.height) / (innerHeight + photoRect.height);
        aboutBody.style.setProperty('--copy-travel', (travel * 18).toFixed(1) + 'px');
        aboutBody.style.setProperty('--photo-travel', (-travel * 7).toFixed(1) + 'px');
        aboutPhoto.style.setProperty('--photo-inset-x', ((1 - eased) * 13).toFixed(2) + '%');
        aboutPhoto.style.setProperty('--photo-inset-y', ((1 - eased) * 3).toFixed(2) + '%');
        aboutPhoto.style.setProperty('--photo-scale', (1.22 + (1 - eased) * .04).toFixed(3));
      }
    }
    if (!document.body.classList.contains('contact')) {
      const rect = footer.getBoundingClientRect();
      // 1 at first contact with the viewport; 0 when the footer is fully exposed.
      if (rect.top >= innerHeight) { paintPhotoEdge(1); return; }
      // Account for fractional CSS pixels at the bottom of the document.
      const hiddenHeight = rect.bottom - innerHeight;
      const remaining = hiddenHeight < 1 ? 0 : Math.min(1, hiddenHeight / rect.height);
      const depth = Math.min(290, innerHeight * .32, rect.height * .42);
      paintPhotoEdge(remaining);
      footer.style.setProperty('--footer-remaining', remaining.toFixed(4));
      footer.style.setProperty('--sheet-offset', (-remaining * depth).toFixed(2) + 'px');
      footer.style.setProperty('--footer-button-shift', (-remaining * 42).toFixed(1) + 'px');
    }
  }
  function scheduleScroll() { if (!scrollFrame) scrollFrame = requestAnimationFrame(paintScroll); }
  addEventListener('scroll', scheduleScroll, { passive: true });
  addEventListener('resize', scheduleScroll);

  function prepareIntroWords() {
    if (motionPreference.matches || intro.classList.contains('is-revealed')) return;
    const value = intro.textContent;
    const segments = typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter(document.documentElement.lang, { granularity: 'word' }).segment(value), part => part.segment)
      : value.split(/(\s+)/);
    const fragment = document.createDocumentFragment();
    let count = 0;
    let lastWord = null;
    segments.forEach(segment => {
      if (/^\s+$/.test(segment)) { fragment.append(document.createTextNode(segment)); return; }
      if (lastWord && /^[.,!?;:，。！？；：、)\]}]+$/.test(segment)) { lastWord.append(segment); return; }
      const mask = document.createElement('span');
      const word = document.createElement('span');
      mask.className = 'motion-word';
      word.className = 'motion-word-inner';
      word.style.setProperty('--word-delay', `${Math.min(count * 18, 430)}ms`);
      word.textContent = segment;
      mask.append(word);
      fragment.append(mask);
      lastWord = word;
      count += 1;
    });
    const visualWords = document.createElement('span');
    visualWords.setAttribute('aria-hidden', 'true');
    visualWords.append(fragment);
    intro.setAttribute('aria-label', value);
    intro.replaceChildren(visualWords);
  }

  const targets = document.querySelectorAll('.reveal, .home-entries a, .work .caption, .outline, .about-copy p, .about-more-copy p, .about-more h2, .interior h1, .work-list article, .case-facts, .case-section');
  let observer;
  function reveal(element) {
    element.classList.add('is-revealed');
    observer?.unobserve(element);
  }
  if ('IntersectionObserver' in window && !motionPreference.matches) {
    observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) reveal(entry.target);
    }), { rootMargin: '0px 0px -12% 0px', threshold: .01 });
    targets.forEach(element => {
      const rect = element.getBoundingClientRect();
      const onScreen = !element.closest('[hidden]') && rect.bottom > 0 && rect.top < innerHeight * .88;
      if (onScreen) { element.classList.add('is-revealed'); return; }
      element.classList.add('motion-pending');
      if (element === intro) prepareIntroWords();
      observer.observe(element);
    });
    document.addEventListener('pointerdown', event => {
      const target = event.target.closest('.motion-pending');
      if (target) reveal(target);
    });
    document.addEventListener('focusin', event => {
      const target = event.target.closest('.motion-pending');
      if (target) reveal(target);
    });
  }

  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) {
      window.siteScroll?.destroy();
      window.siteScroll = null;
      if (lenisFrame) cancelAnimationFrame(lenisFrame);
      lenisFrame = 0;
      targets.forEach(reveal);
      observer?.disconnect();
    } else startSmoothScroll();
    updateMarquee();
    scheduleScroll();
  });
  window.siteMotion = {
    refresh() { window.siteScroll?.resize(); scheduleScroll(); },
    languageChanged() { sizeNameTrack(); prepareIntroWords(); window.siteScroll?.resize(); scheduleScroll(); }
  };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const cursor = document.createElement('div');
    cursor.className = 'view-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    const plate = document.createElement('div');
    plate.className = 'view-plate';
    const label = document.createElement('span');
    cursor.append(plate, label);
    document.body.append(cursor);
    const rail = document.createElement('div');
    rail.className = 'view-rail';
    plate.append(rail);
    const selector = '.home-entries a, .project-link, .document-list a, .case-next';
    const pictureLinks = new Map();
    for (const group of document.querySelectorAll('.home-entries, .work-list, .document-list')) {
      const entries = [];
      for (const link of group.querySelectorAll('a[data-preview]')) {
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.src = link.dataset.preview;
        if (link.dataset.previewColor) img.style.backgroundColor = link.dataset.previewColor;
        if (link.dataset.previewFull) img.style.padding = '0 6%';
        entries.push({link, img});
        pictureLinks.set(link, entries);
      }
    }
    let shownEntries = [];
    function showPicture(link, continuing) {
      // Filtering a list also removes those thumbnails from its sliding strip.
      const entries = (pictureLinks.get(link) || []).filter(item => !item.link.closest('[hidden]'));
      const index = entries.findIndex(item => item.link === link);
      if (index < 0) {
        cursor.classList.remove('with-picture');
        return;
      }
      const sameRail = entries.length === shownEntries.length &&
        entries.every((item, position) => item === shownEntries[position]);
      const slide = continuing && sameRail && cursor.classList.contains('with-picture');
      if (!sameRail) {
        rail.replaceChildren(...entries.map(item => item.img));
        shownEntries = entries;
      }
      rail.style.transitionDuration = slide ? '' : '0s';
      rail.style.transform = 'translate3d(0,' + (-index * 100) + '%,0)';
      cursor.classList.add('with-picture');
    }
    function linkAt(element) {
      // The 1px divider belongs to the row, even when the pointer hits its article.
      return element?.closest(selector) ||
        element?.closest('.work-list:not(.grid) article')?.querySelector('.project-link');
    }
    let active = null, pointer = null, frame = 0, last = 0, hitFrame = 0;
    let exitingUntil = 0;
    let x = 0, y = 0, imageX = 0, imageY = 0;
    function hide() {
      if (!active) return;
      active = null;
      exitingUntil = performance.now() + 420;
      cursor.classList.remove('visible');
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function forget() {
      pointer = null;
      hide();
    }
    function paint(time) {
      frame = 0;
      if (!pointer || (!active && time >= exitingUntil)) { last = 0; return; }
      const dt = last ? Math.min(48, time - last) : 16.7;
      last = time;
      const ease = 1 - Math.exp(-dt / 48);
      const drift = 1 - Math.exp(-dt / 113);
      x += (pointer.x - x) * ease;
      y += (pointer.y - y) * ease;
      imageX += (pointer.x - imageX) * drift;
      imageY += (pointer.y - imageY) * drift;
      cursor.style.setProperty('--cursor-x', x + 'px');
      cursor.style.setProperty('--cursor-y', y + 'px');
      const half = Math.min(320, innerWidth * .28, innerHeight * .52) / 2;
      const clamp = (v, limit) => Math.max(half + 8, Math.min(v, limit - half - 8));
      plate.style.setProperty('--plate-x', (clamp(imageX, innerWidth) - x) + 'px');
      plate.style.setProperty('--plate-y', (clamp(imageY, innerHeight) - y) + 'px');
      if (Math.abs(pointer.x - imageX) + Math.abs(pointer.y - imageY) + Math.abs(pointer.x - x) + Math.abs(pointer.y - y) > .12) frame = requestAnimationFrame(paint);
      else last = 0;
    }
    function updateCursorLabel() {
      const chinese = document.documentElement.lang === 'zh';
      if (active?.classList.contains('case-next')) {
        label.textContent = chinese ? '下一段经历' : 'Next case';
      } else {
        label.textContent = chinese ? '查看' : 'View';
      }
    }
    function select(link) {
      if (!link || motionPreference.matches || document.documentElement.classList.contains('route-changing')) { hide(); return; }
      if (link !== active) {
        const grid = !!link.closest('.work-list.grid');
        const wasVisible = !!active || performance.now() < exitingUntil;
        if (!wasVisible) {
          x = imageX = pointer.x;
          y = imageY = pointer.y;
          cursor.style.setProperty('--cursor-x', x + 'px');
          cursor.style.setProperty('--cursor-y', y + 'px');
        }
        cursor.classList.toggle('grid-view', grid);
        cursor.classList.toggle('next-view', link.classList.contains('case-next'));
        if (grid) cursor.classList.remove('with-picture');
        else showPicture(link, wasVisible);
        active = link;
        updateCursorLabel();
        cursor.classList.add('visible');
      }
      if (!frame) frame = requestAnimationFrame(paint);
    }
    document.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') { forget(); return; }
      pointer = { x: event.clientX, y: event.clientY };
      select(linkAt(event.target));
    }, { passive: true });
    function refreshHit() {
      hitFrame = 0;
      if (pointer) select(linkAt(document.elementFromPoint(pointer.x, pointer.y)));
    }
    document.addEventListener('scroll', () => {
      if (pointer && !hitFrame) hitFrame = requestAnimationFrame(refreshHit);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', forget);
    window.addEventListener('blur', forget);
    document.addEventListener('site-route-start', forget);
    document.addEventListener('site-language-change', updateCursorLabel);
    document.addEventListener('pointerdown', forget);
    document.addEventListener('keydown', forget);
    motionPreference.addEventListener('change', forget);
  }
  scheduleScroll();
})();
