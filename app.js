const loader = document.querySelector('.loader');
const greeting = document.querySelector('#greeting');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = reducedMotion.matches;
const greetings = [
  { text: 'Hello', lang: 'en' },
  { text: '你好', lang: 'zh' },
  { text: 'Bonjour', lang: 'fr' },
  { text: 'Ciao', lang: 'it' },
  { text: 'Hola', lang: 'es' },
  { text: 'こんにちは', lang: 'ja' },
  { text: 'Привет', lang: 'ru' },
  { text: 'مرحبا', lang: 'ar' },
  { text: 'Hallo', lang: 'de' }
];

function startIntro(name) {
  if (reduced) {
    loader.remove();
    document.body.classList.add('intro-complete');
    return;
  }
  const words = name === 'home' ? greetings : [{ text: pageLabels[name][0], lang: 'en' }];
  const covered = document.querySelectorAll('.site-nav, .menu-button, .page, footer');
  let index = 0, timer;
  document.documentElement.classList.add('intro-locked');
  covered.forEach(element => { element.inert = true; });
  function finish() {
    clearTimeout(timer);
    document.removeEventListener('site-route-start', finish);
    reducedMotion.removeEventListener('change', finish);
    loader.remove();
    covered.forEach(element => { element.inert = false; });
    document.documentElement.classList.remove('intro-locked');
    document.body.classList.add('intro-complete');
    window.siteScroll?.start();
  }
  document.addEventListener('site-route-start', finish, { once: true });
  reducedMotion.addEventListener('change', finish, { once: true });
  greeting.textContent = words[0].text;
  function advance() {
    index++;
    if (index < words.length) {
      greeting.textContent = words[index].text;
      greeting.lang = words[index].lang;
      timer = setTimeout(advance, index === words.length - 1 ? 220 : 150);
      return;
    }
    if (name === 'home' && current === 'home' && window.signWelcome && !scrollY) {
      const land = window.signWelcome(loader);
      timer = setTimeout(() => { land(); revealHome(); }, 1450);
    } else revealHome();
  }
  function revealHome() {
    loader.classList.add('done');
    if (current === 'home' && name === 'home') document.body.classList.add('intro-opening');
    setTimeout(() => document.body.classList.remove('intro-opening'), 1200);
    timer = setTimeout(finish, 1000);
  }
  timer = setTimeout(advance, name === 'home' ? 850 : 620);
}

const menu = document.querySelector('.menu');
const menuButton = document.querySelector('.menu-button');
const menuBackdrop = document.querySelector('.menu-backdrop');
const menuLaunch = document.querySelector('.menu-launch');
let menuOpen = false;
let backdropTimer;

// The threshold absorbs hand jitter and elastic overscroll at the ends of the page.
let menuAnchor = 0;
function updateMenuButton() {
  const mobile = innerWidth <= 700 || (innerWidth <= 1024 && matchMedia('(pointer: coarse)').matches);
  const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
  const delta = y - menuAnchor;
  if (!mobile || menuOpen || y < 60 || delta <= -10) {
    menuButton.classList.remove('reading');
    menuAnchor = y;
  } else if (delta >= 16) {
    menuButton.classList.add('reading');
    menuAnchor = y;
  }
  const floating = menuButton.classList.contains('visible');
  const threshold = innerWidth <= 700 ? (floating ? 90 : 116) : (floating ? 120 : 150);
  menuButton.classList.toggle('visible', menuOpen || scrollY > threshold);
}

function setMenu(open, restoreFocus = false) {
  if (menuOpen === open) return;
  menuOpen = open;
  clearTimeout(backdropTimer);
  menuLaunch.setAttribute('aria-expanded', String(open));
  if (!open && restoreFocus && innerWidth <= 700 && scrollY <= 90) {
    menuLaunch.focus({ preventScroll: true });
  } else if (!open && menu.contains(document.activeElement)) {
    (restoreFocus ? menuButton : document.querySelector('.site-nav a')).focus({ preventScroll: true });
  }
  menu.inert = !open;
  menu.setAttribute('aria-hidden', String(!open));
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', document.documentElement.lang === 'zh' ? (open ? '关闭菜单' : '打开菜单') : (open ? 'Close menu' : 'Open menu'));
  document.body.classList.toggle('menu-is-open', open);
  menu.classList.toggle('open', open);
  updateMenuButton();
  if (open) {
    menu.scrollTop = 0;
    menuButton.focus({ preventScroll: true });
    menuBackdrop.hidden = false;
    requestAnimationFrame(() => { if (menuOpen) menuBackdrop.classList.add('open'); });
    window.siteScroll?.stop();
  } else {
    menuBackdrop.classList.remove('open');
    backdropTimer = setTimeout(() => { if (!menuOpen) menuBackdrop.hidden = true; }, 600);
    window.siteScroll?.start();
  }
}

menuLaunch.addEventListener('click', () => setMenu(true));
menuButton.addEventListener('click', () => setMenu(!menuOpen, true));
menuBackdrop.addEventListener('click', () => setMenu(false, true));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuOpen) setMenu(false, true);
  if (event.key !== 'Tab' || !menuOpen) return;
  const focusable = [menuButton, ...menu.querySelectorAll('a, button')];
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
addEventListener('scroll', updateMenuButton, { passive: true });
addEventListener('resize', updateMenuButton);
updateMenuButton();

function clock() {
  const locale = document.documentElement.lang === 'zh' ? 'zh-CN' : 'en-US';
  const time = new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: true
  }).format(new Date());
  document.querySelector('#clock').textContent = 'GMT+8 ' + time;
}
clock();
setInterval(clock, 1000);

const pages = ['home', 'work', 'about', 'contact'];
const curtain = document.querySelector('.transition');
const pageLabels = { home: ['Home', '首页'], work: ['Work', '经历'], about: ['About', '关于'], contact: ['Contact', '联系'] };
let current = 'home';
let currentEntry = null;
let transitioning = false;
let queuedRoute = null;
let transitionTarget = null;

function readRoute() {
  const [page, entry] = location.hash.slice(1).split('/');
  return { name: pages.includes(page) ? page : 'home', entry: page === 'work' ? entry || null : null };
}

function validEntry(name, entry) {
  if (name !== 'work' || !entry) return null;
  const study = document.getElementById('case-' + entry);
  return study && study.parentElement.id === 'case-studies' ? entry : null;
}

function scrollToTop(immediate = false) {
  if (window.siteScroll) window.siteScroll.scrollTo(0, { immediate, force: true });
  else window.scrollTo({ top: 0, behavior: immediate || reducedMotion.matches ? 'instant' : 'smooth' });
}

function updateTitle() {
  const label = pageLabels[current][document.documentElement.lang === 'zh' ? 1 : 0];
  const caseTitle = currentEntry && document.querySelector('#case-' + currentEntry + ' .case-title');
  const name = document.documentElement.lang === 'zh' ? '文与同' : 'Yutong Wen';
  document.title = (current === 'home' ? '' : (caseTitle?.textContent || label) + ' — ') + name;
}

function showPage(name, entry = null) {
  current = pages.includes(name) ? name : 'home';
  currentEntry = validEntry(current, entry);
  pages.forEach(page => { document.querySelector('#page-' + page).hidden = page !== current; });
  document.querySelector('#work-index').hidden = Boolean(currentEntry);
  document.querySelectorAll('.case-study').forEach(study => {
    study.hidden = study.id !== 'case-' + currentEntry;
  });
  document.body.classList.remove(...pages);
  document.body.classList.add(current);
  updateTitle();
  document.querySelectorAll('[data-route]').forEach(link => {
    const isNavigation = Boolean(link.closest('.site-nav, .menu-content'));
    const isSameEntry = current === 'work' && link.dataset.entry && link.dataset.entry === currentEntry;
    if (link.dataset.route === current && (isNavigation || isSameEntry)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const state = history.state;
  visit = state?.visit ?? null;
  const saved = positions.get(visit);
  if (current === 'work' && !currentEntry && (saved?.choices || state?.choices)) {
    applyChoices(saved?.choices || state.choices);
  }
  if (current === 'about' && state?.lake && window.lakePassage) { /* Positioned on arrival. */ } else if (saved) restorePosition(saved);
  else if (current === 'work' && !currentEntry && state?.listing) restoreListing(state.listing);
  else scrollToTop(true);
  // Refreshing a visit should reopen its own view, even after a history traversal.
  if (current === 'work' && !currentEntry) {
    history.replaceState({ ...history.state, choices: choices() }, '');
  }
  updateMenuButton();
  window.siteMotion?.refresh();
}


async function navigate(name, entry = null) {
  if (!pages.includes(name)) name = 'home';
  entry = validEntry(name, entry);
  if (transitioning) {
    // A second destination can arrive while the previous page is being revealed.
    if (curtain.classList.contains('is-leaving') && (name !== current || entry !== currentEntry)) {
      for (const effect of curtain.getAnimations({subtree:true})) effect.updatePlaybackRate(2);
    }
    queuedRoute = transitionTarget?.name === name && transitionTarget.entry === entry
      ? null : { name, entry };
    return;
  }
  setMenu(false);
  if (name === current && entry === currentEntry) { scrollToTop(); return; }
  // Keep each browser visit separate, even when two entries have the same URL.
  if (visit) {
    const position = rememberPosition();
    if (current === 'home' && entry) {
      const link = document.querySelector('#home-entries a[data-entry="' + entry + '"]');
      if (link && link.getBoundingClientRect().bottom > 0 && link.getBoundingClientRect().top < innerHeight) {
        position.source = position.anchor = link;
        position.top = link.getBoundingClientRect().top;
      }
    }
    document.dispatchEvent(new CustomEvent('site-save-position',{detail:position}));
    positions.set(visit, position);
    if (positions.size > 80) positions.delete(positions.keys().next().value);
  }
  if (name === 'home') {
    const portrait = new Image();
    portrait.fetchPriority = 'high';
    portrait.src = portraitSource();
  }
  const coverPhoto = entry && document.getElementById('case-' + entry)?.querySelector('.case-photo img');
  if (coverPhoto) {
    coverPhoto.fetchPriority = 'high';
    coverPhoto.loading = 'eager';
    coverPhoto.decode().catch(() => {});
  }
  transitioning = true;
  curtain.dataset.step = currentEntry && name === 'work' ? (entry ? 'next' : 'back') : 'page';
  document.dispatchEvent(new Event('site-route-start'));
  transitionTarget = { name, entry };
  document.body.classList.remove('intro-opening');
  document.documentElement.classList.add('route-changing');
  window.siteScroll?.stop();
  const label = document.querySelector('#transition-label');
  const updateLabel = () => {
    const id = transitionTarget.entry;
    const shortName = id && document.querySelector('.case-next[data-entry="' + id + '"] .next-title');
    curtain.classList.toggle('ink-case', !!shortName);
    label.textContent = shortName?.textContent || pageLabels[transitionTarget.name][document.documentElement.lang === 'zh' ? 1 : 0];
  };
  updateLabel();
  const animatePhase = async phase => {
    curtain.className = 'transition ' + phase;
    updateLabel();
    await Promise.allSettled(curtain.getAnimations().map(animation => animation.finished));
  };
  const changePage = () => {
    if (queuedRoute) {
      transitionTarget = queuedRoute;
      queuedRoute = null;
      updateLabel();
    }
    document.dispatchEvent(new Event('site-route-covered'));
    const betweenStudies = currentEntry && transitionTarget.entry && current === 'work' && transitionTarget.name === 'work';
    showPage(transitionTarget.name, transitionTarget.entry);
    focusCurrentPage();
    window.lakePassage?.arrive(current);
    if (current === 'work' && !currentEntry && !reducedMotion.matches) {
      const links = [...document.querySelectorAll('#work-list .project-link')].filter(a=>{
        const r = a.getBoundingClientRect();
        return r.height && r.top < innerHeight && r.bottom > 0;
      });
      links.slice(0,8).forEach((a,i)=>a.animate([{translate:'0 18px'},{translate:'0 0'}],
        {duration:510,delay:490+24*i,easing:'cubic-bezier(.2,.78,.23,1)',fill:'backwards'}));
    }
    if (transitionTarget.entry && !reducedMotion.matches && scrollY < 2) {
      // The lower edge uncovers the image first. Let it glide into place
      // while the next two bands are still under the curtain.
      const study = document.querySelector('.case-study:not([hidden])');
      const settle = (selector, shift, delay, duration) => {
        const node = study.querySelector(selector);
        if (!node || node.getBoundingClientRect().top >= innerHeight) return;
        node.animate([{ translate: '0 ' + shift + 'px' }, { translate: '0 0' }],
          { delay, duration, easing: 'cubic-bezier(.19,.76,.24,1)', fill: 'backwards' });
      };
      for (const selector of ['.wf-entry-row', '.case-title', '.case-subtitle']) {
        settle(selector, betweenStudies ? 34 : 28, betweenStudies ? 500 : 600, 640);
      }
      settle('.case-facts', 36, betweenStudies ? 460 : 550, 720);
      settle('.case-photo', 52, betweenStudies ? 400 : 485, 820);
    }
  };
  const motionMode = new URLSearchParams(location.search).get('motion');
  const studyPair = (!motionMode || motionMode === 'study')
    && ((current === 'home' && name === 'about') || (current === 'about' && name === 'home'));
  try {
    if (studyPair && document.startViewTransition && !reducedMotion.matches) {
      // Capture the actual outgoing viewport, including a gallery opened halfway down About.
      // Both pages share the transition. The incoming heading reveals at its final location.
      document.documentElement.classList.add('gallery-route-overlap');
      window.lakePassage?.prepare(current,name);
      const transition = document.startViewTransition(changePage);
      window.lakePassage?.watch(transition);
      await transition.finished;
    } else {
      if (!reducedMotion.matches) await animatePhase('is-entering');
      changePage();
      if (!reducedMotion.matches) await animatePhase('is-leaving');
    }
  } finally {
    document.documentElement.classList.remove('gallery-route-overlap');
    curtain.className = 'transition';
    document.documentElement.classList.remove('route-changing');
    window.lakePassage?.finish();
    if (!menuOpen && !document.querySelector('dialog[open]')) window.siteScroll?.start();
  }
  transitioning = false;
  transitionTarget = null;
  if (queuedRoute !== null) {
    const next = queuedRoute;
    queuedRoute = null;
    navigate(next.name, next.entry);
  }
}

// Record only geometry and navigation choices. Contact field values stay in the form.
// On a deliberate hover or keyboard focus, decode just the approached cover.
let coverTimer;
function prepareCase(link) {
  clearTimeout(coverTimer);
  if (!link || navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || '')) return;
  const cover = document.getElementById('case-' + link.dataset.entry)?.querySelector('.case-photo img');
  if (!cover || cover.loading !== 'lazy') return;
  coverTimer = setTimeout(() => {
    if (!link.getClientRects().length || transitioning) return;
    cover.fetchPriority = 'low';
    cover.loading = 'eager';
    cover.decode().catch(() => {});
  }, 165);
}
for (const link of document.querySelectorAll('a[data-route="work"][data-entry]')) {
  link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') prepareCase(link); });
  link.addEventListener('focus', () => { if (link.matches(':focus-visible')) prepareCase(link); });
  for (const event of ['pointerleave','blur']) link.addEventListener(event, () => clearTimeout(coverTimer));
}
document.addEventListener('site-route-start', () => clearTimeout(coverTimer));
const positions = new Map();
let visit;
function newVisit() { return performance.timeOrigin + '-' + performance.now(); }
function ensureVisit() {
  if (!history.state?.visit) history.replaceState({ ...history.state, visit: newVisit() }, '');
}
function choices() {
  return { filter: controls.querySelector('[data-filter].active').dataset.filter,
    view: controls.querySelector('[data-view].active').dataset.view };
}
function applyChoices(values) {
  for (const key of ['filter','view']) {
    const button = Array.from(controls.querySelectorAll('button')).find(b => b.dataset[key] === values[key]);
    if (button) applyWorkChoice(button, false, false);
  }
}
const landmarks = '.hero, .intro, #home-entries a, .image-section, .filters, .project-link, .case-title, .case-facts, .case-photo, .case-highlights li, .case-sources, .case-next, .about-body, .about-more, .fn-slot, .document-list a, .contact-question, .contact-send-row, .contact-group, footer';
// Remember the actual return target, even if another section crosses the
// reading line. Reuse the normal per-visit scroll position when nothing moved.
function anchorPicture(saved, source, anchor = source) {
  const r = anchor.getBoundingClientRect();
  if (!r.height || r.bottom <= 0 || r.top >= innerHeight) return saved;
  const gap = innerHeight - r.height;
  saved.source = source;
  saved.anchor = anchor;
  saved.top = r.top;
  // Share out the new free space in the same proportion. An image that
  // becomes taller than the display stays centred on its visible subject.
  const fraction = n => Math.min(1, Math.max(0, n));
  saved.picture = {
    space: gap > 1 ? fraction(r.top / gap) : .5,
    crop: gap < -1 ? fraction(r.top / gap) : .5
  };
  return saved;
}
function returnedPictureTop(saved, height) {
  const gap = innerHeight - height;
  return gap * (gap >= 0 ? saved.picture.space : saved.picture.crop);
}

function rememberPosition() {
  const listing = current === 'work' && !currentEntry;
  const saved = { y: scrollY, width: innerWidth, height: innerHeight, lang: document.documentElement.lang,
    choices: listing ? choices() : null };
  if (scrollY < 1) return saved;
  const readingLine = innerHeight * .33;
  let nearest = Infinity;
  for (const item of document.querySelectorAll(landmarks)) {
    const r = item.getBoundingClientRect();
    if (!r.height || r.bottom < 0 || r.top > innerHeight) continue;
    const d = Math.max(r.top - readingLine, readingLine - r.bottom, 0);
    if (d < nearest) { nearest = d; saved.anchor = item; saved.top = r.top; }
  }
  return saved;
}
function restorePosition(saved) {
  let y = saved.y;
  const changed = saved.width !== innerWidth || saved.height !== innerHeight || saved.lang !== document.documentElement.lang;
  if (changed && saved.anchor?.getClientRects().length) {
    const r = saved.anchor.getBoundingClientRect();
    const top = saved.picture ? returnedPictureTop(saved,r.height) : Math.max(24 - r.height, Math.min(saved.top, innerHeight - 48));
    y = scrollY + r.top - top;
  }
  if (window.siteScroll) {
    window.siteScroll.resize();
    window.siteScroll.scrollTo(y, { immediate: true, force: true });
  } else window.scrollTo({ top: y, behavior: 'instant' });
}

// Keep the viewport anchor per history entry, even when the visitor rotates the phone.
function rememberListing(link) {
  return {
    filter: document.querySelector('.filters [data-filter].active').dataset.filter,
    view: document.querySelector('.filters [data-view].active').dataset.view,
    project: link.dataset.entry,
    top: link.getBoundingClientRect().top,
    y: scrollY,
    width: innerWidth,
    height: innerHeight,
    language: document.documentElement.lang
  };
}

function restoreListing(listing) {
  applyChoices(listing);
  const link = Array.from(document.querySelectorAll('#work-list .project-link'))
    .find(a => a.dataset.entry === listing.project);
  let y = listing.y;
  const reflowed = listing.width !== innerWidth || listing.height !== innerHeight ||
    listing.language !== document.documentElement.lang;
  if (reflowed && link && link.getClientRects().length) {
    const height = link.getBoundingClientRect().height;
    const margin = Math.min(88, innerHeight * .13);
    const top = Math.max(margin, Math.min(listing.top, innerHeight - height - margin));
    y = scrollY + link.getBoundingClientRect().top - top;
  }
  if (window.siteScroll) {
    window.siteScroll.resize();
    window.siteScroll.scrollTo(y, { immediate: true, force: true });
  } else window.scrollTo({ top: y, behavior: 'instant' });
}

let pendingClick;
document.querySelectorAll('[data-route]').forEach(link => link.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  const name = link.dataset.route;
  const entry = validEntry(name, link.dataset.entry);
  const destination = readRoute();
  if (transitioning && destination.name === name && validEntry(name, destination.entry) === entry) return;
  if (name !== current || entry !== currentEntry || transitioning) {
    const state = { name, entry, visit: newVisit(), language: document.documentElement.lang };
    if (link.closest('#work-list')) {
      stopWorkMotion();
      state.origin = rememberListing(link);
      history.replaceState({ ...history.state, listing: state.origin }, '');
    } else if (link.matches('.case-next')) {
      state.origin = history.state?.origin;
    } else if (link.matches('.case-back')) {
      state.listing = history.state?.origin;
    }
    if (link.matches('.case-all')) state.choices = { ...choices(), filter: 'all' };
    // Replace an unshown click made during cover, never a browser history visit.
    const replace = transitioning && pendingClick === history.state?.visit && visit !== pendingClick;
    pendingClick = state.visit;
    history[replace ? 'replaceState' : 'pushState'](state, '', '#' + name + (entry ? '/' + entry : ''));
  }
  navigate(name, entry);
}));
function syncRoute() {
  pendingClick = null;
  ensureVisit();
  if (history.state.language !== document.documentElement.lang) {
    history.replaceState({ ...history.state, language: document.documentElement.lang }, '');
  }
  const route = readRoute();
  if (!transitioning && route.name === current && validEntry(route.name, route.entry) === currentEntry) return;
  navigate(route.name, route.entry);
}
addEventListener('popstate', syncRoute);
addEventListener('hashchange', syncRoute);
history.scrollRestoration = 'manual';
function focusCurrentPage(restore = true) {
  const page = document.getElementById('page-' + current);
  const source = restore && positions.get(visit)?.source;
  if (source && source.getClientRects().length && !source.closest('[hidden]')) {
    source.focus({ preventScroll:true });
    return;
  }
  if (restore && current === 'work' && !currentEntry && history.state?.listing) {
    const project = history.state.listing.project;
    const link = Array.from(workList.querySelectorAll('.project-link')).find(a => a.dataset.entry === project);
    if (link?.getClientRects().length) {
      link.focus({ preventScroll:true });
      return;
    }
  }
  page.tabIndex = -1;
  page.focus({ preventScroll: true });
}
document.querySelector('.back-to-top').addEventListener('click', () => {
  focusCurrentPage(false);
  scrollToTop();
});

const workList = document.querySelector('#work-list');
const controls = document.querySelector('.filters');
function applyWorkChoice(button, animate, remember = true) {
  if (!button || button.classList.contains('active')) return;
  const filtering = button.hasAttribute('data-filter');
  controls.querySelectorAll(filtering ? '[data-filter]' : '[data-view]').forEach(item => {
    item.classList.toggle('active', item === button);
    item.setAttribute('aria-pressed', String(item === button));
  });
  if (filtering) {
    for (const row of workList.children) row.hidden = button.dataset.filter !== 'all' && row.dataset.category !== button.dataset.filter;
  } else {
    const grid = button.dataset.view === 'grid';
    workList.classList.toggle('grid', grid);
    document.querySelector('.work-head').hidden = grid;
  }
  if (remember && !transitioning && current === 'work' && !currentEntry && visit === history.state?.visit) {
    history.replaceState({ ...history.state, choices: choices(), listing: null }, '');
  }
  if (animate) {
    window.siteMotion?.refresh();
    document.dispatchEvent(new Event('site-work-layout'));
  }
}
// Match the actual project titles across views. Only visible rows participate,
// and no screenshot of the rest of the page is taken for this interaction.
let workTransition, pendingView;
const workAnimations = new Set();
function clearWorkNames() {
  document.documentElement.classList.remove('work-shift');
  document.dispatchEvent(new Event('site-work-layout'));
  for (const row of workList.children) row.style.removeProperty('--work-key');
}
function stopWorkMotion() {
  if (workTransition) {
    // If interrupted before the browser took its snapshot, keep the click.
    if (pendingView) applyWorkChoice(pendingView, true);
    pendingView = null;
    workTransition.skipTransition();
    workTransition = null;
    clearWorkNames();
  }
  for (const animation of workAnimations) animation.cancel();
  workAnimations.clear();
}
function animateWork(node, frames, duration, delay = 0) {
  const animation = node.animate(frames, {
    duration, delay, fill:'backwards', easing:'cubic-bezier(.22,.75,.25,1)'
  });
  workAnimations.add(animation);
  animation.onfinish = animation.oncancel = () => workAnimations.delete(animation);
}
function visibleProjects() {
  const rows = new Map();
  for (const row of workList.children) {
    if (row.hidden) continue;
    const rect = row.getBoundingClientRect();
    if (rect.bottom >= -40 && rect.top < innerHeight + 80) rows.set(row, rect);
  }
  return rows;
}
function switchWork(button) {
  if (!button) return;
  const interrupted = Boolean(workTransition);
  if (interrupted) stopWorkMotion();
  if (button.classList.contains('active')) return;
  const showMotion = !reducedMotion.matches && !transitioning && !document.querySelector('#work-index').hidden && current === 'work';
  if (!showMotion) {
    applyWorkChoice(button, false);
    return;
  }
  const before = visibleProjects();
  stopWorkMotion();
  const change = () => {
    applyWorkChoice(button, true);
    // A row entering by a layout change must not also slide in on scroll.
    const after = visibleProjects();
    for (const row of after.keys()) row.classList.add('is-revealed');
    return after;
  };
  // Keep shared titles attached to their rows across filtering as well as view changes.
  if (document.startViewTransition && !interrupted) {
    const nameTitles = rows => {
      for (const row of rows.keys()) row.style.setProperty('--work-key', 'work-' + row.querySelector('.project-link').dataset.entry);
    };
    nameTitles(before);
    pendingView = button;
    document.documentElement.classList.add('work-shift');
    const transition = document.startViewTransition(() => {
      if (transition !== workTransition) return;
      pendingView = null;
      nameTitles(change());
    });
    workTransition = transition;
    // Skipping before the new snapshot is ready rejects ready, even on a successful update.
    transition.ready.catch(error => {
      if (error.name !== 'AbortError') console.warn('Work transition skipped', error);
    });
    const clear = () => {
      if (transition !== workTransition) return;
      if (pendingView) applyWorkChoice(pendingView, true);
      pendingView = null;
      workTransition = null;
      clearWorkNames();
    };
    transition.finished.then(clear, clear);
    return;
  }
  // Filters and browsers without view transitions use the previous row positions.
  const after = change();
  let index = 0;
  for (const [row, rect] of after) {
    const old = before.get(row);
    const dx = old ? old.left - rect.left : 0;
    const dy = old ? old.top - rect.top : 18;
    if (old && !dx && !dy && button.hasAttribute('data-filter')) continue;
    const distance = Math.hypot(dx, dy);
    const ratio = Math.min(1, 120 / Math.max(1, distance));
    animateWork(row, [
      {translate: (dx * ratio) + 'px ' + (dy * ratio) + 'px', opacity: old && distance < 140 ? .75 : 0},
      {translate:'0px 0px', opacity:1}
    ], old ? 370 : 300, Math.min(index++ * 22, 76));
  }
}
for (const event of ['site-route-start', 'site-language-change']) document.addEventListener(event, stopWorkMotion);
window.addEventListener('resize', stopWorkMotion);
reducedMotion.addEventListener('change', stopWorkMotion);
document.addEventListener('scroll', () => {
  if (workTransition) stopWorkMotion();
}, {passive:true});
controls.addEventListener('click', event => {
  switchWork(event.target.closest('[data-filter], [data-view]'));
});

ensureVisit();
const initialRoute = readRoute();
showPage(initialRoute.name, initialRoute.entry);
startIntro(initialRoute.name);
