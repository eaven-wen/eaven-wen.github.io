(() => {
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.hero');
  const marquee = document.querySelector('.marquee');
  const intro = document.querySelector('.intro-large');
  const introButton = document.querySelector('.intro-side .magnetic-zone');
  const footer = document.querySelector('footer');
  const footerTop = footer.querySelector('.footer-top');
  const footerCurve = footer.querySelector('.footer-curve');
  const homePhoto = document.querySelector('#page-home .image-section');
  const photoSurface = homePhoto.querySelector('.image-surface');
  // Wait until the lake section is approaching, including on a restored scroll.
  const lake = photoSurface.querySelector('img[data-src]');
  function requestLake() {
    lake.sizes = '100vw';
    lake.srcset = 'assets/lake-boat-original-1080.jpg 1080w, assets/lake-boat-original-2048.jpg 2048w, assets/lake-boat-original.jpg 4096w';
    lake.src = lake.dataset.src;
    lake.removeAttribute('data-src');
  }
  if ('IntersectionObserver' in window) {
    const nearLake = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      nearLake.disconnect();
      requestLake();
    }, {rootMargin: Math.round(innerHeight * .95) + 'px 0px'});
    nearLake.observe(homePhoto);
  } else requestLake();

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
      // Spread the last few pixels of a wheel stroke without delaying touch input.
      lerp: .086,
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

  // Add a short impulse without ever resetting the name's position or period.
  let lastScroll = scrollY, lastSample = 0, impulse = 0, velocity = 1, running = 0, stamp = 0;
  function coastName(now) {
    running = 0;
    const dt = Math.min(48, now - stamp);
    stamp = now;
    const travel = marquee.getAnimations().find(a => a.animationName === 'travel');
    if (!travel?.updatePlaybackRate) return;
    impulse *= Math.exp(-dt / 245);
    velocity += (1 + impulse - velocity) * -Math.expm1(-dt / 56);
    if (heroVisible && !motionPreference.matches && !document.hidden &&
        Math.abs(impulse) + Math.abs(velocity - 1) > .012) {
      running = requestAnimationFrame(coastName);
    } else { velocity = 1; impulse = 0; }
    // Keep the infinite CSS track away from time zero while reversing.
    if (velocity < 0 && travel.currentTime < 1800) {
      travel.currentTime += travel.effect.getComputedTiming().duration;
    }
    travel.updatePlaybackRate(velocity);
  }
  window.addEventListener('scroll', () => {
    const now = performance.now();
    const speed = (scrollY - lastScroll) / Math.max(7, Math.min(50, now - lastSample));
    lastScroll = scrollY;
    lastSample = now;
    if (!heroVisible || motionPreference.matches || document.hidden ||
        document.documentElement.classList.contains('route-changing')) return;
    // Preserve momentum through small wheel deltas and smoothly reverse on a turn.
    const push = 3.6 * Math.tanh(speed / 1.1);
    if (Math.abs(push) > Math.abs(impulse) || push * impulse < 0) impulse = push;
    if (!running) { stamp = now; running = requestAnimationFrame(coastName); }
  }, { passive: true });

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
    if (motionPreference.matches) {
      if (hero.style.getPropertyValue('--portrait-shift')) {
        for (const key of ['portrait-shift','portrait-scale','role-shift','role-drift','role-opacity','name-shift','name-rise'])
          hero.style.removeProperty('--' + key);
        introButton.style.removeProperty('--about-button-shift');
      }
      paintPhotoEdge(.32);
      return;
    }
    if (!document.querySelector('#page-home').hidden) {
      const heroRect = hero.getBoundingClientRect();
      if (heroRect.bottom > 0 && heroRect.top < innerHeight) {
        // The headline is the foreground. Keep its horizontal inertia and
        // give it a separate rise as the photo lingers behind the fold.
        const t = Math.max(0, Math.min(1, -heroRect.top / heroRect.height));
        const phone = heroRect.width <= 700;
        // Keep the foreground moving through the first half of the scroll, then ease off.
        const arc = t * (1.55 - .55 * t);
        const exit = Math.max(0, Math.min(1, (t - .09) / (phone ? .20 : .28)));
        const release = exit * exit * (3 - 2 * exit);
        const px = value => (value * heroRect.height).toFixed(2) + 'px';
        hero.style.setProperty('--portrait-shift', px(t * (phone ? .28 : .31) / (1 + t * .74)));
        hero.style.setProperty('--portrait-scale', (1.1 + arc * (phone ? .025 : .048)).toFixed(4));
        hero.style.setProperty('--role-shift', px(t * (phone ? .14 : .044)));
        hero.style.setProperty('--role-drift', px(release * (phone ? .017 : .043)));
        hero.style.setProperty('--role-opacity', (1 - release).toFixed(4));
        hero.style.setProperty('--name-shift', px(-t * .12));
        hero.style.setProperty('--name-rise', px(-arc * (phone ? .097 : .095)));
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
      if (rect.top >= innerHeight) { paintPhotoEdge(1); return; }
      const hidden = Math.max(0, rect.bottom - innerHeight);
      const remaining = hidden < 1 ? 0 : Math.min(1, hidden / rect.height);
      // Limit parallax to 40% of scroll and lateral travel to 10%.
      // Ease into that depth only once the title has room under the moving edge.
      const inset = footerTop.offsetTop;
      const edge = footerCurve.offsetHeight || (document.body.classList.contains('home')
        ? Math.max(32, Math.min(112, innerWidth * .065)) : 0);
      const depth = Math.min(inset * 1.18, rect.height * .4);
      const drift = depth * remaining;
      const clearance = drift + edge * remaining + Math.min(20, inset * .13) - inset;
      // Keep the headline on the dark side of the curve, even if scrolling stops.
      const lift = Math.min(drift, .5 * (clearance + Math.hypot(clearance, 6)));
      const buttonTravel = Math.min(78, rect.width * .075, rect.height * .1);
      paintPhotoEdge(remaining);
      footer.style.setProperty('--footer-remaining', remaining.toFixed(4));
      footer.style.setProperty('--sheet-offset', (-drift).toFixed(2) + 'px');
      footer.style.setProperty('--title-clearance', lift.toFixed(2) + 'px');
      footer.style.setProperty('--footer-button-shift', (-remaining * buttonTravel).toFixed(2) + 'px');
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
    let lastWord = null;
    segments.forEach(segment => {
      if (/^\s+$/.test(segment)) { fragment.append(document.createTextNode(segment)); return; }
      if (lastWord && /^[.,!?;:，。！？；：、)\]}]+$/.test(segment)) { lastWord.append(segment); return; }
      const mask = document.createElement('span');
      const word = document.createElement('span');
      mask.className = 'motion-word';
      word.className = 'motion-word-inner';
      word.textContent = segment;
      mask.append(word);
      fragment.append(mask);
      lastWord = word;
    });
    const visualWords = document.createElement('span');
    visualWords.setAttribute('aria-hidden', 'true');
    visualWords.append(fragment);
    intro.setAttribute('aria-label', value);
    intro.replaceChildren(visualWords);
  }

  function sequenceLines() {
    // Read the actual wrapped lines once at entry, including on a rotated phone.
    const words = Array.from(intro.querySelectorAll('.motion-word-inner'));
    const tops = words.map(word => word.parentElement.offsetTop);
    let line = 0, first = 0;
    words.forEach((word, index) => {
      if (tops[index] !== tops[first]) { line++; first = index; }
      const delay = Math.min(270, line * 58) + Math.min(45, (index - first) * 9);
      word.style.setProperty('--word-delay', delay + 'ms');
    });
  }

  const targets = document.querySelectorAll('.reveal, .home-entries a, .work .caption, .outline, .about-copy p, .about-more-copy p, .about-more h2, .interior h1, .work-list article, .case-facts, .case-highlights li, .document-list a, .contact-question');
  let observer;
  function reveal(element) {
    element.classList.add('is-revealed');
    observer?.unobserve(element);
  }
  if ('IntersectionObserver' in window && !motionPreference.matches) {
    let previousY = scrollY;
    observer = new IntersectionObserver(entries => {
      const direction = scrollY < previousY ? -1 : 1;
      previousY = scrollY;
      const entering = entries.filter(entry => entry.isIntersecting);
      entering.sort((a, b) => direction * (a.boundingClientRect.top - b.boundingClientRect.top));
      const groups = new Map();
      for (const {target, boundingClientRect} of entering) {
        if (target === intro) sequenceLines();
        const parent = target.parentElement;
        const order = groups.get(parent) || 0;
        groups.set(parent, order + 1);
        // A fast jump or history restore must not queue a screenful of rows.
        const nearEdge = direction > 0 ? boundingClientRect.top > innerHeight * .55
          : boundingClientRect.bottom < innerHeight * .45;
        if (order && nearEdge && !target.matches('.work-list article')) {
          target.style.setProperty('--entry-delay', Math.min(120, order * 48) + 'ms');
          const clear = () => target.style.removeProperty('--entry-delay');
          setTimeout(clear, 1100);
        }
        reveal(target);
      }
    }, { rootMargin: '0px 0px -20px 0px', threshold: .01 });
    targets.forEach(element => {
      const rect = element.getBoundingClientRect();
      const onScreen = !element.closest('[hidden]') && rect.bottom > 0 && rect.top < innerHeight - 32;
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
    const caption = document.createElement('i');
    label.append(caption);
    cursor.append(plate, label);
    document.body.append(cursor);
    const rail = document.createElement('div');
    rail.className = 'view-rail';
    plate.append(rail);
    const selector = '.home-entries a, .project-link, .document-list a, .case-next';
    const pictureLinks = new Map();
    // Only warm thumbnails near visible rows. The first hover can also load on demand.
    const warm = link => {
      const img = pictureLinks.get(link)?.find(item => item.link === link)?.img;
      if (img && !img.hasAttribute('src')) img.src = link.dataset.preview;
    };
    const nearby = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        warm(target);
        nearby.unobserve(target);
      }
    }, {rootMargin: '240px 0px'});
    for (const group of document.querySelectorAll('.home-entries, .work-list, .document-list')) {
      const entries = [];
      for (const link of group.querySelectorAll('a[data-preview]')) {
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.fetchPriority = 'low';
        if (link.dataset.previewColor) img.style.backgroundColor = link.dataset.previewColor;
        if (link.dataset.previewFull) img.style.padding = '0 6%';
        entries.push({link, img});
        pictureLinks.set(link, entries);
        nearby.observe(link);
      }
    }
    let shownEntries = [], previewRequest = 0;


    function showPicture(link, continuing) {
      // Filtering a list also removes those thumbnails from its sliding strip.
      const entries = (pictureLinks.get(link) || []).filter(item => !item.link.closest('[hidden]'));
      const request = ++previewRequest;
      const index = entries.findIndex(item => item.link === link);
      if (index < 0) {
        cursor.classList.remove('with-picture');
        return;
      }
      warm(link);
      const img = entries[index].img;
      // Show the cursor immediately. Let the plate wait for the actual thumbnail.
      if (!img.complete || !img.naturalWidth) {
        cursor.classList.remove('with-picture');
        img.decode().then(() => {
          if (request === previewRequest && active === link && !cursor.classList.contains('grid-view'))
            showPicture(link, false);
        }).catch(() => {});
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
    let exitingUntil = 0, layered = false, textX = 0, textY = 0;
    // The button leads the artwork. Its lettering tracks slightly closer to the pointer.
    // Limit the separation on fast flicks so the word stays inside the disk.
    let x = 0, y = 0, imageX = 0, imageY = 0;
    function hide() {
      if (!active) return;
      active = null;
      exitingUntil = performance.now() + (layered ? 400 : 360);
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
      const reach = Math.tanh(Math.hypot(pointer.x - x, pointer.y - y) / 195);
      const ease = 1 - Math.exp(-dt / (layered ? 72 - reach * 32 : 42 - reach * 15));
      const drift = 1 - Math.exp(-dt / (layered ? 119 - reach * 39 : 86 - reach * 24));
      x += (pointer.x - x) * ease;
      y += (pointer.y - y) * ease;
      imageX += (pointer.x - imageX) * drift;
      imageY += (pointer.y - imageY) * drift;
      cursor.style.setProperty('--cursor-x', x + 'px');
      cursor.style.setProperty('--cursor-y', y + 'px');
      if (layered) {
        const lead = 1 - Math.exp(-dt / (55 - reach * 25));
        textX += (pointer.x - textX) * lead;
        textY += (pointer.y - textY) * lead;
        const limit = d => 6 * Math.tanh(d / 6);
        caption.style.transform = 'translate3d(' + limit(textX - x) + 'px,' + limit(textY - y) + 'px,0)';
      }
      const half = Math.min(320, innerWidth * .28, innerHeight * .52) / 2;
      const clamp = (v, limit) => layered ? v : Math.max(half + 8, Math.min(v, limit - half - 8));
      plate.style.setProperty('--plate-x', (clamp(imageX, innerWidth) - x) + 'px');
      plate.style.setProperty('--plate-y', (clamp(imageY, innerHeight) - y) + 'px');
      if (Math.abs(pointer.x - imageX) + Math.abs(pointer.y - imageY) + Math.abs(pointer.x - x) + Math.abs(pointer.y - y) > .12) frame = requestAnimationFrame(paint);
      else last = 0;
    }
    function updateCursorLabel() {
      const chinese = document.documentElement.lang === 'zh';
      if (active?.classList.contains('case-next')) {
        caption.textContent = chinese ? '下一段经历' : 'Next case';
      } else {
        caption.textContent = chinese ? '查看' : 'View';
      }
    }
    function select(link) {
      if (!link || motionPreference.matches || document.documentElement.classList.contains('route-changing')) { hide(); return; }
      if (link !== active || (!!link.closest('.work-list.grid') !== cursor.classList.contains('grid-view'))) {
        const grid = !!link.closest('.work-list.grid');
        const wasVisible = !!active || performance.now() < exitingUntil;
        if (!wasVisible || (!active && Math.hypot(pointer.x - x, pointer.y - y) > 180)) {
          x = imageX = pointer.x;
          y = imageY = pointer.y;
          last = 0;
          cursor.style.setProperty('--cursor-x', x + 'px');
          cursor.style.setProperty('--cursor-y', y + 'px');
        }
        const list = !!link.closest('#work-list:not(.grid), .home-entries, .document-list');
        const next = link.classList.contains('case-next');
        if (!wasVisible || !layered || !(list || next)) {
          textX = x;
          textY = y;
          caption.style.transform = '';
        }
        layered = list || next;
        if (!wasVisible) {
          plate.style.removeProperty('--plate-x');
          plate.style.removeProperty('--plate-y');
        }
        cursor.classList.toggle('list-view', list);
        cursor.classList.toggle('grid-view', grid);
        cursor.classList.toggle('next-view', next);
        if (grid) { previewRequest++; cursor.classList.remove('with-picture'); }
        else showPicture(link, wasVisible);
        active = link;
        updateCursorLabel();
        if (layered && !wasVisible) {
          // Commit the collapsed state once on entry, even after a non-Work cursor.
          // Do not interrupt the running transition when moving between rows.
          cursor.classList.add('priming');
          void cursor.offsetWidth;
          cursor.classList.remove('priming');
        }
        cursor.classList.add('visible');
      }
      if (!frame) frame = requestAnimationFrame(paint);
    }
    document.addEventListener('pointermove', event => {
      if (handingOff) return;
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
    document.addEventListener('site-preview-open', forget);
    document.addEventListener('site-work-layout', () => {
      if (pointer && !hitFrame) hitFrame = requestAnimationFrame(refreshHit);
    });
    // Let the curtain hide the artwork. Keep cancelled clicks and modifier-clicks local.
    let handingOff = false;
    document.addEventListener('site-route-start', () => {
      if (motionPreference.matches || !active?.matches('.project-link, .home-entries a, .case-next')) {
        forget();
        return;
      }
      handingOff = true;
      pointer = null;
      cursor.classList.add('departing');
      document.addEventListener('site-route-covered', () => {
        handingOff = false;
        cursor.classList.remove('departing');
        forget();
      }, { once: true });
    });
    document.addEventListener('site-language-change', updateCursorLabel);
    // Keep the next artwork raised until the existing black curtain covers it.
    // A cancelled press never starts the page transition.
    document.addEventListener('pointerdown', event => {
      if (active?.matches('.case-next, .project-link, .home-entries a') && event.pointerType !== 'touch' && event.button === 0) {
        cursor.classList.add('pressed');
      } else forget();
    });
    function release() { cursor.classList.remove('pressed'); }
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    document.addEventListener('click', event => {
      const link = event.target.closest('.case-next');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          !document.documentElement.classList.contains('route-changing')) return;
      link.classList.add('opening');
      document.addEventListener('site-route-covered', () => link.classList.remove('opening'), {once: true});
    });
    document.addEventListener('pointercancel', forget);
    document.addEventListener('visibilitychange', forget);
    document.addEventListener('keydown', forget);
    motionPreference.addEventListener('change', forget);
  }
  scheduleScroll();
})();

// Keep touch and keyboard activation continuous under the outgoing curtain.
document.addEventListener('click', event => {
  const next = event.target.closest('.case-next');
  if (!next || !event.defaultPrevented || !document.documentElement.classList.contains('route-changing')) return;
  next.classList.add('opening');
  document.addEventListener('site-route-covered',()=>next.classList.remove('opening'),{once:true});
});
