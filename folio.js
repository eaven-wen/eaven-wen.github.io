// An image index for Work. The cases and the small artwork URLs belong to the site.
// No extra request for an original or for a different project before an index opens.
(() => {
  'use strict';
  const html = document.documentElement, root = document.querySelector('#case-studies');
  if (!root || !window.HTMLDialogElement || !('showModal' in HTMLDialogElement.prototype)) return;
  const projects = [...document.querySelectorAll('#work-list .project-link')].map(row => {
    const id = row.dataset.entry, casePage = document.getElementById('case-' + id);
    return { id, row, casePage, photo:casePage?.querySelector('.case-photo img'),
      title:casePage?.querySelector('.case-title'), meta:row.querySelector('.project-type'),
      source:row.dataset.preview, tone:row.dataset.previewColor };
  }).filter(item => item.photo && item.title && item.source);
  if (!projects.length) return;

  const t = (en,zh) => html.lang === 'zh' ? zh : en;
  const pad = i => String(i + 1).padStart(2,'0');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n,l,h) => Math.min(h,Math.max(l,n));
  const max = projects.length - 1;
  const cssEase = 'cubic-bezier(.18,.78,.17,1)';
  const brio = 'cubic-bezier(.22,.74,.17,1)';
  const icon = path => '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
  const arrow = icon('M3 12h17m-7-7 7 7-7 7');
  const caret = icon('M5 19 19 5M6 5h13v13');
  const closeX = icon('M5 5l14 14M19 5 5 19');
  
  const dialog = document.createElement('dialog');
  dialog.id = 'work-folio';
  dialog.setAttribute('aria-labelledby','wf-heading');
  dialog.setAttribute('data-lenis-prevent','');
  dialog.innerHTML =
    '<div class="wf-shell">'+
      '<div class="wf-top"><h2 id="wf-heading"></h2><div class="wf-count" aria-hidden="true"><span></span><i>/</i>'+pad(max)+'</div>'+
      '<button type="button" class="wf-close" autofocus>'+closeX+'</button></div>'+
      '<div class="wf-room">'+
        '<div class="wf-stage"></div>'+
        '<button type="button" class="wf-prev wf-step">'+arrow+'</button>'+
        '<button type="button" class="wf-next wf-step">'+arrow+'</button>'+
      '</div>'+
      '<div class="wf-details"><div class="wf-type"></div>'+
        '<a class="wf-go"><span></span>'+caret+'</a></div>'+
      '<div class="wf-film"><div class="wf-reel" role="group"></div></div>'+
      '<div class="wf-live" role="status" aria-atomic="true"></div>'+
    '</div>';
  document.body.append(dialog);
  const $ = selector => dialog.querySelector(selector);
  const shell=$('.wf-shell'), close=$('.wf-close'), stage=$('.wf-stage'), prev=$('.wf-prev'), next=$('.wf-next');
  const reel=$('.wf-reel'), go=$('.wf-go'), details=$('.wf-details'), meta=$('.wf-type'), number=$('.wf-count span'), live=$('.wf-live');
  const animate = (el,frames,ms=360,ease=cssEase,delay=0,fill='backwards') => {
    if (reduced.matches || !el.animate) return;
    return el.animate(frames,{duration:ms,easing:ease,delay,fill});
  };
  const stop = el => el.getAnimations().forEach(a=>a.cancel());
  const setLabel = (node,text) => node.setAttribute('aria-label',text);
  const idFromState = () => projects.findIndex(item => item.id === location.hash.split('/')[1]);
  const side = n => n < 0 ? -1 : 1;
  let active=0, origin=0, fromPhoto=false, trigger=null, created=false, switching=false;
  let busy=false, closing=false, captionTimer=0, transitionToken=0, pointer=null;
  let returnState=null, handoff=null, handoffPlace=null, turn=null;
  let reading=null, lastSheet=null;
  // Keep the source article's place, not the layout under an open overlay.
  // This applies both to dismissing the index and to Back from another case.
  document.addEventListener('site-save-position',e=>{
    if(dialog.open && reading){
      Object.assign(e.detail,reading);
      return;
    }
    // A second Forward can happen while the returned photograph is still
    // exactly where we put it. Keep its portrait spacing across that round
    // trip. Once the reader scrolls, the new reading line takes priority.
    const prior=positions.get(visit);
    if(!prior?.picture || !prior.source?.matches('.wf-enlarge'))return;
    const r=prior.source.getBoundingClientRect();
    if(!r.height || r.bottom<=0 || r.top>=innerHeight)return;
    const top=prior.width===innerWidth && prior.height===innerHeight && prior.lang===html.lang
      ? prior.top : returnedPictureTop(prior,r.height);
    if(Math.abs(top-r.top)<2){
      anchorPicture(e.detail,prior.source);
      e.detail.picture=prior.picture;
    }
  });
  function placeArticle(){
    if(!reading || !trigger?.isConnected || !trigger.getClientRects().length)return;
    if(innerWidth!==reading.width || innerHeight!==reading.height ||
       html.lang!==reading.lang || Math.abs(reading.y-scrollY)>1)restorePosition(reading);
  }

  // A single action on the existing back row. Its eight strokes echo the About scale.
  projects.forEach((item,i)=>{
    const back=item.casePage.querySelector('.case-back');
    const line=document.createElement('div');
    line.className='wf-entry-row';
    back.before(line);
    const show=document.createElement('button');
    show.type='button';show.className='wf-trigger';
    show.setAttribute('aria-haspopup','dialog');
    show.setAttribute('aria-controls',dialog.id);
    const meter=document.createElement('span');
    meter.className='wf-scale';meter.setAttribute('aria-hidden','true');
    for(let k=0;k<=max;k++){
      const stroke=document.createElement('i');
      if(i===k)stroke.className='here';
      meter.append(stroke);
    }
    const name=document.createElement('span');
    show.append(meter,name);
    activate(show,()=>enter(i,show));
    line.append(back,show);
    const zoom=document.createElement('button');
    zoom.type='button';zoom.className='wf-enlarge';
    zoom.setAttribute('aria-haspopup','dialog');
    zoom.setAttribute('aria-controls',dialog.id);
    item.photo.before(zoom);zoom.append(item.photo);
    activate(zoom,()=>enter(i,zoom));
    Object.assign(item,{show,zoom,name});
  });

  function labels(){
    $('#wf-heading').textContent=t('Work index','经历索引');
    setLabel(close,t('Close index','关闭索引'));
    setLabel(prev,t('Previous image','上一张'));
    setLabel(next,t('Next image','下一张'));
    setLabel(reel,t('Choose an experience','选择经历'));
    projects.forEach((item,i)=>{
      item.name.textContent=t('Index','索引');
      setLabel(item.show,t('Browse all experiences','浏览全部经历')+' · '+pad(i)+' / '+pad(max));
      const description=item.casePage.querySelector('.case-photo figcaption').textContent;
      setLabel(item.zoom,t('View image','查看大图')+' · '+description);
      if(!created)return;
      item.image.alt=description;
      setLabel(item.thumb,pad(i)+' · '+item.title.textContent);
      item.thumb.title=item.title.textContent;
      setLabel(item.frame,t('Enlarge','放大图片')+' · '+description);
      item.failure.textContent=t('Image unavailable','图片暂时无法加载');
      item.retry.textContent=t('Try again','重新加载');
    });
    if (dialog.open) describe(0);
  }
  labels();
  document.addEventListener('site-language-change',labels);

  function createFrames(){
    if(created)return;
    created=true;
    projects.forEach((item,i)=>{
      const plate=document.createElement('div');
      plate.className='wf-plate';plate.dataset.project=item.id;
      plate.style.setProperty('--tone',item.tone||'#f1f1f1');
      const thumb=document.createElement('button');
      thumb.type='button';thumb.className='wf-thumb';
      thumb.dataset.project=item.id;
      thumb.style.setProperty('--tone',item.tone||'#f1f1f1');
      const frame=document.createElement('button');
      frame.type='button';frame.className='wf-picture';
      const image=new Image(), small=new Image();
      image.draggable=small.draggable=false;
      image.decoding=small.decoding='async';
      image.alt=small.alt='';
      const error=document.createElement('div'),failure=document.createElement('span'),retry=document.createElement('button');
      error.className='wf-error';retry.type='button';
      error.hidden=true;error.append(failure,retry);
      retry.addEventListener('click',()=>{item.fallback=false;loadImage(item,true);});
      frame.append(image);
      plate.append(frame,error);stage.append(plate);plate.hidden=true;
      const face=document.createElement('span');
      face.append(small);thumb.append(face);reel.append(thumb);
      small.onerror=()=>{small.hidden=true;face.dataset.number=pad(i);};
      image.onload=()=>{
        if(!image.naturalWidth)return;
        item.ready=true;frame.classList.add('ready');error.hidden=true;
        if (small.hidden) {small.hidden=false;small.src=image.currentSrc;delete face.dataset.number;}
      };
      image.onerror=()=>{
        if(!item.fallback && item.photo.src!==image.src){
          item.fallback=true;image.src=item.photo.src;return;
        }
        frame.classList.remove('ready');frame.hidden=true;error.hidden=false;
      };
      activate(thumb,e=>{
        if (e.detail && scrubConsumed) return;
        choose(i);
      });
      frame.addEventListener('click',e=>{
        if(i!==active||busy||(e.detail&&dragConsumed))return;
        magnify(e);
      });
      Object.assign(item,{thumb,plate,frame,image,small,face,error,failure,retry});
    });
    labels();
  }

  function loadImage(item,force=false){
    if(!item.image.hasAttribute('src')||force){
      item.error.hidden=true;item.frame.hidden=false;
      // Transfer the already decoded cover in the same paint as the overlay.
      const cached=!force && item.photo.complete && item.photo.naturalWidth>0;
      item.image.decoding=cached?'sync':'async';
      item.frame.classList.toggle('ready',cached);
      item.image.src=cached?item.photo.currentSrc:item.source;
    }
  }
  function loadSet(){
    projects[active].image.fetchPriority='high';
    loadImage(projects[active]);
    projects.forEach((item,i)=>{
      if(!item.small.hasAttribute('src'))item.small.src=item.source;
      if(i!==active)item.image.fetchPriority='low';
      loadImage(item);
    });
  }
  // Derive dimensions from the original, even before decode on slow connections.
  function fit(){
    if(!dialog.open||!created)return;
    const width=stage.clientWidth, height=stage.clientHeight;
    projects.forEach(item=>{
      const ratio=Number(item.photo.getAttribute('width'))/Number(item.photo.getAttribute('height'));
      const cap=item.id==='munich' ? .80 : 1;
      const w=Math.min(width*cap,height*ratio);
      item.frame.style.width=w+'px';item.frame.style.height=(w/ratio)+'px';
    });
  }
  function describe(direction){
    const item=projects[active], same=active===origin;
    number.textContent=pad(active);
    meta.textContent=item.meta.textContent;
    const title=item.title.textContent;
    const ending=title.match(html.lang==='zh'?/.{1,2}$/u:/\S+$/u)?.[0]||'';
    const tail=document.createElement('span');
    tail.className='wf-ending';
    tail.append(ending,go.querySelector('svg'));
    go.replaceChildren(title.slice(0,title.length-ending.length),tail);
    go.title=same?t('Return to reading','继续阅读'):t('Open experience','查看经历');
    go.href='#work/'+item.id;
    go.classList.toggle('is-source',same);
    setLabel(go,(same?t('Return to','返回'):t('Open','打开'))+' '+item.title.textContent);
    prev.setAttribute('aria-disabled',String(active===0));next.setAttribute('aria-disabled',String(active===max));
    const filmFocus=reel.contains(document.activeElement);
    const imageFocus=stage.contains(document.activeElement);
    projects.forEach(({thumb,plate},i)=>{
      thumb.tabIndex=active===i?0:-1;
      thumb.setAttribute('aria-pressed',String(active===i));
      plate.inert=i!==active;
      plate.setAttribute('aria-hidden',String(i!==active));
    });
    if(filmFocus) item.thumb.focus({preventScroll:true});
    if(imageFocus) (item.frame.hidden?item.retry:item.frame).focus({preventScroll:true});
    stop(number);stop(details);
    if(direction){
      animate(number,[{transform:'translateY('+direction*55+'%)',opacity:0},{transform:'none',opacity:1}],280);
      animate(details,[{transform:'translateX('+direction*13+'px)',opacity:.25},{transform:'none',opacity:1}],300);
    }
    clearTimeout(captionTimer);
    captionTimer=setTimeout(()=>{live.textContent=pad(active)+' / '+pad(max)+' · '+item.title.textContent;},150);
  }


  // Open on the image itself, then let the contact prints catch up with it.
  function animateCover(opening,previous){
    const frame=projects[active].frame;
    // Reverse from the live pose, even if the finger has moved the print
    // or the opening is still running. The resting box must be measured last.
    const tint=opening?'rgba(255,255,255,0)':getComputedStyle(shell).backgroundColor;
    stop(frame);stop(shell);
    const source=trigger?.getBoundingClientRect(), dst=frame.getBoundingClientRect();
    const shared=fromPhoto&&active===origin&&source?.height&&source.bottom>0&&source.top<innerHeight&&dst.width>0;
    const pose=(box,offset,scale)=>{
      const x=box?box.x+box.width/2-dst.x-dst.width/2:0;
      const y=box?box.y+box.height/2-dst.y-dst.height/2:offset;
      const k=box?box.width/dst.width:scale;
      return 'translate3d('+x+'px,'+y+'px,0) scale('+k+')';
    };
    const small={transform:pose(shared?source:null,12,.965),opacity:shared?1:0};
    const big={transform:previous?.width&&dst.width?pose(previous):'none',opacity:1};
    const appear=(el,a,b,duration,delay=0)=>{
      // Shorter tracks must stay faded until the image lands. On an early
      // close start from the actual opacity, including the staggered delay.
      if(!opening && el!==frame){
        const style=getComputedStyle(el);
        b={opacity:style.opacity,...('transform' in b?{transform:style.transform}:{})};
      }
      stop(el);
      return animate(el,opening?[a,b]:[b,a],duration,opening?cssEase:brio,opening?delay:0,opening?'backwards':'both');
    };
    const foreground=appear(frame,small,big,opening?465:330);
    appear($('.wf-top'),{opacity:0},{opacity:1},opening?280:135,48);
    appear(details,{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'},opening?355:160,98);
    for(const el of [prev,next])appear(el,{opacity:0},{opacity:el.getAttribute('aria-disabled')==='true' ? .21 : 1},opening?300:130,90);
    const bg=animate(shell,[{backgroundColor:tint},{backgroundColor:opening?'#fff':'rgba(255,255,255,0)'}],
      opening?238:305,opening?cssEase:'cubic-bezier(.48,0,.24,1)',0,opening?'backwards':'both');
    for(const [i,{thumb}] of projects.entries()){
      appear(thumb,{transform:'translateY(28px)',opacity:0},{transform:'none',opacity:1},opening?385:145,94+Math.abs(i-active)*14);
    }
    return Promise.allSettled([bg?.finished,foreground?.finished]);
  }

  function enter(i,el,reopen=false){
    if(dialog.open||closing||document.querySelector('dialog[open]')||document.body.classList.contains('menu-is-open')||html.classList.contains('route-changing'))return;
    origin=i;active=i;trigger=el;fromPhoto=el===projects[i].zoom;
    createFrames();
    switching=closing=busy=false;
    pointer=null;dragConsumed=scrubConsumed=false;
    returnState=history.state;
    reading=rememberPosition();
    if(fromPhoto)anchorPicture(reading,trigger);
    else reading.source=trigger;
    if(!reopen){
      history.pushState({...history.state,folio:{id:projects[i].id,photo:fromPhoto}},'');
    }else if(lastSheet && lastSheet.visit===returnState?.visit && lastSheet.origin===origin){
      // Forward resumes the selected print. A fresh press starts at the article.
      active=lastSheet.active;
    }
    window.siteScroll?.stop();
    document.dispatchEvent(new Event('site-preview-open'));
    html.classList.add('wf-open');
    if(fromPhoto && active===origin)trigger.classList.add('wf-shared');
    projects.forEach(({plate},i)=>plate.hidden=i!==active);
    loadSet();
    dialog.showModal();
    close.focus({preventScroll:true});
    fit();describe(0);fan(active);
    animateCover(true);
  }
  function finish(returnFocus){
    if(!dialog.open)return;
    ++transitionToken;busy=closing=false;turn=null;
    clearTimeout(captionTimer);clearTimeout(wheelTimer);
    shell.getAnimations({subtree:true}).forEach(a=>a.cancel());
    resetZoom(false);clearPointers();
    dialog.close();
    trigger?.classList.remove('wf-shared');
    html.classList.remove('wf-open');
    live.textContent='';wheelDone=false;wheelSum=0;
    if(!html.classList.contains('route-changing')&&!document.body.classList.contains('menu-is-open'))window.siteScroll?.start();
    if(returnFocus&&trigger?.isConnected&&trigger.offsetHeight){
      placeArticle();
      trigger.focus({preventScroll:true});
    }
    reading=null;
  }
  function exit(useHistory=true,swift=false){
    if(!dialog.open||closing||switching)return;
    closing=true;
    lastSheet={visit:returnState?.visit,origin,active};
    placeArticle();
    const previous=projects[active].frame.getBoundingClientRect();
    if(active!==origin)trigger?.classList.remove('wf-shared');
    resetZoom(false);clearPointers();settle();
    const token=++transitionToken;
    if(useHistory && history.state?.folio) history.back();
    if(swift||reduced.matches)return finish(true);
    animateCover(false,previous).then(()=>{if(token===transitionToken)finish(true);});
  }
  // Touch engines can swallow the synthetic click immediately following a
  // fast pan, even after Back has closed the dialog. Let native clicks win.
  // Only recover a stationary, single touch on the same visible control.
  let lastDrag=-Infinity;
  function activate(node,handler){
    let tap=null, recovered=-Infinity;
    node.addEventListener('pointerdown',e=>{
      recovered=-Infinity;
      tap=e.isPrimary && e.pointerType==='touch' && e.timeStamp-lastDrag<1100
        ? {key:e.pointerId,x:e.clientX,y:e.clientY,at:e.timeStamp} : null;
    });
    node.addEventListener('pointermove',e=>{
      if(tap && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>9)tap=null;
    });
    node.addEventListener('pointercancel',()=>{tap=null;});
    node.addEventListener('pointerup',e=>{
      const touch=tap;
      if(!touch||touch.key!==e.pointerId||e.timeStamp-touch.at>410||Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>9)return;
      setTimeout(()=>{
        if(tap!==touch||!node.isConnected||!node.contains(document.elementFromPoint(touch.x,touch.y)))return;
        tap=null;recovered=e.timeStamp;
        handler(e);
      },52);
    });
    node.addEventListener('click',e=>{
      tap=null;
      if(e.detail && e.timeStamp-recovered<480)return;
      handler(e);
    });
  }
  activate(close,()=>zoom>1?resetZoom():exit());
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(zoom>1)resetZoom();else exit();});
  dialog.addEventListener('click',e=>{
    if (e.target===shell||e.target===dialog)exit();
  });
  addEventListener('popstate',()=>{
    const i=idFromState();
    const sheet=history.state?.folio;
    if(dialog.open && !sheet && i===origin && !switching)return exit(false);
    if(i<0 || sheet?.id!==projects[i].id || html.classList.contains('route-changing'))return;
    if(dialog.open && closing)finish(false);
    if(!dialog.open)enter(i,sheet.photo?projects[i].zoom:projects[i].show,true);
  });
  // The viewer owns one visit. Replace that visit with the destination so Back
  // goes to the exact project and reading position, maintaining the original filter.
  go.addEventListener('click',e=>{
    if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button!==0)return;
    e.preventDefault();
    if(switching||closing)return;
    if(active===origin)return exit();
    const entry=projects[active].id;
    switching=true;
    const state={name:'work',entry,visit:newVisit(),language:html.lang,origin:returnState?.origin};
    history.replaceState(state,'','#work/'+entry);
    navigate('work',entry);
  });
  // Move the same black curtain through the native top layer so the underlying
  // case cannot flash before the transition. Keep the existing title untouched.
  document.addEventListener('site-route-start',()=>{
    if(!dialog.open)return;
    ++transitionToken;switching=true;
    handoff=document.querySelector('.transition');
    if(!handoff)return;
    handoffPlace=document.createComment('folio');
    handoff.replaceWith(handoffPlace);dialog.append(handoff);
  });
  document.addEventListener('site-route-covered',()=>{
    if(handoffPlace){handoffPlace.replaceWith(handoff);handoff=handoffPlace=null;}
    if(dialog.open)finish(false);
    switching=false;
  });
  // A reload cannot reliably restore a dialog. Keep its normal project URL.
  if(history.state?.folio){
    const {folio,...state}=history.state;
    history.replaceState(state,'');
  }
  
  new ResizeObserver(()=>{if(!dialog.open||closing||switching)return;resetZoom(false);clearPointers();settle();fit();}).observe(stage);
  reduced.addEventListener('change',()=>{
    if(!dialog.open)return;
    if(reduced.matches){shell.getAnimations({subtree:true}).forEach(a=>a.finish());settle();}
  });

  // The film is a selection scale. Hover changes the geometry only; a drag
  // selects continuously, and a single press always lands on its own slot.
  function fan(at,tracking=false){
    for(let i=0;i<projects.length;i++){
      const d=i-at, amt=Math.exp(-d*d*.72), selected=i===active;
      const {face}=projects[i];
      const angle=clamp(d,-3,3)*1.75;
      const weight=tracking?amt:(selected?1:0);
      const y=-5*weight-10*amt;
      const scale=1+.08*weight+amt*.055;
      face.style.transform='translate3d(0,'+y+'px,0) rotate('+angle+'deg) scale('+scale+')';
    }
  }

  // All panels occupy the same stage. A photographic wipe follows the swipe
  // and can be interrupted at any point. Never stretch the image to the mask.
  function settle(){
    ++transitionToken;busy=false;turn=null;
    // Read the animation list once, before changing visibility or stacking.
    const motions=projects.flatMap(({plate})=>plate.getAnimations());
    motions.forEach(a=>a.cancel());
    stage.classList.remove('scanning');
    for(let i=0;i<projects.length;i++){
      const {plate}=projects[i];
      plate.hidden=i!==active;
      plate.style.zIndex=i===active?'1':'';
      plate.style.removeProperty('transform');plate.style.removeProperty('opacity');
      plate.style.removeProperty('clip-path');
    }
    fan(active);
  }
  function visuals(dx){
    const w=stage.clientWidth;
    const proportion=Math.min(1,Math.abs(dx)/Math.max(1,w));
    const dir=dx<0?1:-1;
    const other=projects[active+dir];
    const front=projects[active].plate;
    if(!other){
      if(projects[active-dir])projects[active-dir].plate.hidden=true;
      front.style.opacity='1';
      front.style.transform='translateX('+dx*.14+'px)';return;
    }
    front.style.transform='translateX('+dx*.19+'px)';
    front.style.opacity=String(1-proportion*.25);
    const incoming=other.plate;
    incoming.hidden=false;
    front.style.zIndex='1';incoming.style.zIndex='2';
    incoming.style.clipPath='inset(0 '+(dir<0?(1-proportion)*100:0)+'% 0 '+(dir>0?(1-proportion)*100:0)+'%)';
    incoming.style.transform='translateX('+dir*(1-proportion)*6+'%)';
    if(projects[active-dir])projects[active-dir].plate.hidden=true;
  }
  // A new selection can arrive before the last wipe has covered its source.
  // Keep those layers moving underneath. Each photo has one plate at most.
  function finishWipe(tracks){
    const token=++transitionToken;
    Promise.allSettled(tracks.map(a=>a.finished)).then(()=>{
      if(token===transitionToken)settle();
    });
  }
  function choose(i,dragX=0){
    const held=dragX!==0;
    if(!dialog.open||closing||switching||zoom>1||scrub||(!held&&fingers.size)||i<0||i>max)return;
    if(i===active){if(held)settle();return;}
    const at=document.timeline.currentTime??performance.now();
    const initial=active,dir=side(i-active),src=projects[initial].plate,dst=projects[i].plate;
    if(reduced.matches){
      active=i;settle();describe(0);return;
    }
    if(turn&&!held&&!dst.hidden){
      // Retrace the masks above the requested photo, even on a second reversal.
      // Setting the playhead explicitly avoids play() wrapping at either end.
      const pivot=turn.layers.findIndex(layer=>layer.i===i); // -1 is the base.
      active=i;describe(0);fan(i);
      turn.layers.forEach(({tracks,duration},n)=>{
        const rate=n>pivot?-1.22:1;
        for(const a of tracks){
          if(a.playbackRate===rate)continue;
          const t=clamp(a.currentTime||0,0,duration);
          a.playbackRate=rate;
          a.startTime=at-t/rate;
        }
      });
      finishWipe(turn.layers.flatMap(layer=>layer.tracks));
      return;
    }
    if(!held&&!turn)settle();
    active=i;
    dst.hidden=false;
    dst.style.zIndex=String(2+(turn?.layers.length||0));
    if(!turn)src.style.zIndex='1';
    describe(dir);fan(i);
    busy=true;
    // For a release, start at the actual drag pose. The segment before it is
    // only played if the reader turns back before the glide has finished.
    const lead=held?Math.min(260,260*Math.abs(dragX)/Math.max(1,stage.clientWidth)):0;
    const duration=held?lead+350:(Math.abs(i-initial)>1?395:475);
    const wipe=(plate,start,release,end)=>{
      const frames=held?[
        {...start,easing:'cubic-bezier(.83,0,.78,.26)'},
        {...release,offset:lead/duration,easing:brio},end
      ]:[{...start,easing:brio},end];
      return animate(plate,frames,duration,'linear',0,'both');
    };
    const tracks=[];
    if(!turn)tracks.push(wipe(src,
      {transform:'none',opacity:1},
      {transform:src.style.transform||'none',opacity:src.style.opacity||1},
      {transform:'translateX('+(-dir*12)+'%)',opacity:.52}
    ));
    tracks.push(wipe(dst,
      {clipPath:dir>0?'inset(0 0 0 100%)':'inset(0 100% 0 0)',transform:'translateX('+(dir*(held?6:9))+'%)'},
      {clipPath:dst.style.clipPath,transform:dst.style.transform},
      {clipPath:'inset(0 0 0 0)',transform:'none'}
    ));
    if(!tracks.every(Boolean)){settle();return;}
    for(const a of tracks)a.startTime=at-lead;
    dst.style.clipPath='none';dst.style.transform='none';
    turn??={layers:[]};
    turn.layers.push({i,tracks,duration});
    // Once the new top layer is opaque there is no need to wait for older ones.
    finishWipe(tracks);
  }
  activate(prev,()=>choose(active-1));
  activate(next,()=>choose(active+1));


  let scrub=null,scrubConsumed=false,dragConsumed=false,zoom=1,panX=0,panY=0,pinch=null;
  let wheelTimer=0,wheelSum=0,wheelDone=false;
  const fingers=new Map();
  function clearPointers(){
    fingers.clear();pointer=scrub=pinch=null;
    reel.classList.remove('tracking');
    stage.classList.remove('holding','scanning');
  }
  
  function frameCentre(){
    const r=projects[active].frame.getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height};
  }
  function setZoom(z,x,y,smooth=false){
    const item=projects[active], prevZoom=zoom;
    if(busy)settle();
    zoom=clamp(z,1,4);
    const big=zoom>1.001;
    dialog.classList.toggle('is-magnified',big);
    if(!big)zoom=1;
    const centre=frameCentre();
    const dx=Math.max(0,(centre.width*zoom-innerWidth)/2+18);
    const dy=Math.max(0,(centre.height*zoom-innerHeight)/2+24);
    panX=big?clamp(x,-dx,dx):0;
    panY=big?clamp(y,-dy,dy):0;
    const transform=big?'translate3d('+(panX+innerWidth/2-centre.x)+'px,'+(panY+innerHeight/2-centre.y)+'px,0) scale('+zoom+')':'none';
    const original=item.image.style.transform||'none';
    stop(item.image);
    if(smooth)animate(item.image,[{transform:original},{transform}],340);
    item.image.style.transform=transform;
    if(big && prevZoom===1){
      const upgrade=new Image();
      upgrade.src=item.photo.src;
      upgrade.decode().then(()=>{
        if(dialog.open && zoom>1 && item===projects[active])item.image.src=upgrade.src;
      }).catch(()=>{});
    }
    if(big!==(prevZoom>1)){
      if(big && document.activeElement!==close)item.frame.focus({preventScroll:true});
      for(const el of [prev,next,go,...projects.map(p=>p.thumb)])el.inert=big;
    }
    if(big!==(prevZoom>1)) close.innerHTML=big?icon('M5 12h14'):closeX;
    setLabel(close, big?t('Fit image','恢复图片大小'):t('Close index','关闭索引'));
    setLabel(item.frame, big?t('Fit image','恢复图片大小'):t('Enlarge','放大图片')+' · '+item.image.alt);
  }
  function resetZoom(smooth=true){if(zoom!==1)setZoom(1,0,0,smooth);}
  function magnify(e){
    if(zoom>1)return resetZoom();
    const r=frameCentre(), z=innerWidth<=700?2.8:2;
    const cx=e?.detail?e.clientX:r.x,cy=e?.detail?e.clientY:r.y;
    setZoom(z,(r.x-cx)*(z-1),(r.y-cy)*(z-1),true);
  }
  function changeScale(z,x,y){
    const r=frameCentre(),scale=clamp(z,1,4)/zoom;
    setZoom(z,(x-r.x)*(1-scale)+panX*scale,(y-r.y)*(1-scale)+panY*scale);
  }
  // During a drag the seam belongs to the finger. Reversing the gesture
  // retraces the same pair of photographs, without queuing more animations.
  const selectAt=(x,box)=>clamp((x-box.left)/Math.max(1,box.width)*projects.length-.5,0,max);
  function scan(at){
    const selected=Math.round(at);
    const a=reduced.matches?selected:Math.floor(at);
    const b=reduced.matches?a:Math.ceil(at);
    const f=at-a,u=a===b?0:f*f*(3-2*f);
    const left=projects[a].plate;
    projects.forEach(({plate},i)=>{plate.hidden=i!==a&&i!==b;});
    left.style.zIndex='1';
    left.style.transform='translate3d('+(-8*u)+'%,0,0)';
    left.style.opacity=String(1-.10*u);
    left.style.removeProperty('clip-path');
    if(b!==a){
      const right=projects[b].plate;
      right.style.zIndex='2';
      right.style.transform='translate3d('+(8*(1-u))+'%,0,0)';
      right.style.clipPath='inset(0 0 0 '+(92*(1-u))+'%)';
      right.style.opacity='1';
    }
    if(selected!==active){active=selected;describe(0);}
    fan(reduced.matches?active:at,true);
  }
  function land(at,goal){
    const distance=goal-at;
    if(reduced.matches||Math.abs(distance)<.003){
      if(active!==goal)scan(goal);
      settle();return;
    }
    const token=++transitionToken;
    const start=performance.now(),duration=112+Math.abs(distance)*170;
    busy=true;
    const tick=now=>{
      if(token!==transitionToken||!dialog.open||closing||switching)return;
      const t=clamp((now-start)/duration,0,1);
      scan(goal-distance*(1-t)**3);
      if(t<1)requestAnimationFrame(tick);
      else settle();
    };
    requestAnimationFrame(tick);
  }
  reel.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||closing||switching||zoom>1||fingers.size)return;
    scrubConsumed=false;
    scrub={id:e.pointerId,x:e.clientX,from:active,at:active,box:reel.getBoundingClientRect()};
  });
  reel.addEventListener('pointermove',e=>{
    if(!scrub && e.pointerType==='mouse' && !busy && !closing)fan(selectAt(e.clientX,reel.getBoundingClientRect()));
  });
  window.addEventListener('pointermove',e=>{
    if(!scrub||scrub.id!==e.pointerId||closing||switching)return;
    if(e.pointerType==='mouse'&&!(e.buttons&1)){endScan(e);return;}
    if(!scrubConsumed){
      if(Math.abs(e.clientX-scrub.x)<=4)return;
      scrubConsumed=true;
      reel.setPointerCapture(e.pointerId);
      settle();
      stage.classList.add('scanning');reel.classList.add('tracking');
    }
    scrub.at=selectAt(e.clientX,scrub.box);
    scan(scrub.at);
  });
  reel.addEventListener('pointerleave',()=>{if(!scrub&&!busy)fan(active);});
  function endScan(e){
    if(!scrub||scrub.id!==e.pointerId)return;
    if(e.type==='lostpointercapture' && (e.target!==reel || (e.pointerType==='mouse' && e.buttons&1)))return;
    const s=scrub;
    scrub=null;reel.classList.remove('tracking');
    if(!scrubConsumed){fan(active);return;}
    if(e.pointerType==='touch')lastDrag=e.timeStamp;
    if(e.type==='pointercancel'){
      scan(s.from);settle();return;
    }
    land(s.at,Math.round(s.at));
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,endScan,true);
  const points=()=>{
    const [a,b]=[...fingers.values()];
    return {d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)*.5,y:(a.y+b.y)*.5};
  };
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0||closing||switching||scrub||e.target.closest('.wf-error'))return;
    if(fingers.size>=2)return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size===2){
      dragConsumed=true;
      for(const id of fingers.keys())stage.setPointerCapture(id);
      if(pointer?.axis==='x')settle();
      pointer=null;
      const c=points();pinch={...c,z:zoom,px:panX,py:panY};
      return;
    }
    dragConsumed=false;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ts:e.timeStamp,v:0,px:panX,py:panY,dx:0,dy:0};
    if(busy)settle();
  });
  // Some desktop engines briefly drop pointer capture when the next
  // photograph is revealed beneath a pressed mouse. Maintain the stroke
  // until the actual release, even across the edge of the paper.
  window.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId))return;
    if(e.pointerType==='mouse' && !(e.buttons&1))return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&fingers.size===2){
      const pt=points(),r=frameCentre(),z=clamp(pinch.z*pt.d/pinch.d,1,4);
      const m=z/pinch.z;
      setZoom(z,pt.x-r.x-(pinch.x-r.x-pinch.px)*m,pt.y-r.y-(pinch.y-r.y-pinch.py)*m);
      return;
    }
    if(pointer?.id!==e.pointerId)return;
    const p=pointer;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(!p.axis && Math.hypot(dx,dy)<6)return;
    if(!p.axis){
      stage.setPointerCapture(e.pointerId);
      p.axis=zoom>1?'pan':Math.abs(dx)>Math.abs(dy)*.85?'x':'y';
      dragConsumed=true;
      stage.classList.add('holding');
      if(p.axis==='x')settle();
    }
    p.dx=dx;p.dy=dy;
    const dt=Math.max(1,e.timeStamp-p.ts);
    p.v+=((e.clientX-p.lx)/dt-p.v)*(1-Math.exp(-dt/38));
    p.ts=e.timeStamp;p.lx=e.clientX;
    if(p.axis==='pan'){setZoom(zoom,p.px+dx,p.py+dy);return;}
    if(reduced.matches)return;
    if(p.axis==='x')visuals(dx);
    if(p.axis==='y')projects[active].plate.style.transform='translateY('+Math.max(0,dy*.52)+'px)';
  });
  function release(e){
    // Touch starts with implicit capture on the image button. Moving it to
    // the stage loses that initial capture, not the finger itself.
    if(e.type==='lostpointercapture' && (e.target!==stage || (e.pointerType==='mouse' && e.buttons&1)))return;
    if(!fingers.delete(e.pointerId))return;
    if(e.pointerType==='touch' && (pinch||pointer?.axis))lastDrag=e.timeStamp;
    if(pinch){
      pinch=null;pointer=null;
      if(zoom<1.1)resetZoom();
      else if(fingers.size===1){
        const [[id,q]]=fingers;
        pointer={id,x:q.x,y:q.y,lx:q.x,ts:e.timeStamp,v:0,px:panX,py:panY,axis:'pan',dx:0,dy:0};
      }
      stage.classList.remove('holding');
      return;
    }
    if(pointer?.id!==e.pointerId)return;
    const p=pointer;pointer=null;
    stage.classList.remove('holding');
    if(!p.axis||p.axis==='pan')return;
    if(e.type==='pointerup'){
      if(p.axis==='y'&&p.dy>Math.min(115,innerHeight*.12)){exit();return;}
      const v=e.timeStamp-p.ts<90?p.v:0;
      const directed=v*Math.sign(p.dx);
      const travelled=Math.abs(p.dx);
      const retracting=directed<-.28 && travelled+directed*85<Math.min(stage.clientWidth*.20,140);
      if(p.axis==='x' && !retracting && (travelled>Math.min(stage.clientWidth*.15,105) || travelled>18 && directed>.39)){
        const goal=active-side(p.dx);
        if(projects[goal]){choose(goal,p.dx);return;}
      }
    }
    const old=projects[active].plate.style.transform;
    const other=projects[active-side(p.dx)]?.plate;
    const mask=other?.style.clipPath;
    settle();
    if (old)animate(projects[active].plate,[{transform:old},{transform:'none'}],260);
    if (other&&mask&&!reduced.matches){
      other.hidden=false;other.style.zIndex='2';
      const token=transitionToken;
      const a=animate(other,[{clipPath:mask},{clipPath:p.dx<0?'inset(0 0 0 100%)':'inset(0 100% 0 0)'}],230);
      a?.finished.then(()=>{if(token===transitionToken)other.hidden=true;},()=>{});
    }
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,release,true);
  window.addEventListener('blur',()=>{if(dialog.open&&!closing){clearPointers();settle();}});
  dialog.addEventListener('wheel',e=>{
    if(!dialog.open||switching||closing||scrub||fingers.size)return;
    if(e.ctrlKey&&stage.contains(e.target)){
      e.preventDefault();changeScale(zoom*Math.exp(-e.deltaY*.009),e.clientX,e.clientY);return;
    }
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(zoom>1){e.preventDefault();setZoom(zoom,panX-e.deltaX,panY-e.deltaY);return;}
    const x=Math.abs(e.deltaX)>Math.abs(e.deltaY);
    if(!x&&!e.shiftKey&&!reel.contains(e.target))return;
    e.preventDefault();
    const delta=(x?e.deltaX:e.deltaY)*(e.deltaMode===1?18:e.deltaMode===2?innerHeight:1);
    // Filter the decaying tail of one swipe, but accept a deliberate reversal
    // even inside that tail. Small trackpad noise cannot advance an image.
    if(wheelSum*delta<0 && Math.abs(delta)>=4){wheelDone=false;wheelSum=0;}
    wheelSum+=delta;
    if(Math.abs(wheelSum)>36&&!wheelDone){choose(active+side(wheelSum));wheelDone=true;}
    clearTimeout(wheelTimer);
    wheelTimer=setTimeout(()=>{wheelSum=0;wheelDone=false;},145);
  },{passive:false});
  dialog.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||switching||closing)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(zoom>1)resetZoom();else exit();return;}
    if(scrub||fingers.size)return;
    if(zoom>1 && /^Arrow/.test(e.key)){
      e.preventDefault();
      setZoom(zoom,panX+(e.key==='ArrowLeft'?65:e.key==='ArrowRight'?-65:0),panY+(e.key==='ArrowUp'?65:e.key==='ArrowDown'?-65:0));
      return;
    }
    const i={ArrowLeft:active-1,ArrowRight:active+1,Home:0,End:max}[e.key];
    if(i!==undefined){e.preventDefault();choose(i);return;}
    if(e.key==='+'||e.key==='='||e.key==='-'||e.key==='0'){
      e.preventDefault();setZoom(e.key==='0'?1:zoom+(e.key==='-'?-.5:.5),panX,panY,true);
    }
  });
})();
