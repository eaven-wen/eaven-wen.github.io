// The lake at the bottom of Home is the same exposure as Photography in About.
// Animate one uncropped image inside a moving mask, in image space. This keeps
// a face and the edge of the boat aligned even between unlike aspect ratios.
(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const html=document.documentElement;
  const home=$('#page-home .image-section'), surface=home?.querySelector('.image-surface');
  const photo=surface?.querySelector('img'), journal=$('#fieldnotes'), viewer=$('.fn-viewer');
  if(!photo||!journal?.hasAttribute('data-lake-ready')||!document.querySelector('.fn-frame img'))return;
  const target=[...journal.querySelectorAll('.fn-frame img')].find(img=>img.src.includes('lake-boat-original'));
  if(!target)return;
  const frame=target.closest('.fn-frame');
  frame.classList.add('lake-focus');
  const index=[...journal.querySelectorAll('.fn-frame')].indexOf(frame)+1;
  const link=document.createElement('a');
  link.className='lake-link';
  link.href='?section=journal&frame='+index+'&view=photo#about';
  link.innerHTML='<span><span class="lake-label"></span><svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 20 20 4M5 4h15v15"/></svg></span>';
  surface.append(link);
  const localize=()=>{
    const zh=html.lang==='zh';
    link.querySelector('.lake-label').textContent=zh?'摄影':'Photography';
    link.setAttribute('aria-label',zh?'打开画廊中的湖边照片':'Open lakeside photograph in the gallery');
  };
  document.addEventListener('site-language-change',localize);
  localize();
  // If the same photograph has already been decoded on Home, hand it to the
  // film. A visit to About on its own continues to use the existing sources.
  function warm(){
    if(!photo.currentSrc||!photo.naturalWidth||viewer.open)return;
    if(!target.naturalWidth||target.currentSrc!==photo.currentSrc && target.naturalWidth<photo.naturalWidth){
      target.src=photo.currentSrc;target.loading='eager';target.decode().catch(()=>{});
    }
  }
  photo.addEventListener('load',warm);
  link.addEventListener('pointerenter',warm);
  link.addEventListener('focus',warm);
  if(photo.complete)warm();
  let direction=0, movie=null, dimensions=null;
  const marks=journal.querySelector('.fn-marks');
  const selectedFrame=()=>Array.from(marks.children).indexOf(marks.querySelector('[aria-current=true]'))+1;
  const resumeFrame=()=>positions.get(history.state?.visit)?.journalFrame || index;
  document.addEventListener('site-save-position',e=>{
    if(current==='home' && history.state?.lake)anchorPicture(e.detail,link,home);
    if(current==='about' && viewer.open)e.detail.journalFrame=selectedFrame();
  });
  link.addEventListener('click',event=>{
    if(event.metaKey||event.shiftKey||event.altKey||event.ctrlKey||event.button!==0)return;
    event.preventDefault();
    if(transitioning||current!=='home'||document.querySelector('dialog[open]'))return;
    warm();
    history.pushState({name:'about',entry:null,visit:newVisit(),language:html.lang,lake:true},'','#about');
    navigate('about');
  });
  document.addEventListener('journal-fold',()=>{
    if(history.state?.lake){
      const {lake,...state}=history.state;
      history.replaceState(state,'');
    }
  });
  // Use pixels in the displayed source, not in the large original.
  function homePose(){
    const r=surface.getBoundingClientRect(),box=home.getBoundingClientRect();
    const h=box.height,scale=Math.max(r.width/dimensions.w,r.height/dimensions.h);
    const extra=/Q\s*[\d.]+[, ]+([\d.]+)/i.exec(getComputedStyle(surface).clipPath);
    const x=r.left+(r.width-dimensions.w*scale)*.5;
    const y=r.top+(r.height-dimensions.h*scale)*.55;
    return {x,y,scale,left:r.left,top:r.top,w:r.width,h,bend:extra?Math.max(0,Number(extra[1])-h):0};
  }
  function journalPose(){
    const r=target.getBoundingClientRect(),paper=frame.getBoundingClientRect();
    return {x:r.x,y:r.y,scale:r.width/dimensions.w,left:paper.x,top:paper.y,w:paper.width,h:paper.height,bend:0};
  }
  function pose(prefix,model){
    const {x,y,scale,w,h,left,top,bend}=model;
    if(!Number.isFinite(scale)||!(scale>0 && w>0 && h>0))return false;
    const a=(left-x)/scale,b=(top-y)/scale,c=a+w/scale,d=b+h/scale;
    const curve='path("M '+a+' '+b+' H '+c+' V '+d+' Q '+(a+c)/2+' '+(d+bend/scale)+' '+a+' '+d+' Z")';
    html.style.setProperty('--lake-'+prefix+'-shape',curve);
    html.style.setProperty('--lake-'+prefix+'-matrix','translate3d('+x+'px,'+y+'px,0) scale('+scale+')');
    return true;
  }
  function finish(){
    html.classList.remove('lake-cross','lake-back');
    for(const key of ['from-shape','to-shape','from-matrix','to-matrix','url','width','height'])html.style.removeProperty('--lake-'+key);
    direction=0;movie=dimensions=null;
  }
  function prepare(from,to){
    finish();
    // Only share the mask if the two ends really show the same exposure.
    const outward=from==='home' && to==='about' && history.state?.lake && resumeFrame()===index;
    const returning=from==='about' && to==='home' && positions.get(history.state?.visit)?.source===link &&
      viewer.open && selectedFrame()===index;
    if((!outward&&!returning)||!photo.naturalWidth||!target.naturalWidth)return;
    direction=outward?1:-1;
    const width=Math.min(2048,photo.naturalWidth);
    dimensions={w:width,h:width*photo.naturalHeight/photo.naturalWidth};
    html.style.setProperty('--lake-width',width+'px');
    html.style.setProperty('--lake-height',dimensions.h+'px');
    html.style.setProperty('--lake-url','url("'+photo.currentSrc+'")');
    if(!pose('from',outward?homePose():journalPose())){finish();return;}
    html.classList.add('lake-cross');
    html.classList.toggle('lake-back',!outward);
  }
  function arrive(route){
    if(route==='about' && history.state?.lake){
      const r=$('.fn-slot').getBoundingClientRect();
      const y=scrollY+r.top+(r.height-innerHeight)/2;
      if(window.siteScroll){
        window.siteScroll.resize();
        window.siteScroll.scrollTo(y,{immediate:true,force:true});
      }else window.scrollTo({top:y,behavior:'instant'});
      journal.dispatchEvent(new CustomEvent('journal-open-lake',{detail:{frame:resumeFrame()}}));
      if(direction>0 && (!viewer.open||!pose('to',journalPose())))finish();
      return;
    }
    if(direction<0 && route==='home'){
      const r=home.getBoundingClientRect();
      if(r.bottom<=0||r.top>=innerHeight||!pose('to',homePose()))finish();
    }else if(direction)finish();
  }
  function interrupt(){
    if(movie)movie.skipTransition();
  }
  window.addEventListener('resize',interrupt);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();});
  document.addEventListener('keydown',e=>{if(movie && ['Escape','ArrowRight','ArrowLeft'].includes(e.key))interrupt();},true);
  window.lakePassage={prepare,arrive,finish,watch:transition=>{if(direction)movie=transition;}};
})();
