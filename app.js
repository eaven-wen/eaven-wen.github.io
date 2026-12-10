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
let menuOpen = false;
let backdropTimer;

function updateMenuButton() {
  const threshold = menuButton.classList.contains('visible') ? 120 : 150;
  menuButton.classList.toggle('visible', menuOpen || scrollY > threshold || innerWidth <= 700);
}

function setMenu(open, restoreFocus = false) {
  if (menuOpen === open) return;
  menuOpen = open;
  clearTimeout(backdropTimer);
  if (!open && menu.contains(document.activeElement)) {
    (restoreFocus ? menuButton : document.querySelector('.site-nav a')).focus({ preventScroll: true });
  }
  menu.inert = !open;
  menu.setAttribute('aria-hidden', String(!open));
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', document.documentElement.lang === 'zh' ? (open ? '关闭菜单' : '打开菜单') : (open ? 'Close menu' : 'Open menu'));
  document.body.classList.toggle('menu-is-open', open);
  menu.classList.toggle('open', open);
  if (open) {
    menuBackdrop.hidden = false;
    requestAnimationFrame(() => { if (menuOpen) menuBackdrop.classList.add('open'); });
    window.siteScroll?.stop();
  } else {
    menuBackdrop.classList.remove('open');
    backdropTimer = setTimeout(() => { if (!menuOpen) menuBackdrop.hidden = true; }, 600);
    window.siteScroll?.start();
  }
  updateMenuButton();
}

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
  scrollToTop(true);
  updateMenuButton();
  window.siteMotion?.refresh();
}


async function navigate(name, entry = null) {
  if (!pages.includes(name)) name = 'home';
  entry = validEntry(name, entry);
  if (transitioning) {
    queuedRoute = transitionTarget?.name === name && transitionTarget.entry === entry
      ? null : { name, entry };
    return;
  }
  setMenu(false);
  if (name === current && entry === currentEntry) { scrollToTop(); return; }
  transitioning = true;
  document.dispatchEvent(new Event('site-route-start'));
  transitionTarget = { name, entry };
  document.body.classList.remove('intro-opening');
  document.documentElement.classList.add('route-changing');
  window.siteScroll?.stop();
  const label = document.querySelector('#transition-label');
  const updateLabel = () => {
    const destination=transitionTarget.name;
    const value=pageLabels[destination][document.documentElement.lang==='zh'?1:0];
    const aboutPair=(current==='home'&&destination==='about')||(current==='about'&&destination==='home');
    const casePair=(current==='home'&&destination==='work'&&transitionTarget.entry)||(current==='work'&&currentEntry&&destination==='home');
    const typeset=Boolean(aboutPair||casePair);
    label.classList.toggle('route-type',typeset);
    label.classList.toggle('case-route-type',Boolean(casePair));
    label.style.setProperty('--route-direction',destination==='home'?-1:1);
    if(!typeset || reducedMotion.matches){label.textContent=value;return;}
    label.replaceChildren(...Array.from(value,(letter,index)=>{
      const clip=document.createElement('i'), ink=document.createElement('b');
      ink.style.setProperty('--delay',index*18+'ms');
      ink.textContent=letter;clip.append(ink);return clip;
    }));
  };
  updateLabel();
  const animatePhase = async phase => {
    curtain.className = 'transition ' + phase;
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
    if (betweenStudies && !reducedMotion.matches) {
      const heading = document.querySelector('.case-study:not([hidden]) .case-title');
      heading.animate([{ transform: 'translateY(14px)' }, { transform: 'translateY(0)' }],
        { delay: 120, duration: 620, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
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
      const transition = document.startViewTransition(changePage);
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
    if (!menuOpen) window.siteScroll?.start();
  }
  transitioning = false;
  transitionTarget = null;
  if (queuedRoute !== null) {
    const next = queuedRoute;
    queuedRoute = null;
    navigate(next.name, next.entry);
  }
}

document.querySelectorAll('[data-route]').forEach(link => link.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  const name = link.dataset.route;
  const entry = validEntry(name, link.dataset.entry);
  if (name !== current || entry !== currentEntry || transitioning) {
    history.pushState({ name, entry }, '', '#' + name + (entry ? '/' + entry : ''));
  }
  navigate(name, entry);
}));
function syncRoute() {
  const route = readRoute();
  if (!transitioning && route.name === current && validEntry(route.name, route.entry) === currentEntry) return;
  navigate(route.name, route.entry);
}
addEventListener('popstate', syncRoute);
addEventListener('hashchange', syncRoute);
history.scrollRestoration = 'manual';
const initialRoute = readRoute();
showPage(initialRoute.name, initialRoute.entry);
startIntro(initialRoute.name);
function focusCurrentPage() {
  const page = document.getElementById('page-' + current);
  page.tabIndex = -1;
  page.focus({ preventScroll: true });
}
document.querySelector('.back-to-top').addEventListener('click', () => {
  focusCurrentPage();
  scrollToTop();
});

const workList = document.querySelector('#work-list');
const controls = document.querySelector('.filters');
let listAnimation;
controls.addEventListener('click', event => {
  const button = event.target.closest('[data-filter], [data-view]');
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
  listAnimation?.cancel();
  if (!reducedMotion.matches) {
    listAnimation = workList.animate([{ opacity: .45, translate: '0 5px' }, { opacity: 1, translate: '0 0' }],
      { duration: 260, easing: 'cubic-bezier(.2,.65,.3,1)' });
  }
  window.siteMotion?.refresh();
});
