// One signed signal for both orientations. At 60 Hz the compact filter
// matches the desktop response. Keep the time constant on high refresh panels.
window.galleryTouchFlow = function () {
  let tilt=0;
  return {
    lag(previous,remaining,dt){
      const next=previous+(remaining-previous)*(1-Math.pow(.92,dt/(1000/60)));
      return Math.abs(remaining)<.01 && Math.abs(next)<.08 ? 0 : next;
    },
    // More responsive while the thumb holds a photo. Continue from its
    // current position on release, including reversals and edge pullback.
    blend(dt, dragging, base){
      return dragging ? -Math.expm1(-dt/46) : base;
    },
    photo(dt, travel, enabled){
      if(!enabled)return tilt=0;
      const goal=.078*Math.tanh(travel*340/Math.max(dt,1));
      tilt+=(goal-tilt)*(-Math.expm1(-dt/95));
      if(Math.abs(tilt)<.0001 && Math.abs(goal)<.0001)tilt=0;
      return tilt;
    }
  };
};
;
(() => {
  const root = document.querySelector('#fieldnotes');
  if (!root) return;

  // Each entry occupies one frame. Append new photographs after the Photography divider.
  // crop = [left, top, width, height] in the source image, focus = framing inside that crop.
  const lake = 'assets/lake-boat-original.jpg';
  const emptyMounts = ['#cbc9c4','#b6bab9','#c4c1ba','#b3b5b4','#d2d0c9','#bcb9b3','#c8cbc8','#adafae','#d5d2cc','#c1c3c0','#bab8b4'];
  const frames = [
    { name: ['Eaven', '文与同'], src: 'assets/portrait.jpg', focus: [.54,.40], ground: '#f4e7bb', text: '#4c3020', title: {"x":0.48,"y":0.94,"size":17,"tracking":0.022,"protect":[0.31,0.16,0.36,0.48]} },
    { name: ['Cycling','骑行'], glyph: 'C', plate: '#b7472f', ink: '#ffd6a0', ground: '#f3c1a6', text: '#702c22', title: {"x":0.47,"y":0.06,"size":16,"tracking":0.028,"protect":[0.28,0.22,0.44,0.59]} },
    { name: ['My cat','猫'], src: 'assets/about-portrait-original.png', crop:[.30,.46,.42,.54], focus:[.53,.68], ground:'#e7dfd5', text:'#45372f', title: {"x":0.42,"y":0.065,"size":17,"tracking":0.035,"protect":[0.2,0.32,0.63,0.62]} },
    { name: ['Hiking','徒步'], glyph:'H', plate:'#879579', ink:'#26392f', ground:'#d5dfc7', text:'#274437', title: {"x":0.54,"y":0.915,"size":16,"tracking":0.035,"protect":[0.32,0.27,0.36,0.5]} },
    { name: ['Photography','摄影'], src:lake, focus:[.38,.51], ground:'#ccdfda', text:'#1c4c4d', title: {"x":0.54,"y":0.06,"size":15.5,"tracking":0.022,"protect":[0.24,0.275,0.3,0.66]} },
    ...emptyMounts.map((plate,i)=>({slot:i+1,plate,ground:plate,text:"#303331"}))
  ];
    const stage = root.querySelector('.fn-stage'), track = root.querySelector('.fn-track');
  const marks = root.querySelector('.fn-marks'), titles = root.querySelector('.fn-titles');
  const footer = root.querySelector('.fn-foot'), counter = root.querySelector('.fn-current-track');
  const slot=root.parentElement, viewer=document.querySelector('.fn-viewer');
  const closeButton=root.querySelector('.fn-close');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  const max = frames.length-1, limit = v => clamp(v,0,max);
  const pad = n => String(n).padStart(2,'0');
  const buttons=[], ticks=[], images=[], titleLayers=[], painters=[];
  let pos=0, target=0, positionVelocity=0, zoom=0, open=false, selection=-1, renderedOpen, lang='', gesture=null;
  let width=0, height=0, raf=0, last=0, wheelTimer, visible=false;
  let pinch=null, wheelPinch=0, wheelPinchTime=-Infinity, wheelPinchHandled=false, touchCoasting=false;
  const local = (en,zh) => document.documentElement.lang==='zh' ? zh : en;
  const frameName = i => frames[i].name ? local(...frames[i].name) : '';
  const labelFor = i => frameName(i) || local('Photography slot ', '摄影预留画幅 ')+pad(frames[i].slot);
  const light = frames.map(()=>0);
  const rgb = hex => [1,3,5].map(n => parseInt(hex.slice(n,n+2),16));
  const white = [255,255,255], charcoal = [39,39,36];
  const themes = frames.map(f => ({ground:rgb(f.ground), text:rgb(f.text)}));
  function ease(from,to,value){
    const t=clamp((value-from)/(to-from),0,1);
    return t*t*(3-2*t);
  }
  let displayedTheme=null, meshPaper=white, lastThemeZoom=-1;
  // The strip can rest between two photos. The counter always lands on a full number.
  let dial=null, meterMoving=false, lastCamera=0;
  function applyTheme(camera,dt){
    const speed=Math.abs(camera-lastCamera)/Math.max(1,dt);
    lastCamera=camera;
    const goal=Math.round(camera);
    const instant=dial===null || reduced.matches || Math.abs(goal-dial)>3;
    dial=instant?goal:dial+(goal-dial)*-Math.expm1(-Math.max(dt,1)/53);
    meterMoving=Math.abs(goal-dial)>.001;
    if(!meterMoving)dial=goal;
    counter.style.transform='translate3d(0,'+(-dial*100/frames.length)+'%,0)';
    if(!reduced.matches) {
      const wave=Math.tanh(speed*185);
      ticks.forEach((tick,i)=>{
        const d=(i-camera)/1.28;
        const lift=wave*Math.exp(-d*d)*.45;
        if(lift>.005)tick.style.setProperty('--tick', (1+lift).toFixed(3));
        else if(tick.style.length)tick.style.removeProperty('--tick');
      });
    }
    // The paper and ink are constant throughout a compact swipe.
    if(zoom===0 && lastThemeZoom===0 && !open)return;
    lastThemeZoom=zoom;
    const i=Math.floor(camera), next=Math.min(i+1,max);
    const across=ease(0,1,camera-i), amount=ease(0,1,zoom);
    // A direct selection can pass several anchors. Keep their palette changes
    // out of the handoff and follow the same settling time as the photo edges.
    if(study&&open){
      const goal=themes[referenceIndex];
      if(!displayedTheme)displayedTheme={ground:[...goal.ground],text:[...goal.text]};
      const blend=reduced.matches?1:-Math.expm1(-dt/230);
      for(const key of ['ground','text']){
        const current=displayedTheme[key];
        for(let k=0;k<3;k++)current[k]+=(goal[key][k]-current[k])*blend;
      }
    }else if(zoom===0)displayedTheme=null;
    root.style.setProperty('--compact-weight',1-amount);
    for(const [property,key,base] of [['--ground','ground',white],['--paper','text',charcoal]]){
      const a=themes[i][key], b=themes[next][key];
      const channels=base.map((rest,k)=>{
        const ink=displayedTheme?.[key][k]??(a[k]+(b[k]-a[k])*across);
        return Math.round(rest+(ink-rest)*amount);
      });
      root.style.setProperty(property,'rgb('+channels.join(',')+')');
      if(key==='ground')meshPaper=channels;
    }
  }
  const query = new URLSearchParams(location.search);
  // Each pair describes the centre and edge of the resting strip. Raw color
  // is the shared destination for every preset, both on hover and on opening.
  const tones = {
    warm: { label:'暖灰', saturation:[.32,.16], contrast:[.91,.86], veil:[.10,.25], sepia:.07 },
    soft: { label:'柔和彩色', saturation:[.79,.62], contrast:[.98,.93], veil:[.035,.12], sepia:0 },
    mist: { label:'轻雾原色', saturation:[1,1], contrast:[1,1], veil:[.13,.25], sepia:0 },
    focal:{ label:'中央留彩', saturation:[1,.23], contrast:[1,.91], veil:[0,.16], sepia:0 }
  };
  const study=!query.has('motion') || query.get('motion')==='study';
  const directionalWave=study && query.get('wave')!=='baseline';
  const spatial=directionalWave && query.get('wave')!=='directional';
  let frameHeight=window.innerHeight;
  const referenceScale=()=>Math.min(frameHeight/900,width/1200);
  const cameraDistance=()=>spatial?frameHeight/(2*Math.tan(Math.PI/8)):clamp(width*.75,440,1450);
  let mesh;
  let strip, warmCompact, lakeHoldUntil=0;
  const plates=new Map();
  function plateFor(frame){
    if(plates.has(frame))return plates.get(frame);
    const tile=document.createElement('canvas');
    tile.width=tile.height=frame.glyph?512:1;
    const ctx=tile.getContext('2d');
    ctx.fillStyle=frame.plate;ctx.fillRect(0,0,tile.width,tile.height);
    if(frame.glyph){
      ctx.font='italic 256px Georgia';ctx.textAlign='center';ctx.textBaseline='alphabetic';
      ctx.fillStyle=frame.ink;
      const metrics=ctx.measureText(frame.glyph);
      ctx.fillText(frame.glyph,256,256+(metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2);
    }
    plates.set(frame,tile);return tile;
  }
  // Pixels, not event count: precision touchpads emit many sub-pixel tail events.
  const compactMotion={follow:160,depthGain:.30,depthKnee:.70,wheelGain:.85};
  const frameMs=1000/60;
  const reflowTime=-frameMs/Math.log(.93);
  const stripFollowMs=-(1000/60)/Math.log(.92);
  let swipeLag=0, swell=0;
  const flow=window.galleryTouchFlow();
  const portrait=matchMedia('(orientation:portrait)');
  let upright=portrait.matches;
  window.addEventListener('resize',()=>{frameHeight=window.innerHeight;upright=portrait.matches;});
  portrait.addEventListener('change',()=>{frameHeight=window.innerHeight;upright=portrait.matches;});
  const touchLayout=()=>portrait.matches||width<=1024||matchMedia('(pointer:coarse)').matches;
  let photoTurn=0;
  const referenceMotion=study||query.get('motion')==='reference';
  // Word centres and type sizes are fractions of the photograph.
  function layoutTitles(){
    if(!study)return;
    for(const frame of frames){delete frame.spread; delete frame.titleInk;}
    if(!portrait.matches){
      frames[4].spread=[
        {en:'ON', zh:'ON', x:.16, y:.16, size:.213, ink:'#fff3d4', row:0},
        {en:'THE',zh:'THE',x:.425,y:.205,size:.112, ink:'#fff3d4', row:0},
        {en:'ROAD',zh:'ROAD',x:.765,y:.77,size:.226, ink:'#fff3d4',row:1}
      ];
      frames[5].spread=[
        {en:'FRAME',zh:'画幅',x:.28,y:.76,size:.201,ink:'#fff3d4',row:1},
        {en:'01',zh:'01',x:.85,y:.18,size:.233,ink:'#fff3d4',row:0}
      ];
      return;
    }
    // Left, vertical anchor, and word width in picture coordinates.
    function run(en,zh,x,y,span,row=0) { return {en,zh,x,y,span,row}; }
    frames[0].spread=[run('EAVEN','文与同',-.011,1.018,1.022)];
    frames[1].spread=[run('CYCLING','骑行',-.008,.003,1.016)];
    frames[2].spread=[run('MY','我家',-.008,.002,.423),run('CAT','猫',.345,1.012,.657,1)];
    frames[3].spread=[run('HIKING','徒步',-.008,1.018,1.016)];
    frames[4].titleInk='#fff3d4';
    frames[4].spread=[run('ON','在',-.006,.006,.382),run('THE','',.407,-.035,.265),run('ROAD','路上',.075,1.018,.935,1)];

  }
  if(study)frames[4].name=['On the Road','在路上'];
  layoutTitles();
  let titleDestination=-1, titleDirection=1;
  let curtainHome=null;
  const geometry=frames.map(()=>null);let referenceIndex=0;
  const aperture=query.get('aperture')==='a';
  let apertureIndex=Math.round(pos), apertureWidth=0;
  const apertureWeights=frames.map(()=>0);
  const pureMotion=query.get('motion')==='1'||(referenceMotion&&!study);
  if(aperture||referenceMotion)root.classList.add('aperture-inspection');
  if(study)root.classList.add('gallery-study');
  if(pureMotion){root.classList.add('motion-inspection');document.documentElement.classList.add('motion-inspection');}
  const comparing=query.get('tones')==='compare';
  let tone=tones.soft;
  if(comparing){
    const picker=make('fieldset','fn-tones',slot);
    picker.lang='zh-CN';
    make('legend','fn-spoken',picker).textContent='比较小图色调';
    for(const [key,preset] of Object.entries(tones)){
      const label=make('label','',picker);
      const input=make('input','',label);
      input.type='radio';input.name='gallery-tone';input.value=key;
      input.checked=preset===tone;
      make('span','',label).textContent=preset.label;
      input.addEventListener('change',()=>{
        if(input.checked){tone=preset;schedule();}
      });
    }
  }
  const motionTrace=(pureMotion||study&&query.has('trace')) ? {frames:[],events:[],origin:performance.timeOrigin} : null;
  if(motionTrace){
    window.galleryMotionTrace=motionTrace;
    for(const name of ['pointerdown','pointermove','pointerup','pointercancel','wheel','keydown','click']){
      root.addEventListener(name,event=>{
        if(motionTrace.events.length>=5000)return;
        motionTrace.events.push({t:performance.now(),type:name,x:event.clientX,y:event.clientY,
          key:event.key,deltaX:event.deltaX,deltaY:event.deltaY});
      },true);
    }
  }

  let pendingPoint=null;
  let pointer = null, draggedPointer = false, browsing = false;
  if(query.get('section')==='journal' && location.hash==='#about' && /^\d+$/.test(query.get('frame')||''))
    pos=target=limit(Number(query.get('frame'))-1);
  function make(tag,cls,parent) {
    const el=document.createElement(tag); el.className=cls; parent.append(el); return el;
  }
  // Let the entire ruler act as a single touch target. Vertical swipes still scroll.
  let scrub=null, scrubbed=false;
  marks.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    scrubbed=false;
    scrub={id:e.pointerId,x:e.clientX,y:e.clientY,rect:marks.getBoundingClientRect()};
  });
  marks.addEventListener('pointermove',e=>{
    if(e.pointerId!==scrub?.id)return;
    if(!scrubbed){
      const dx=Math.abs(e.clientX-scrub.x);
      if(dx<5)return;
      if(dx<Math.abs(e.clientY-scrub.y)){scrub=null;return;}
      marks.setPointerCapture(e.pointerId);
      scrubbed=true;
    }
    const {left,width}=scrub.rect;
    const i=clamp(Math.floor((e.clientX-left)/width*ticks.length),0,ticks.length-1);
    if(i!==scrub.frame){scrub.frame=i;pick(i);}
  });
  const releaseScrub=e=>{if(e.pointerId===scrub?.id)scrub=null;};
  for(const type of ['pointercancel','pointerup'])
    window.addEventListener(type,releaseScrub,true);

  function pick(i) {
    target=limit(i);
    if(referenceMotion&&open){
      const next=Math.round(target);
      if(next!==referenceIndex){titleDirection=Math.sign(next-referenceIndex);}
      referenceIndex=apertureIndex=next;
    }
    schedule();
  }
  // The slot stays in flow. Grow the same live gallery from its on-page
  // rectangle to the viewport, preserving both the scroll position and the lens.
  function sizeViewer(){
    if(!viewer.open)return;
    const box=slot.getBoundingClientRect();
    const rw=viewer.clientWidth,rh=viewer.clientHeight;
    viewer.style.setProperty('--slot-top',box.top+'px');
    viewer.style.setProperty('--slot-right',(rw-box.right)+'px');
    viewer.style.setProperty('--slot-bottom',(rh-box.bottom)+'px');
    viewer.style.setProperty('--slot-left',box.left+'px');
    viewer.style.setProperty('--rest-head',(box.top+box.height*(horizontal()?.04:.12))+'px');
    if(study)root.style.setProperty('--aperture-y',(box.top+box.height*(small()?.52:.5)-rh/2)+'px');
  }
  function leaveViewer(restoreFocus){
    if(!viewer.open)return;
    slot.append(root);
    viewer.close();
    closeButton.hidden=true;
    document.documentElement.classList.remove('fn-viewing');
    if(restoreFocus){
      window.siteScroll?.start();
      stage.focus({preventScroll:true});
    }
    measure();
  }
  function expand(i) {
    browsing=false;
    if(aperture||referenceMotion){
      if(!study||!viewer.open){
        const box=stage.getBoundingClientRect();
        root.style.setProperty('--aperture-y',(box.top+box.height/2-frameHeight/2)+'px');
      }
      if(!study||!open){apertureIndex=i;referenceIndex=i;}
      apertureWidth=sizes().full;
    }
    if(!viewer.open){
      document.documentElement.classList.add('fn-viewing');
      window.siteScroll?.stop();
      viewer.append(root);
      viewer.showModal();
      sizeViewer();measure();
      closeButton.hidden=false;
      stage.focus({preventScroll:true});
    }
    open=true; if(aperture){target=pos;positionVelocity=0;schedule();}else pick(i);
  }
  function fold(){document.dispatchEvent(new Event('journal-fold'));browsing=false;open=false;pick(study?target:Math.round(target));}
  frames.forEach((f,i) => {
    const b=make('button','fn-frame',track); b.type='button'; b.tabIndex=-1;
    const face=make('span','fn-face',b);
    const media=make('span','fn-media',face);
    b.style.setProperty('--plate',f.plate||f.ground);
    if(f.src){
      const img=make('img','',media); img.alt=''; img.decoding='async'; img.loading='lazy'; img.draggable=false;
      img.addEventListener('load',()=>{if(!aperture&&!referenceMotion)painters[i]=window.makePhotoSurface?.(media,img);schedule();});
      img.fetchPriority='low';
      const compactImage=innerWidth<=700;
      if(f.src===lake)img.src=compactImage?'assets/lake-boat-original-1080.jpg':'assets/lake-boat-original-2048.jpg';
      else if(f.src==='assets/portrait.jpg')img.src=portraitSource();
      else if(f.src==='assets/about-portrait-original.png')img.src=compactImage?'assets/about-portrait-original-900.webp':'assets/about-portrait-original-1536.webp';
      else img.src=f.src;
      images[i]=img;
    }else if(f.glyph){
      const art=make('span','fn-art',media); art.style.setProperty('--plate-ink',f.ink);
      make('span','',art).textContent=f.glyph;
    }
    if(f.slot) b.dataset.slot=f.slot;
    b.addEventListener('click',event => {
      // Capture can be lost before the physical release. The trailing click
      // still belongs to the drag, until a new pointer press starts.
      if(draggedPointer && event.detail>0)return;
      if(open && i===(aperture||referenceMotion?apertureIndex:Math.round(target)))fold(); else expand(i);
    });
    const tick=make('button','',marks); tick.type='button'; tick.addEventListener('click',e=>{ if(!e.detail||!scrubbed)pick(i); });
    make('span','',counter).textContent=pad(i+1);
    buttons.push(b);ticks.push(tick);
  });
  root.querySelector('.fn-total').textContent=pad(frames.length);
  function caption(index){
    const currentLang=document.documentElement.lang;
    if(index===selection && open===renderedOpen && currentLang===lang && titles.dataset.language===currentLang) return;
    selection=index;renderedOpen=open;lang=currentLang;
    const f=frames[index];
    root.classList.toggle('open',open);
    root.classList.toggle('unnamed',Boolean(f.slot));
    root.querySelector('.fn-spoken').textContent=labelFor(index)+' · '+(index+1)+' / '+frames.length;
    footer.inert=!open;
    root.querySelector('.fn-note').textContent=f.sample ? local('Preview crop · lake portrait','取景示意 · 湖边人像原图') : f.glyph ? local('Type study · photo to follow','字形样稿 · 照片待补') : '';
    stage.setAttribute('aria-label',local('Journal. Use left or right arrows. Enter to expand. Escape to return.','兴趣图带。左右键浏览，回车展开，Esc 返回。'));
    root.setAttribute('aria-label',local('Beyond the classroom gallery','课堂之外的兴趣与摄影'));
    marks.setAttribute('aria-label',local('Select a frame','选择画幅'));
    viewer.setAttribute('aria-label',local('Expanded gallery','展开的图集'));
    closeButton.setAttribute('aria-label',local('Return to the thumbnails','返回小图总览'));
    frames.forEach((f,i)=>{
      const label=pad(i+1)+' · '+labelFor(i);
      buttons[i].setAttribute('aria-label',label);ticks[i].setAttribute('aria-label',label);
      ticks[i].setAttribute('aria-current',String(i===index));
      ticks[i].tabIndex=i===index?0:-1;
      buttons[i].setAttribute('aria-expanded',String(open && i===index));
    });
    if(titles.dataset.language!==currentLang && stage.clientWidth>0){
      titles.dataset.language=currentLang;
      titleDestination=-1;
      for (const title of titleLayers) if (title) titleObserver.unobserve(title.line);
      titles.replaceChildren();
      titleLayers.length=0;
      const pendingWords=[];
      frames.forEach((frame,i)=>{
        if (!frame.name) return;
        const layer=make('div','fn-title-slide',titles);
        layer.style.color=frame.titleInk || frame.text;
        const line=make('div','fn-title-line',layer);
        const {x,y,size,tracking,protect,font}=frame.title;
        if (font) layer.style.setProperty('--title-font',font);
        const label=frameName(i).toUpperCase();
        const letters=[...label];
        line.style.setProperty('--letters',letters.length);
        line.style.setProperty('--title-size',size);
        line.style.setProperty('--title-tracking',tracking+'em');
        const glyphs=[], order=[], rowCounts=new Map();
        function addWord(word,parent,row){
          for(const char of word){
            const mask=make('span','fn-glyph-window',parent);
            const ink=make('span','fn-glyph',mask);
            ink.textContent=char===' '?'\u00a0':char;
            order.push(rowCounts.get(row)||0);
            if(char!==' ')rowCounts.set(row,(rowCounts.get(row)||0)+1);
            glyphs.push(ink);
          }
        }
        if(frame.spread){
          line.classList.add('fn-spread');
          for(const run of frame.spread){
            if(run.size){
              if(line.childNodes.length)line.append(' ');
              const word=make('span','fn-spread-word',line);
              word.style.left=run.x*100+'%';word.style.top=run.y*100+'%';
              word.style.fontSize=run.size*100+'cqw';word.style.color=run.ink;
              addWord(local(run.en,run.zh),word,run.row);
              continue;
            }
            const wordText=local(run.en,run.zh);
            if(!wordText)continue;
            const word=make('span','fn-spread-word',line);
            word.style.left=(run.x*100)+'%';
            word.style.top=(run.y*100)+'%';
            word.style.fontSize='100px';
            addWord(wordText,word,run.row);
            pendingWords.push({word,run});
          }
        }else addWord(label,line,0);
        titleLayers[i]={layer,line,glyphs,order,spread:frame.spread,x,y,protect,width:0,height:0};
        titleObserver.observe(line);
        layer.style.visibility='hidden';
      });
      const widths=pendingWords.map(({word})=>word.getBoundingClientRect().width);
      pendingWords.forEach(({word,run},i)=>{
            const natural=widths[i];
            const font=10000*run.span/Math.max(1,natural);
            word.style.fontSize='min('+font+'cqw, var(--cap, 30svh))';
            if(run.row===1){word.style.right=((1-run.x-run.span)*100)+'%';word.style.left='auto'}
            if(run.span>=1)word.classList.add('single-word');
            if(run.en==='THE')word.classList.add('small-word');
      });
    }
  }
  const titleObserver=new ResizeObserver(entries=>{
    for (const entry of entries) {
      const title=titleLayers.find(item=>item?.line===entry.target);
      if (!title) continue;
      title.width=entry.contentRect.width;
      title.height=entry.contentRect.height;
    }
    schedule();
  });

  // The photo position is the clock. At the same camera coordinate, drag,
  // wheel and arrow keys paint the same title pose, even when reversing.
  function drawTitles(camera, centre, photoWidth, photoHeight) {
    const expanded=ease(.58,.95,zoom);
    for (const [index,title] of titleLayers.entries()) {
      if (!title) continue;
      const offset=index-camera;
      const distance=Math.abs(offset);
      const show=expanded>0 && distance<.91 && title.height>0;
      title.layer.style.visibility=show?'visible':'hidden';
      if (!show) continue;

      const sideRoom=Math.max(0,(width-title.width)/2-12);
      const x=clamp((title.x-.5)*photoWidth,-sideRoom,sideRoom);
      let y=(title.y-.5)*photoHeight;
      const [left,top,protectedWidth,protectedHeight]=title.protect;
      const subjectLeft=(left-.5)*photoWidth;
      const subjectRight=subjectLeft+protectedWidth*photoWidth;
      const subjectTop=(top-.5)*photoHeight;
      const subjectBottom=subjectTop+protectedHeight*photoHeight;
      const halfLine=title.height/2+4;
      if (x+title.width/2>subjectLeft && x-title.width/2<subjectRight &&
          y+halfLine>subjectTop && y-halfLine<subjectBottom) {
        const above=subjectTop-halfLine;
        const below=subjectBottom+halfLine;
        y=Math.abs(y-above)<Math.abs(y-below)?above:below;
      }
      title.layer.style.transform='translate3d('+(centre(index)+x)+'px,'+y+'px,0)';
      const direction=Math.sign(offset);
      for (const [letter,ink] of title.glyphs.entries()) {
        const order=direction>0?letter:title.glyphs.length-1-letter;
        const stagger=.09*order/Math.max(1,title.glyphs.length-1);
        const closed=ease(.08+stagger,.77+stagger,distance);
        const opacity=expanded*(1-ease(.10,.91,distance))*(1-ease(.24,.84,closed));
        ink.style.opacity=opacity;
        ink.style.transform='translate3d('+(direction*closed*22)+'%,0,0)';
      }
    }
  }
  // Retarget the last painted ink offset. A fully clipped glyph may change entry side.
  function drawStudyTitles(now,centre,full,photoHeight){
    const destination=open?referenceIndex:-1;
    const changed=destination!==titleDestination;
    const arrival=ease(.15,.86,zoom);
    let moving=false;
    for(const [i,title] of titleLayers.entries()){
      if(!title)continue;
      const entering=i===destination;
      if(!entering&&!title.motion)continue;
      if(!title.motion)title.motion=title.glyphs.map(()=>({x:titleDirection,to:titleDirection,from:titleDirection,start:now,span:0,v:0,correction:0}));
      let visible=false,active=false;
      title.motion.forEach((letter,n)=>{
        const lastX=letter.x;
        if(changed){
          const to=entering?0:-titleDirection;
          const hidden=Math.abs(letter.x)>=1;
          if(hidden)letter.x=entering?titleDirection:to;
          const delta=to-letter.x;
          const distance=Math.abs(delta);
          const interrupted=!hidden&&now<letter.start+letter.span;
          const stagger=interrupted?0:22+(entering?title.order[n]*Math.min(38,390/title.glyphs.length):0);
          letter.from=letter.x;letter.to=to;
          letter.span=(entering?1360:490)*Math.min(1,distance);
          letter.start=now+stagger+(lakeSnap && !reduced.matches ? 320 : 0);
          const initialVelocity=letter.span?delta*(entering?7:4)/letter.span:0;
          letter.correction=interrupted?letter.v-initialVelocity:0;
        }
        const elapsed=Math.max(0,now-letter.start);
        const t=reduced.matches||!letter.span?1:Math.min(elapsed/letter.span,1);
        const tail=entering?(Math.exp(-7*t)-Math.exp(-7))/(1-Math.exp(-7)):(1-t)**4;
        const join=Math.min(90,letter.span);
        const blend=join?Math.max(0,1-elapsed/join):0;
        // Match the last visible velocity at a reversal, then join the measured easing.
        letter.x=clamp(letter.to+(letter.from-letter.to)*tail+letter.correction*elapsed*blend**3,-1,1);
        letter.v=(now>letter.start&&t<1&&title.paintedAt<now)?(letter.x-lastX)/(now-title.paintedAt):0;
        if(lastX!==letter.x||changed){
          const offset='translate3d('+(letter.x*101)+'%,0,0)';
          title.glyphs[n].style.transform=offset;
        }
        visible||=Math.abs(letter.x)<.995;active||=t<1;
      });
      title.paintedAt=now;
      moving||=active;
      title.layer.style.visibility=visible&&arrival>0?'visible':'hidden';
      if(!visible&&!active&&!entering)title.motion=null;
      if(!visible||arrival===0)continue;
      title.layer.style.opacity=arrival;
      if(title.spread){
        const panel=geometry[i];
        const dx=centre(i)*(upright?1:1-arrival);
        title.line.style.width=full+'px';
        title.line.style.height=(upright?panel.h:photoHeight)+'px';
        title.layer.style.transform='translate3d('+dx+'px,0,0)';
        continue;
      }
      const sideRoom=Math.max(0,(width-title.width)/2-12);
      const x=clamp((title.x-.5)*full,-sideRoom,sideRoom);
      let y=(title.y-.5)*photoHeight;
      const [px,py,pw,ph]=title.protect;
      const above=(py-.5)*photoHeight-title.height/2-4;
      const below=(py+ph-.5)*photoHeight+title.height/2+4;
      if(x+title.width/2>(px-.5)*full&&x-title.width/2<(px+pw-.5)*full&&y>above&&y<below)
        y=y-above<below-y?above:below;
      title.layer.style.transform='translate3d('+(x+centre(i)*(1-arrival))+'px,'+y+'px,0)';
      title.layer.style.opacity=arrival;
    }
    titleDestination=destination;
    if(moving)schedule();
  }
  function schedule(){ if(visible&&!raf) raf=requestAnimationFrame(draw); }
  const small = ()=> upright&&width<=1024;
  const horizontal = ()=>frameHeight < 540 && width>frameHeight;
  function mobileH(){
    if(horizontal())return Math.min(frameHeight*.435,height*.67);
    return Math.min(height*.66,frameHeight*.255,width*.482);
  }
  function sizes(){
    if(small()){
      const slice=Math.min(width*.151, mobileH()*(horizontal()?.427:.318));
      const gap=Math.max(7,Math.min(16,slice*.176));
      const full=Math.min(width*(width>640?.78:.9),frameHeight*1.22);
      const compact=slice+gap;
      return {slice,gap,full,compact,pitch:compact*(1-zoom)+(full+width*.094)*zoom};
    }
    const scale=referenceScale();
    const slice=spatial?75*scale:clamp(width*(width<640?.047:(study?70:75)/1440),39,90);
    const gap=spatial?15*scale:clamp(width*(width<640?.0094:(study?12:15)/1440),7,20);
    // The stage already reserves space for the viewer controls. The header's
    // animated offset belongs to the opening clip, not to the final geometry.
    const full=Math.min(study?790.5*scale:width*(width<640?.76:790.5/1440),height*.93*(790.5/451.5));
    return {slice,gap,full,compact:slice+gap,pitch:(slice+gap)*(1-zoom)+(full+width*.094)*zoom};
  }
  function compactHeight(){if(small())return mobileH();return spatial?Math.min(277.5*referenceScale(),height*.8):Math.max(140,Math.min(width*(study?250:277.5)/1440,height*.73));}
  let depth=0, surfaceMotion=0;
  let travelDirection=0, aperturePulse=0;
  function updateDepth(dt,speed,initialDistance,compact,follow){
    if(spatial){
      // The distance still to travel has a sign. A reversal unwinds the old
      // tilt through zero before the opposite edges come forward.
      const remaining=open||reduced.matches||(small()&&zoom>0)?0:(target-pos)*compact;
      // Integrate the decaying distance over the frame. This equals the
      // original two .92 filters at 60 Hz, even when a frame spans several ticks.
      if (reduced.matches) { swipeLag=swell=depth=0; return; }
      if (!open && follow===stripFollowMs) {
        const decay=Math.exp(-dt/stripFollowMs);
        swipeLag=decay*(swipeLag+.08*initialDistance*compact*dt/frameMs);
        if(Math.abs(remaining)<.01 && Math.abs(swipeLag)<.08)swipeLag=0;
      } else swipeLag=flow.lag(swipeLag,remaining,dt);
      // Tilt can change sign immediately. Let the old shoulder subside
      // separately so a fast reversal doesn't flatten the entire strip.
      const amount=Math.abs(swipeLag);
      swell=Math.max(amount,swell*Math.exp(-dt/135));
      if(swell<.08 && !amount)swell=0;
      const lift=amount+.31*(swell-amount);
      depth=small()?.077*Math.tanh(lift/(compact*.39)):Math.min(1,lift/500);
      return;
    }
    if(study&&!reduced.matches){
      // Integrate the same exponential camera path analytically. A delayed frame
      // must not produce a different crest from many short frames.
      const gain=compactMotion.depthGain;
      const rising=Math.abs(speed)*gain>depth;
      const rate=rising?130:145;
      const decay=Math.exp(-dt/rate);
      const displacement=open?0:Math.abs(initialDistance)*compact;
      depth=depth*decay+gain*displacement/(follow-rate)*(Math.exp(-dt/follow)-decay);
      depth=Math.min(depth,1.2);
      if(depth<.0002&&displacement<.02)depth=0;
      return;
    }
    const drive=referenceMotion||aperture||reduced.matches||open?0:clamp(Math.abs(speed)*.065,0,1);
    depth+=(drive-depth)*(reduced.matches?1:-Math.expm1(-dt/(drive>depth?55:170)));
    if(Math.abs(depth-drive)<.001)depth=drive;
  }
  function draw(now){
    raf=0;
    if(pendingPoint){
      const bounds=stage.getBoundingClientRect();
      pointer={x:pendingPoint.x-bounds.left-width/2,y:pendingPoint.y-bounds.top-height/2};
      pendingPoint=null;
    }
    const dt=last?(study?Math.max(1,now-last):clamp(now-last,1,64)):frameMs;last=now;
    const old=pos, end=pinch?.progress??Number(open);
    const follow=gesture?.drag&&(gesture.touch||small())?46:touchCoasting?106:spatial&&!open?stripFollowMs:compactMotion.follow;
    if(reduced.matches){pos=target;positionVelocity=0;}
    else if(study){
      // The strip coasts to the last input, including fractional stops.
      pos+=(target-pos)*(-Math.expm1(-dt/follow));
      if(Math.abs(target-pos)<.0003){pos=target;touchCoasting=false;}
      positionVelocity=0;
    }else {
      // Critically damped motion retains the current velocity when the target
      // changes, including a press or reversal during an unfinished opening.
      const frequency=1/100, delta=pos-target;
      const combined=positionVelocity+frequency*delta;
      const decay=Math.exp(-frequency*dt);
      pos=target+(delta+combined*dt)*decay;
      positionVelocity=(positionVelocity-frequency*combined*dt)*decay;
      if(pos<0||pos>max){pos=limit(pos);positionVelocity=0;}
      if(Math.abs(target-pos)<.001&&Math.abs(positionVelocity)<.00002){pos=target;positionVelocity=0;}
    }
    const previousZoom=zoom;
    zoom+=(end-zoom)*(reduced.matches?1:1-Math.exp(-dt/(pinch?65:spatial?reflowTime:study?230:190)));
    if(Math.abs(zoom-end)<.001)zoom=end;
    const {slice,gap,full,pitch,compact}=sizes();
    // Logical position is independent of width and expansion. A change of
    // camera scale never reinitializes an item anchor.
    const camera=limit(pos);
    const focusSize=i=>{
      const distance=Math.abs(i-camera);
      const neighbour=Math.max(0,(full*.5-slice)/(full-slice));
      return distance<=1 ? 1-(1-neighbour)*ease(0,1,distance) : neighbour*(1-ease(1,2,distance));
    };
    const baseWidth=slice+(full-slice)*zoom;
    if(aperture)for(let i=0;i<frames.length;i++){const goal=open&&i===apertureIndex?1:0;apertureWeights[i]+=(goal-apertureWeights[i])*(reduced.matches?1:1-Math.exp(-dt/190));if(Math.abs(goal-apertureWeights[i])<.001)apertureWeights[i]=goal;}
    const baseCardWidth=i=>slice+((apertureWidth||full)-slice)*(aperture?apertureWeights[i]:zoom*focusSize(i));
    const baseCentre=i=>{
      if(aperture){
        const anchor=apertureIndex;let x=(anchor-camera)*compact;
        const step=k=>(baseCardWidth(k)+baseCardWidth(k+1))/2+gap;
        if(i>anchor)for(let k=anchor;k<i;k++)x+=step(k);
        else for(let k=i;k<anchor;k++)x-=step(k);
        return x;
      }
      const whole=Math.floor(camera), fraction=camera-whole;
      const step=k=>{
        const away=Math.min(Math.abs(k-camera),Math.abs(k+1-camera));
        const expandedGap=width*(.095-.029*ease(0,1,away));
        return (baseCardWidth(k)+baseCardWidth(k+1))*.5+gap*(1-zoom)+expandedGap*zoom;
      };
      let x=-fraction*step(whole);
      if(i>whole){for(let j=whole;j<i;j++)x+=step(j);}
      else {for(let j=whole-1;j>=i;j--)x-=step(j);}
      return x;
    };
    const w=baseWidth;
    const thinH=Math.min(width*(width<640?.175:277.5/1440),height*.73), h=small()?compactHeight()*(1-zoom)+Math.min(full,frameHeight*.68)*zoom:aperture?Math.min(Math.max(140,width*277.5/1440),frameHeight*.5):Math.max(140,thinH)*(1-zoom)+full*(451.5/790.5)*zoom;
    
    // One measured expansion clock drives all visible geometry. Fixed selected
    // identity avoids width redistribution while the camera approaches it.
    let geometryMoving=false;
    const activePhoto=geometry[referenceIndex];
    const prevX=activePhoto?.x;
    const draggingPhoto=gesture?.expandedIndex!==undefined;
    if(referenceMotion){
      const expansion=pinch?zoom:Number(open);
      const expandedWidth=i=>i===referenceIndex?full:Math.abs(i-referenceIndex)===1?full*.5:slice;
      const desiredWidth=i=>slice+(expandedWidth(i)-slice)*expansion;
      // Leave a little room for the thumb to see what follows at either end.
      const mobileX=i=>(i-camera)*compact+Math.min(compact*.51,width*.092)*(camera*2/max-1);
      const narrowHeight=compactHeight();
      const openH=small()?Math.min(frameHeight*.66,full*(width<640?1.12:.64)):full*(451.5/790.5); const desiredHeight=narrowHeight+(openH-narrowHeight)*expansion;
      const desiredX=i=>{
        const narrowX=small()?mobileX(i):(i-camera)*compact;
        if(!expansion)return narrowX;
        let x=0;
        const step=k=>{
          const distance=Math.min(Math.abs(k-referenceIndex),Math.abs(k+1-referenceIndex));
          // Beyond the two broad side panels, each gap gains another 1.9vw.
          const gapRatio=spatial ? .095*(distance===0?1:.9+.2*distance) : distance===0?.095:.066;
          const gutter=small()&&width>640&&distance===0?Math.max(width*gapRatio,(width-full)/2+1):width*gapRatio;
          return (expandedWidth(k)+expandedWidth(k+1))*.5+gutter;
        };
        if(i>referenceIndex)for(let k=referenceIndex;k<i;k++)x+=step(k);
        else for(let k=i;k<referenceIndex;k++)x-=step(k);
        return narrowX+(x-narrowX)*expansion+(gesture?.expandedOffset??0);
      };
      const blend=lakeSnap||reduced.matches||pinch?1:flow.blend(dt,draggingPhoto,-Math.expm1(-dt/(spatial?reflowTime:study?230:200)));
      for(let i=0;i<frames.length;i++){
        const goal={x:desiredX(i),w:desiredWidth(i),h:desiredHeight};
        // Consume camera displacement once; only the remaining reflow needs smoothing.
        if(small()&&!open&&zoom===0&&!pinch)geometry[i]=goal;else if(study&&!open&&geometry[i])geometry[i].x-=(pos-old)*compact;
        if(!geometry[i])geometry[i]={x:(i-camera)*compact,w:slice,h:compactHeight()};
        for(const key of ['x','w','h']){
          geometry[i][key]+=(goal[key]-geometry[i][key])*blend;
          if(Math.abs(goal[key]-geometry[i][key])<.05)geometry[i][key]=goal[key];else geometryMoving=true;
        }
      }
    }
    const cardWidth=i=>referenceMotion?geometry[i].w:baseCardWidth(i);
    const centre=i=>referenceMotion?geometry[i].x:baseCentre(i);
    // Read displacement of the same panel before and after reflow. A new
    // selection must not count the gap between two panels as a fling.
    const travel=((prevX??0)-(geometry[referenceIndex]?.x??0))/Math.max(1,full);
    const photoWeight=ease(.45,.98,zoom);
    photoTurn=flow.photo(dt,travel*photoWeight,spatial && zoom>0 && !pinch &&
      !reduced.matches && prevX!==undefined && (touchLayout()||gesture?.touch))*photoWeight;
    const speed=(pos-old)*compact/dt;
    updateDepth(dt,speed,target-old,compact,follow);
    // Keep the velocity signal continuous as the pointer reverses or settles.
    const motionTarget=referenceMotion||aperture||reduced.matches?0:clamp(speed/.7,-1,1);
    const motionRate=Math.abs(motionTarget)>Math.abs(surfaceMotion)?85:210;
    surfaceMotion+=(motionTarget-surfaceMotion)*(reduced.matches?1:1-Math.exp(-dt/motionRate));
    if(Math.abs(surfaceMotion-motionTarget)<.001)surfaceMotion=motionTarget;
    const radius=spatial?(small()?Math.max(width*.3125,compact*2.1):width*.3125):clamp(width*((study?400:439.375)/1440),115,600);
    const focal=cameraDistance();
    // One shared depth field covers the whole strip. Each card is projected
    // from its stable anchor and the field slope at that position.
    // Preserve small gestures, progressively soften the crest on faster sweeps.
    const projectedDepth = study ? depth / (1 + compactMotion.depthKnee * depth) : depth;
    const crest=Math.min(radius*projectedDepth,focal*.46)*(1-zoom)**2;
    if(directionalWave && !spatial && !reduced.matches){
      // Keep a short memory of the painted motion so a reversal rolls through zero.
      const directionGoal=Math.tanh(-speed/.72);
      travelDirection+=(directionGoal-travelDirection)*(-Math.expm1(-dt/80));
      const apertureGoal=clamp((zoom-previousZoom)*230/dt,-1,1);
      aperturePulse+=(apertureGoal-aperturePulse)*(-Math.expm1(-dt/70));
      if(Math.abs(aperturePulse)<.0005 && previousZoom===zoom)aperturePulse=0;
      if(Math.abs(travelDirection)<.0005 && speed===0)travelDirection=0;
    }else{travelDirection=0;aperturePulse=0;}
    const waveHeight=focal*Math.min(.19,projectedDepth*.65)*(1-zoom);
    const crestOffset=travelDirection*radius*.18;
    const stripCrest=(small()?focal:Math.min(radius,focal*.8))*depth*(1-zoom);
    const turn=photoTurn+(spatial?(small()?.18*Math.tanh(swipeLag/(compact*.43)):.68*clamp(swipeLag/500,-1,1))*(1-zoom):0);
    const faceWidth=Math.cos(turn),edgeLift=Math.sin(turn);
    const openingCentre=study?centre(referenceIndex):0;
    function profile(x){
      const t=clamp(Math.abs(x)/radius,0,1);
      return t<.5?1-2*t*t:2*(1-t)*(1-t);
    }
    const shoulderShift=spatial?radius*.089*Math.tanh(swipeLag/(compact*1.38)):0;
    function surfaceHeight(x){
      if(spatial){
        // Carry the crest a few pixels in the direction of the passing frames.
        return stripCrest*profile(x+shoulderShift);
      }
      if(!directionalWave)return crest*profile(x);
      const distance=x-crestOffset;
      // A longer trailing slope and a shorter leading slope exchange sides continuously.
      const breadth=1-.19*travelDirection*Math.sign(distance);
      return waveHeight*profile(distance/breadth)
        + focal*.045*aperturePulse*profile((x-openingCentre)/1.18);
    }
    const pose=(x,itemWidth)=>{
      const t=clamp(Math.abs(x)/radius,0,1);
      const envelope=1-(t<.5?2*t*t:1-2*(1-t)*(1-t));
      const slope=t>=1?0:(t<.5?4*t:4*(1-t));
      const z=crest*envelope;
      const yaw=Math.atan(Math.sign(x)*crest*slope/radius);
      if(study){
        // Project the two ends of a strip cut from one shared curved surface.
        const a=surfaceHeight(x-faceWidth*itemWidth/2), b=surfaceHeight(x+faceWidth*itemWidth/2);
        const dz=(b-a)/itemWidth+edgeLift;
        return {z:(a+b)/2,yaw:-Math.atan(dz),dz,horizontal:faceWidth,envelope};
      }
      return {z,yaw,dz:-Math.sin(yaw),horizontal:Math.cos(yaw),envelope};
    };
    const project=(x,model,dx,dy)=>{
      const scale=focal/(focal-model.z-model.dz*dx);
      return [(x+model.horizontal*dx)*scale,dy*scale];
    };
    const reveal=ease(0,1,zoom);
    let visualIndex=camera;
    if(study){
      const right=geometry.findIndex(g=>g.x>=0);
      if(right<0)visualIndex=max;
      else if(right===0)visualIndex=0;
      else {const left=geometry[right-1].x;visualIndex=right-1+clamp(-left/(geometry[right].x-left),0,1);}
    }
    if(small()&&!open)visualIndex=camera;caption(Math.round(visualIndex));
    applyTheme(visualIndex,dt);
    const curved=spatial && !reduced.matches && depth*(1-zoom)>.0002;
    // Stay on the same renderer through a direction reversal, even at zero tilt.
    const inFlight=curved || (spatial && !reduced.matches && (pos!==target || depth>0 || gesture?.drag));
    const compactCurve=inFlight && zoom===0 && !open && !pinch && !geometryMoving;
    const compactDepthLimit=small()?.12:Math.min(.9,(Math.min(radius,focal*.8)+slice/2)/focal);
    const paintStrip=compactCurve && strip?.begin(width,height,compactHeight(),depth,compactDepthLimit);
    if(!paintStrip)strip?.hide();
    const paintMesh=mesh?.begin(width,height,curved&&!paintStrip,meshPaper,depth*(1-zoom)*2.5);
    if(study)drawStudyTitles(now,centre,full,geometry[referenceIndex].h);
    else drawTitles(camera,centre,w,h);
    footer.hidden=zoom<.01;
    footer.style.opacity=ease(.35,.92,zoom);
    let fading=false;
    let hovered=-1;
    if(pointer && !gesture?.drag && !open)buttons.forEach((b,i)=>{
      const x=centre(i), half=cardWidth(i)/2, p=pose(x,2*half);
      const halfH=(referenceMotion?geometry[i].h:h)/2;
      const [left,hLeft]=project(x,p,-half,halfH),[right,hRight]=project(x,p,half,halfH);
      if(pointer.x>=left&&pointer.x<=right&&Math.abs(pointer.y)<hLeft+(hRight-hLeft)*(pointer.x-left)/(right-left))hovered=i;
    });
    buttons.forEach((b,i)=>{
      const x=centre(i), d=x/pitch;
      const p=pose(x,cardWidth(i));
      // A clicked strip keeps its original ink as its off-centre lens travels.
      const focused=open ? Math.max(Number(i===target),1-Math.abs(d)) : Math.max(Number(!gesture?.drag&&i===hovered),projectedDepth*p.envelope*.70);
      // The reference hover light reaches roughly half strength after 110 ms.
      const lightTime = open ? (focused > light[i] ? 44 : 90) : 158;
      light[i]+=(focused-light[i])*(reduced.matches?1:-Math.expm1(-dt/lightTime));
      if(Math.abs(focused-light[i])<.003)light[i]=focused;else fading=true;
      const importance=light[i];
      const edge=ease(width*.14,width*.53,Math.abs(x));
      const band=tone===tones.focal?ease(width*.025,width*.34,Math.abs(x)):edge;
      const remaining=(1-importance)*(1-reveal);
      const saturation=tone.saturation[0]+(tone.saturation[1]-tone.saturation[0])*band;
      const contrast=tone.contrast[0]+(tone.contrast[1]-tone.contrast[0])*band;
      const veil=tone.veil[0]+(tone.veil[1]-tone.veil[0])*band;
      const dim=veil*remaining+(.20+.38*edge)*(1-importance)*reveal;
      const itemWidth=cardWidth(i), itemHeight=referenceMotion?geometry[i].h:h;
      b.style.width=itemWidth+'px';b.style.height=itemHeight+'px';
      if(study)b.style.transform='translate(-50%,-50%) matrix3d('+p.horizontal+',0,'+p.dz+',0,0,1,0,0,0,0,1,0,'+x+',0,'+p.z+',1)';
      else b.style.transform='translate(-50%,-50%) translate3d('+x+'px,0,'+p.z+'px) rotateY('+p.yaw+'rad)';
      if(paintStrip && (Math.abs(x)>(width+itemWidth)/2+32 ||
        strip.draw(i,x,itemWidth,itemHeight,h*1.06,focal,surfaceHeight,faceWidth,edgeLift,1+(saturation-1)*remaining,
          1+(contrast-1)*remaining,1-(tone===tones.soft?.055*remaining:0),remaining,dim,tone.sepia*remaining))){
        if(!b.hasAttribute('data-meshed'))b.setAttribute('data-meshed','');
        return;
      }
      // Bypass the filter compositor at rest on the original photograph.
      b.toggleAttribute('data-original-color',remaining===0 && dim===0);
      b.style.setProperty('--dim',dim);
      b.style.setProperty('--brightness', 1 - (tone === tones.soft ? .055 * remaining : 0));
      b.style.setProperty('--sat',1+(saturation-1)*remaining);
      b.style.setProperty('--contrast',1+(contrast-1)*remaining);
      b.style.setProperty('--sepia',tone.sepia*remaining);
      b.style.setProperty('--letter-size',(h*1.06)+'px');
      const img=images[i], f=frames[i];
      const drawSurface=(source,uv)=>paintMesh && mesh.draw(source,x,itemWidth,itemHeight,uv,surfaceHeight,focal,faceWidth,edgeLift,
        1+(saturation-1)*remaining,1+(contrast-1)*remaining,1-(tone===tones.soft?.055*remaining:0),dim,tone.sepia*remaining,remaining);
      if(Math.abs(x)>(width+itemWidth)/2+32){b.removeAttribute('data-meshed');return;}

      if(!img||!img.naturalWidth){
        let drawn=false;
        if(paintMesh && !img){
          const size=2*h*1.06, u=itemWidth/size, v=itemHeight/size;
          drawn=drawSurface(plateFor(f),[.5-u/2,.5-v/2,u,v]);
        }
        b.toggleAttribute('data-meshed',drawn);return;
      }
      const [l,t,cw,ch]=f.crop||[0,0,1,1], [fx,fy]=f.focus||[.5,.5];
      const scale=Math.max((aperture?(apertureWidth||full):itemWidth)/(img.naturalWidth*cw),itemHeight/(img.naturalHeight*ch));
      const iw=img.naturalWidth*scale, ih=img.naturalHeight*scale;
      const sx=fx;
      const left=aperture?-l*iw-(iw*cw-(apertureWidth||full))*sx-((apertureWidth||full)-itemWidth)/2:-l*iw-(iw*cw-itemWidth)*sx, top=-t*ih-(ih*ch-itemHeight)*fy;
      if(study){
        // Size the decoded photo for the largest aperture once per viewport.
        // Reveal the same texture through each moving frame without re-rasterizing it at every width.
        const rasterScale=Math.max(small()?mobileH()/(img.naturalHeight*ch):0,full/(img.naturalWidth*cw),full*451.5/790.5/(img.naturalHeight*ch));
        if(img.rasterScale!==rasterScale){
          img.rasterScale=rasterScale;
          img.style.width=img.naturalWidth*rasterScale+'px';
          img.style.height=img.naturalHeight*rasterScale+'px';
        }
        img.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+scale/rasterScale+')';
      }else Object.assign(img.style,{width:iw+'px',height:ih+'px',left:left+'px',top:top+'px'});
      b.toggleAttribute('data-meshed',!!drawSurface(img,[-left/iw,-top/ih,itemWidth/iw,itemHeight/ih]));
      painters[i]?.draw(itemWidth,itemHeight,[-left/iw,-top/ih,itemWidth/iw,itemHeight/ih],surfaceMotion);

    });
    if(paintStrip)strip.end();
    if(motionTrace && motionTrace.frames.length<12000){
      const rect=stage.getBoundingClientRect();
      const mid=Math.round(camera), half=2;
      const samples=[];
      for(let i=Math.max(0,mid-half);i<=Math.min(max,mid+half);i++){
        const x=centre(i),itemWidth=cardWidth(i),model=pose(x,itemWidth),itemHeight=referenceMotion?geometry[i].h:h;
        const corner=(dx,dy)=>{
          const [cx,cy]=project(x,model,dx,dy);
          return [rect.left+width/2+cx,rect.top+height/2+cy];
        };
        samples.push({index:i,anchor:i-camera,x,light:light[i],width:itemWidth,height:itemHeight,z:model.z,yaw:model.yaw,
          corners:[corner(-itemWidth/2,-itemHeight/2),corner(itemWidth/2,-itemHeight/2),
                   corner(itemWidth/2,itemHeight/2),corner(-itemWidth/2,itemHeight/2)]});
      }
      motionTrace.frames.push({t:performance.now(),position:pos,target,velocity:speed,
        expansion:zoom,apertureIndex,apertureWeights:aperture?[...apertureWeights]:null,positionVelocity,globalDepth:depth,turn,localDeformation:surfaceMotion,samples});
    }
    if(!open && !pinch && !curtainHome && (!browsing||study&&!gesture) && zoom===0 && viewer.open)leaveViewer(true);
    if(meterMoving||photoTurn!==0||geometryMoving||pos!==target||positionVelocity!==0||zoom!==end||fading||depth!==0||surfaceMotion!==0||aperturePulse!==0||travelDirection!==0||(aperture&&apertureWeights.some((v,i)=>v!==(open&&i===apertureIndex?1:0))))schedule();else last=0;
  }
  function measure(){
    frameHeight=window.innerHeight;
    const previousWidth=width,previousHeight=height;
    width=stage.clientWidth;height=stage.clientHeight;
    if(width!==previousWidth||height!==previousHeight)warmCompact?.();
    track.style.perspective=cameraDistance()+'px';schedule();
  }
  root.hidden=false;
  // A file: document has an opaque origin in Chromium. Its photographs
  // cannot be uploaded to WebGL. Keep the projected DOM panels in that mode.
  if(spatial && location.protocol!=='file:'){
    // Warm one source per idle turn as the gallery approaches the viewport.
    // A visitor who reaches it immediately can already interact with the DOM strip.
    const idle=window.requestIdleCallback?.bind(window) || (callback=>setTimeout(callback,32));
    const near=new IntersectionObserver(entries=>{
      if(!entries[0].isIntersecting)return;
      near.disconnect();
      let pending=[];
      function refill(){
        const running=pending.length>0;
        pending=[...frames.keys()].sort((a,b)=>Math.abs(a-pos)-Math.abs(b-pos));
        if(!running)idle(prepare,{timeout:120});
      }
      function prepare(){
        if(reduced.matches){pending=[];return;}
        if(document.hidden||!pending.length||!width||!height){pending=[];return;}
        if(gesture||pinch||depth>.001||zoom>0&&zoom<1||
            document.documentElement.classList.contains('route-changing')||
            performance.now()<lakeHoldUntil){
          setTimeout(()=>idle(prepare),140);return;
        }
        const index=pending.shift(), img=images[index];
        function warm(){
          const letter=small()?compactHeight()*1.06:Math.max(140,Math.min(width*(width<640?.175:277.5/1440),height*.73))*1.06;
          if(strip===undefined)strip=query.has('tones')?null:window.createCompactStrip?.(stage,frames,images)||null;
          if(width && height)strip?.prepare(index,sizes().slice,compactHeight(),letter);
          if(!small()&&mesh===undefined)mesh=window.createJournalMesh?.(stage,schedule)||null;
          mesh?.prepare(img||plateFor(frames[index]));
        }
        if(!img||(img.complete&&img.naturalWidth))warm();
        else img.addEventListener('load',()=>idle(warm),{once:true});
        if(pending.length)idle(prepare,{timeout:180});
      }
      warmCompact=refill;refill();
    },{rootMargin:'100% 0px'});
    near.observe(root);
    reduced.addEventListener('change',()=>{if(!reduced.matches){if(warmCompact)warmCompact();else near.observe(root);}});
  }
  const observer=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible)measure();
    else {cancelAnimationFrame(raf);raf=0;last=0;}
  });
  observer.observe(root);
  new ResizeObserver(measure).observe(stage);
  function toggle(){if(open)fold();else expand(Math.round(target));}

  window.addEventListener('resize',sizeViewer);
  portrait.addEventListener('change',()=>{
    gesture=null;pinch=null;touchCoasting=false;
    swipeLag=swell=depth=positionVelocity=0;
    pos=target=limit(Math.round(target));
    geometry.fill(null);
    layoutTitles();
    delete titles.dataset.language;
    selection=-1;
    sizeViewer();measure();caption(pos);
    if(viewer.open){
      requestAnimationFrame(()=>{
        if(!viewer.open)return;
        const box=slot.getBoundingClientRect();
        const y=box.top+scrollY+(box.height-frameHeight)/2;
        if(window.siteScroll)window.siteScroll.scrollTo(y,{immediate:true,force:true});
        else window.scrollTo({top:y,behavior:'instant'});
        sizeViewer();
      });
    }
  });
  closeButton.addEventListener('click',fold);
  viewer.addEventListener('cancel',e=>{e.preventDefault();fold();});
  root.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      const next=limit(Math.round(target)+(e.key==='ArrowRight'?1:-1));
      pick(next);
      if(marks.contains(e.target))ticks[next].focus({preventScroll:true});
    }
    else if(e.key==='Escape'&&viewer.open){e.preventDefault();fold();}
    else if(e.target===stage&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toggle();}
    else if(e.target===stage&&(e.key==='Home'||e.key==='End')){e.preventDefault();pick(e.key==='Home'?0:max);}
  });
  stage.addEventListener('pointerdown',e=>{
    if(pinch||!e.isPrimary||e.button!==0)return;
    draggedPointer=false;
    // Input takes control at the painted position without discarding velocity.
    if(!study)target=pos;
    clearTimeout(wheelTimer);gesture={id:e.pointerId,x:e.clientX,y:e.clientY,from:pos,origin:e.clientX-stage.getBoundingClientRect().left-width/2,px:e.clientX,time:e.timeStamp,speed:0,pull:0,drag:false,touch:study&&(e.pointerType==='touch'||(!portrait.matches&&touchLayout()))};
  });
  function movePointer(e){
    if(e.pointerType==='mouse'||e.pointerType==='pen'){
      // Coalesce high-frequency pointer samples before measuring the hit area.
      pendingPoint={x:e.clientX,y:e.clientY};
      schedule();
    }
    const g=gesture;if(!g||e.pointerId!==g.id)return;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.drag){
      if((g.touch||small())&&open){
        if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){draggedPointer=true;gesture=null;return;}
        if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy))return;
        g.expandedIndex=referenceIndex;
      }
      if(Math.abs(dx)<(g.touch?3:5)){
        // Move the compact strip immediately. Pointer capture and click
        // suppression still wait for an intentional drag.
        if(spatial&&!open&&!g.touch&&Math.abs(dx)>=Math.abs(dy)){
          target=limit(target+(g.px-e.clientX)*1.2/sizes().compact);
          g.px=e.clientX;schedule();
        }
        return;
      }
      if(Math.abs(dx)<Math.abs(dy)){gesture=null;return;}
      g.drag=true;draggedPointer=true;g.from=pos;g.pitch=sizes().compact;
      if(g.touch||small()){if(g.expandedIndex===undefined)target=pos;touchCoasting=false;}
      else if(study&&!spatial)g.px=e.clientX;
      if(open&&g.expandedIndex===undefined){ browsing=true;open=false;g.from=pos; }
      stage.setPointerCapture(e.pointerId);stage.classList.add('dragging');
    }
    if(g.expandedIndex!==undefined){
      const direction=-Math.sign(dx);
      const atEdge=limit(g.expandedIndex+direction)===g.expandedIndex;
      g.expandedOffset=clamp(dx*(atEdge?.24:1),-width*.48,width*.48);
      schedule();
      return;
    }
    const effectivePitch=g.touch||small()?g.pitch*(small()?1.30:1):g.pitch+(sizes().pitch-g.pitch)*zoom;
    target=limit(target+(g.px-e.clientX)*(study?1.2:1)/effectivePitch);
    const dt=Math.max(1,e.timeStamp-g.time);
    g.pull=clamp(g.pull*Math.exp(-dt/225)+(g.px-e.clientX)/75,-1,1);
    g.speed+=((g.px-e.clientX)/dt/effectivePitch-g.speed)*(1-Math.exp(-dt/40));
    g.px=e.clientX;g.time=e.timeStamp;schedule();
  }
  stage.addEventListener('pointermove',movePointer);
  function release(e){
    if(e.type==='lostpointercapture' && (e.target!==stage || (study&&(e.buttons&1))))return;
    const g=gesture;if(!g||e.pointerId!==g.id)return;
    gesture=null;stage.classList.remove('dragging');
    if(g.drag){
      schedule();
      if(g.expandedIndex!==undefined){
        const dx=e.clientX-g.x;
        const step=e.type==='pointerup'&&Math.abs(dx)>=clamp(width*.10,26,52)?-Math.sign(dx):0;
        pick(g.expandedIndex+step);
      }else{
        const coast=e.type==='pointerup' && !reduced.matches ? clamp(g.speed*175*Math.exp(-Math.max(0,e.timeStamp-g.time)/65),-3.5,3.5):0;
        if(g.touch||small()){
          touchCoasting=true;
          pick(target+(small()?.91*Math.tanh(coast*.36):1.44*Math.tanh(coast*.33)));
        }else if(study)schedule();else pick(Math.round(target+coast));
      }
      if(stage.hasPointerCapture(g.id))stage.releasePointerCapture(g.id);
    }else if(!study&&e.type!=='pointerup')pick(Math.round(target));
  }
  if(study){
    // On desktop Chromium capture may be lost while the primary button is still down.
    // Continue the same drag outside the stage until an actual release or cancellation.
    window.addEventListener('pointermove',e=>{
      if(gesture && !stage.contains(e.target))movePointer(e);
    });
    for(const type of ['pointerup','pointercancel'])window.addEventListener(type,release);
    window.addEventListener('blur',()=>{if(gesture)release({type:'pointercancel',pointerId:gesture.id});});
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,release);
  stage.addEventListener('pointerleave',e=>{pointer=pendingPoint=null;schedule();if(gesture&&!gesture.drag)release(e);});
  if(study){
    const stageTouches=e=>Array.from(e.touches).filter(touch=>stage.contains(touch.target));
    const span=touches=>Math.hypot(touches[1].clientX-touches[0].clientX,touches[1].clientY-touches[0].clientY);
    stage.addEventListener('touchstart',e=>{
      const touches=stageTouches(e);
      if(touches.length<2)return;
      e.preventDefault();
      if(pinch)return;
      if(gesture)release({type:'pointercancel',pointerId:gesture.id});
      pointer=pendingPoint=null;draggedPointer=true;touchCoasting=false;
      target=pos;
      if(!open)referenceIndex=apertureIndex=Math.round(pos);
      pinch={span:Math.max(1,span(touches)),start:zoom,progress:zoom,wasOpen:open};
      schedule();
    },{passive:false});
    stage.addEventListener('touchmove',e=>{
      if(!pinch)return;
      const touches=stageTouches(e);
      if(touches.length<2)return;
      e.preventDefault();
      pinch.progress=clamp(pinch.start+Math.log(span(touches)/pinch.span)/.43,0,1);
      schedule();
    },{passive:false});
    function finishPinch(e){
      if(!pinch||e.type!=='touchcancel'&&stageTouches(e).length>=2)return;
      const {progress,wasOpen}=pinch;
      pinch=null;
      if(e.type!=='touchcancel'){
        if(!wasOpen&&progress>.20)expand(referenceIndex);
        else if(wasOpen&&progress<.79)fold();
      }
      schedule();
    }
    stage.addEventListener('touchend',finishPinch);
    stage.addEventListener('touchcancel',finishPinch);
  }
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey){
      if(!study||e.metaKey||gesture||!e.deltaY)return;
      // Chromium reports a touchpad pinch as a wheel event with Ctrl set.
      e.preventDefault();e.stopPropagation();
      if(e.timeStamp-wheelPinchTime>200){wheelPinch=0;wheelPinchHandled=false;}
      wheelPinchTime=e.timeStamp;
      if(wheelPinchHandled)return;
      wheelPinch+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
      if(!open&&wheelPinch < -12){expand(Math.round(target));wheelPinchHandled=true;}
      else if(open&&wheelPinch > 12){fold();wheelPinchHandled=true;}
      return;
    }
    if(gesture||pinch)return;
    touchCoasting=false;
    const units=e.deltaMode===1?16:e.deltaMode===2?width:1;
    const compactSwipe=spatial&&!open;
    // Compare both axes in the device's wheel units. Equal diagonal input
    // follows its horizontal component, including on the way back.
    const dx=compactSwipe?(-e.wheelDeltaX||e.deltaX*units):e.deltaX*units;
    const dy=compactSwipe?(-e.wheelDeltaY||e.deltaY*units):e.deltaY*units;
    const horizontal=compactSwipe?Math.abs(dx)>=Math.abs(dy):Math.abs(dx)>Math.abs(dy);
    if(!horizontal&&!e.shiftKey&&!open&&!e.target.closest('.fn-frame')){
      if(!study||!geometry[0])return;
      const band=stage.getBoundingClientRect();
      if(Math.abs(e.clientY-band.top-band.height/2)>geometry[0].h/2)return;
    }
    if(!study&&open){browsing=true;open=false;}
    const delta=horizontal?dx:dy;
    if(!delta||(!open&&((target<=.001&&delta<0)||(target>=max-.001&&delta>0))))return;
    const wasOpen=open;
    if(open){browsing=true;open=false;}
    e.preventDefault();e.stopPropagation();
    // The first wheel input on a large image closes it about its current centre.
    if(spatial&&!wasOpen){
      // Match the physical wheel units the browser supplies. Precision devices
      // and line-mode wheels use different units.
      const native=horizontal?e.wheelDeltaX:e.wheelDeltaY;
      const travel=e.deltaMode===1&&!native?delta/16*.75:delta*.556;
      pick(target+travel/sizes().compact);
    }else if(study&&!wasOpen){
      const compact=sizes().compact;
      // Bound outstanding travel, not each tiny event. Input subdivision must
      // not amplify a gesture, and the OS momentum tail must decay with delta.
      const advance=delta*compactMotion.wheelGain/compact;
      const lead=width*.24/compact;
      pick(clamp(target+advance,pos-lead,pos+lead));
    }
    else if(!study)pick(target+delta/(horizontal?Math.max(sizes().pitch,80):170));
    else schedule();
    clearTimeout(wheelTimer);if(!study)wheelTimer=setTimeout(()=>pick(Math.round(target)),145);
  },{passive:false});
  document.addEventListener('site-route-start',()=>{
    clearTimeout(wheelTimer);pointer=pendingPoint=null;pinch=null;touchCoasting=false;
    if(viewer.open){
      if(study){
        // A modal is in the browser's top layer. Carry the route curtain above it until cover.
        const curtain=document.querySelector('.transition');
        curtainHome=document.createComment('route curtain');
        curtain.replaceWith(curtainHome);
        viewer.append(curtain);
      }else leaveViewer(false);
    }
    if(gesture && stage.hasPointerCapture(gesture.id))stage.releasePointerCapture(gesture.id);
    gesture=null;stage.classList.remove('dragging');
  });
  // Keep the displayed frame intact until the curtain covers it.
  document.addEventListener('site-route-covered',()=>{
    if(study){
      if(curtainHome){curtainHome.replaceWith(viewer.querySelector('.transition'));curtainHome=null;}
      if(viewer.open)leaveViewer(false);
      geometry.fill(null);titleDestination=-1;
    }
    displayedTheme=null;depth=0;swipeLag=swell=0;photoTurn=flow.photo(0,0,false);surfaceMotion=0;travelDirection=0;aperturePulse=0;open=false;browsing=false;zoom=0;
    pos=target=limit(Math.round(target));positionVelocity=0;light.fill(0);schedule();
  });
  document.addEventListener('site-language-change',()=>{caption(limit(Math.round(pos)));schedule();});
  reduced.addEventListener('change',schedule);
  
  // Enter through the lake image already on Home. Draw the final aperture once
  // before capture. The normal gallery owns every frame after the handoff.
  let lakeSnap=false;
  if(study)root.setAttribute('data-lake-ready','');
  root.addEventListener('journal-open-lake',event=>{
    if(!study || viewer.open || document.querySelector('#page-about').hidden)return;
    const choice=event.detail?.frame-1;
    const i=Number.isInteger(choice)&&frames[choice] ? choice : frames.findIndex(f=>f.src===lake);
    if (i<0)return;
    lakeHoldUntil=performance.now()+1850;
    pos=target=apertureIndex=referenceIndex=dial=lastCamera=i;
    titleDirection=1;titleDestination=-1;
    geometry.fill(null);light.fill(0);light[i]=1;
    for(const title of titleLayers)if(title){
      title.motion=null;title.layer.style.visibility='hidden';
    }
    displayedTheme=null;
    browsing=touchCoasting=false;
    pointer=pendingPoint=pinch=gesture=null;
    depth=positionVelocity=swipeLag=swell=surfaceMotion=photoTurn=0;
    zoom=1;
    root.style.setProperty('--compact-weight','0');
    root.style.setProperty('--aperture-y','0px');
    measure();expand(i);
    lakeSnap=true;
    try{
      cancelAnimationFrame(raf);raf=0;last=0;draw(performance.now());
    }finally{lakeSnap=false;}
  });
  viewer.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&viewer.open&&open&&!e.defaultPrevented){e.preventDefault();fold();}
  });

  // A review link can land directly on this section once the About entrance finishes.
  if(new URLSearchParams(location.search).get('section')==='journal' && location.hash==='#about'){
    const arrival=new MutationObserver(reveal);
    function reveal(){
      if(location.hash!=='#about'){arrival.disconnect();return;}
      if(!document.body.classList.contains('intro-complete'))return;
      arrival.disconnect();
      requestAnimationFrame(()=>{
        if(location.hash!=='#about')return;
        const y=root.getBoundingClientRect().top+window.scrollY-Math.max(0,(frameHeight-root.clientHeight)/2);
        if(window.siteScroll)window.siteScroll.scrollTo(y,{immediate:true,force:true});
        else window.scrollTo({top:y,behavior:'instant'});
        if(study&&query.get('view')==='photo')requestAnimationFrame(()=>expand(Math.round(target)));
      });
    }
    arrival.observe(document.body,{attributes:true,attributeFilter:['class']});reveal();
  }
  caption(Math.round(pos));
})();
