/* eslint-disable */
/** Landing interactions from the v27 prototype. */
export function mountLandingPage(root) {
  if (!root) return function () {};
  'use strict';
  const life = new AbortController();
  const observers = [];
  function on(target, type, handler, options) {
    if (!target) return;
    if (options === true) {
      target.addEventListener(type, handler, { capture: true, signal: life.signal });
      return;
    }
    target.addEventListener(type, handler, options ? { ...options, signal: life.signal } : { signal: life.signal });
  }
  const one = (sel, within = root) => within.querySelector(sel);
  const all = (sel, within = root) => [...within.querySelectorAll(sel)];
  const menu = one('#mobile-menu'), toggle = one('.menu-toggle');
  if (!menu || !toggle) return function () {};
  function menuOpen(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  toggle.onclick = () => menuOpen(menu.hidden);
  menu.onclick = () => menuOpen(false);
  on(document, 'keydown', event => {
    if (!menu.hidden && event.key === 'Escape') {menuOpen(false); toggle.focus();}
  });
  on(document, 'click', e => { if (!e.target.closest('.mast') && !menu.hidden) menuOpen(false); });
  on(document, 'focusin', e => { if (!e.target.closest('.mast') && !menu.hidden) menuOpen(false); });
  // Claim the pointer only after horizontal intent. In particular, a touch
  // starts with implicit capture on the button or picture inside the slider.
  function horizontalDrag(surface, {start, update, end}) {
    let point=null, blockClick=false;
    on(surface, 'pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || point)return;
      blockClick=false;
      const p={id:e.pointerId,kind:e.pointerType,x:e.clientX,y:e.clientY,
        from:e.clientX,time:e.timeStamp,dx:0,speed:0,moved:false};
      if(start(p,e)!==false)point=p;
    });
    function track(e,up=false){
      const p=point;
      if(!p || e.pointerId!==p.id || p.vertical)return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      if(!p.moved){
        if(Math.max(Math.abs(dx),Math.abs(dy)) < (p.kind==='touch'?9:5))return;
        blockClick=true;
        if(Math.abs(dy)>Math.abs(dx)){p.vertical=true;return}
        p.moved=true;
        surface.classList.add('dragging');
        if(!up && e.buttons)surface.setPointerCapture?.(p.id);
      }
      const dt=e.timeStamp-p.time;
      if(dt>0 && (e.clientX!==p.from || dt>85)){
        p.speed=(e.clientX-p.from)/dt;
        p.from=e.clientX;p.time=e.timeStamp;
      }
      if(p.dx!==dx){p.dx=dx;update(p)}
    }
    function finish(e,cancelled){
      if(!point || (e.pointerId!=null && e.pointerId!==point.id))return;
      if(!cancelled)track(e,true);
      const p=point;point=null;
      if(cancelled)blockClick=true;
      surface.classList.remove('dragging');
      end(p,e,cancelled);
    }
    on(window, 'pointermove',e=>track(e),{passive:true});
    on(window, 'pointerup',e=>finish(e,false));
    on(window, 'pointercancel',e=>finish(e,true));
    on(window, 'blur',e=>finish(e,true));
    on(surface, 'lostpointercapture',e=>{
      // Ignore a child's capture loss when the drag transfers to the surface.
      if(e.target===surface)finish(e,true);
    });
    on(surface, 'dragstart',e=>e.preventDefault());
    on(surface, 'click',e=>{
      if(blockClick && e.detail){e.preventDefault();e.stopImmediatePropagation()}
    },true);
  }
  // Horizontal distance is kept in fractional CSS pixels. Recycle a folder
  // outside the window, keeping each of the six reader buttons unique.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rail = one('.rail'), viewport = one('.rail-view'), originals = all('.file',rail);
  const reader = { open: false };
  if (!rail || !viewport) return function () { life.abort(); };
  // Animate local navigation and the discrete ticks of a mouse wheel.
  // Touch, precision scrolling, horizontal gestures and the course reader stay native.
  const doc = document.documentElement;
  let glide = 0, wheelTarget = null, lastWheel = 0, fineUntil = 0;
  const clampY = y => Math.max(0,Math.min(y,doc.scrollHeight-doc.clientHeight));
  const scrollYTo = y => window.scrollTo({top:y,behavior:'instant'});
  function stopGlide(){
    if(glide)cancelAnimationFrame(glide);
    glide=0;wheelTarget=null;
  }
  for(const event of ['pointerdown','touchstart','pagehide','popstate']){
    on(window, event,stopGlide,{passive:true});
  }
  // Mobile browser chrome changes the height as the page moves.
  let viewportWidth=window.innerWidth;
  on(window, 'resize',()=>{
    if(window.innerWidth!==viewportWidth){viewportWidth=window.innerWidth;stopGlide()}
  },{passive:true});
  on(document, 'keydown',e=>{
    if(['ArrowUp','ArrowDown','Home','End','PageUp','PageDown',' ','Escape','Tab'].includes(e.key))stopGlide();
  });
  on(reduced, 'change',stopGlide);
  on(document, 'visibilitychange',stopGlide);
  on(document, 'click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(!link||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||
       link.hasAttribute('download')||reader.open||reduced.matches)return;
    const hash=link.getAttribute('href'),target=document.getElementById(hash.slice(1));
    if(!target||hash==='#main')return;
    stopGlide();
    const start=window.scrollY;
    const padding=parseFloat(getComputedStyle(doc).scrollPaddingTop)||0;
    const margin=parseFloat(getComputedStyle(target).scrollMarginTop)||0;
    const end=hash==='#top'?0:clampY(start+target.getBoundingClientRect().top-padding-margin);
    try{if(location.hash!==hash)history.pushState(null,'',hash)}catch{return}
    e.preventDefault();
    const distance=end-start, duration=Math.min(940,340+Math.sqrt(Math.abs(distance))*10);
    const began=performance.now();
    function travel(now){
      const t=Math.min(1,Math.max(0,(now-began)/duration));
      // Quintic ease-in-out has zero velocity and acceleration at both ends.
      scrollYTo(start+distance*t*t*t*(t*(t*6-15)+10));
      if(t<1){glide=requestAnimationFrame(travel);return}
      glide=0;
      if(!e.detail){
        const heading=target.querySelector('h1,h2')||target;
        const temporary=!heading.hasAttribute('tabindex');
        if(temporary)heading.tabIndex=-1;
        heading.focus({preventScroll:true});
        if(temporary)heading.addEventListener('blur',()=>heading.removeAttribute('tabindex'),{once:true});
      }
    }
    if(Math.abs(distance)<2)travel(began+duration);
    else glide=requestAnimationFrame(travel);
  });
  function easeWheel(now){
    if(reader.open||document.hidden){stopGlide();return}
    wheelTarget=clampY(wheelTarget);
    const delta=wheelTarget-window.scrollY;
    const dt=Math.min(55,Math.max(4,now-lastWheel));
    lastWheel=now;
    if(Math.abs(delta)<1.25){scrollYTo(wheelTarget);glide=0;wheelTarget=null;return}
    const amount=Math.max(1,Math.abs(delta)*(1-Math.exp(-dt/82)));
    scrollYTo(window.scrollY+Math.sign(delta)*amount);
    glide=requestAnimationFrame(easeWheel);
  }
  on(window, 'wheel',e=>{
    if(e.defaultPrevented||!e.cancelable||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.deltaX||
       !e.deltaY||reduced.matches||reader.open||!menu.hidden){
      stopGlide();return;
    }
    const now=performance.now(),step=Math.abs(e.deltaY);
    // Leave pixel streams and their built-in deceleration alone.
    if(!e.deltaMode && (step<80 || (step%100!==0 && step%120!==0))){
      fineUntil=now+180;stopGlide();return;
    }
    if(now<fineUntil){stopGlide();return}
    const y=window.scrollY;
    const delta=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?doc.clientHeight:1);
    if(wheelTarget===null || delta*(wheelTarget-y)<0)stopGlide();
    const next=clampY((wheelTarget??y)+delta);
    if(next===y){stopGlide();return}
    e.preventDefault();
    wheelTarget=next;
    if(!glide){lastWheel=now-8;glide=requestAnimationFrame(easeWheel)}
  },{passive:false});


  const loop = (n,m) => ((n % m) + m) % m;
  const railSpeed = 28; // CSS pixels per second, moving to the right
  let cards = originals.slice(), stride = 0, period = 0, width = 0, inset = 0;
  let phase = 0, railFrame = 0, lastTime = 0, inSight = false;
  let over = false, keyboard = false, drag = null, pointerReader = false;
  let hold = 0, focusTarget = null, focusAt = 0, startPhase = 0;
  const cardX = i => loop(phase + inset + i * stride + stride,period) - stride;
  function paint() {
    phase=loop(phase,period);
    for (let i=0;i<cards.length;i++) {
      const x=cardX(i);
      cards[i].style.transform='translate3d('+(x-inset-i*stride).toFixed(3)+'px,0,0)';
    }
  }
  function measure(){
    const oldStride=stride,oldInset=inset;
    width=viewport.clientWidth;
    const gap=parseFloat(getComputedStyle(rail).columnGap);
    stride=originals[0].getBoundingClientRect().width+gap;
    if(!stride)return;
    inset=parseFloat(getComputedStyle(rail).paddingLeft);
    if(oldStride) phase=(phase+oldInset)*stride/oldStride-inset;
    const sets=Math.max(1,Math.ceil((width+stride+80)/(stride*originals.length)));
    // A second, non-focusable set is needed only on ultra-wide displays.
    while(cards.length>sets*originals.length)cards.pop().remove();
    while(cards.length<sets*originals.length){
      const duplicate=originals[cards.length%originals.length].cloneNode(true);
      duplicate.removeAttribute('id');
      duplicate.setAttribute('aria-hidden','true');
      one('button',duplicate).tabIndex=-1;
      rail.appendChild(duplicate);cards.push(duplicate);
    }
    period=cards.length*stride;
    focusTarget=null;paint();
  }
  function animateRail(t){
    railFrame=0;
    const dt=lastTime?Math.min(t-lastTime,70):0;
    lastTime=t;
    if(focusTarget!==null){
      const time=reduced.matches?1:Math.min(1,(t-focusAt)/360);
      phase=startPhase+(focusTarget-startPhase)*(1-(1-time)**4);
      if(time>=1) focusTarget=null;
      paint();
    }else if(t>=hold){
      phase+=railSpeed*dt/1000; paint();
    }
    runRail();
  }
  function runRail(){
    const canMove=inSight && !document.hidden && !reader.open && !drag;
    const autoplay=!over && !keyboard && !reduced.matches;
    if(canMove && (autoplay||focusTarget!==null)){
      if(!railFrame)railFrame=requestAnimationFrame(animateRail);
    }else{
      cancelAnimationFrame(railFrame);railFrame=0;lastTime=0;
    }
  }
  function reveal(card){
    const x=cardX(originals.indexOf(card));
    const cardWidth=card.getBoundingClientRect().width;
    const margin=Math.min(38,(width-cardWidth)/2);
    const target=Math.max(margin,Math.min(x,width-cardWidth-margin));
    if(Math.abs(target-x)<1){focusTarget=null;runRail();return}
    startPhase=phase;focusAt=performance.now();
    focusTarget=phase+target-x;runRail();
  }
  function foreground(e){
    if(e.pointerType==='touch'||drag)return;
    const card=e.target.closest('.file');
    if(!card || card.classList.contains('front'))return;
    const r=card.getBoundingClientRect();
    const inset=Math.min(24,(width-r.width)/2);
    const nudge=Math.min(width-r.right-inset,Math.max(inset-r.left,0));
    card.style.setProperty('--nudge',nudge.toFixed(1)+'px');
    card.classList.add('front');
  }
  on(rail, 'pointerout',e=>{
    const card=e.target.closest('.file');
    if(card && !card.contains(e.relatedTarget))card.classList.remove('front');
  });
  on(rail, 'focusin',e=>{
    if(pointerReader || !e.target.matches('a[data-course]:focus-visible') || drag)return;
    const card=e.target.closest('.file');
    if(!originals.includes(card))return;
    keyboard=true;reveal(card);
  });
  on(rail, 'focusout',e=>{
    if(rail.contains(e.relatedTarget))return;
    keyboard=false;focusTarget=null;runRail();
  });
  on(rail, 'keydown',e=>{
    const i=originals.indexOf(e.target.closest('.file')),length=originals.length;
    if(i<0||e.metaKey||e.ctrlKey||e.altKey)return;
    const index=({ArrowRight:(i+1)%length,ArrowLeft:loop(i-1,length),Home:0,End:length-1})[e.key];
    if(index===undefined)return;
    e.preventDefault();keyboard=true;
    one('a[data-course]',originals[index]).focus({preventScroll:true});reveal(originals[index]);
  });
  horizontalDrag(viewport,{
    start(p){
      keyboard=false;focusTarget=null;
      p.base=phase;drag=p;runRail();
    },
    update(p){
      if(!p.cleared){
        all('.front',rail).forEach(card=>card.classList.remove('front'));
        p.cleared=true;
      }
      phase=p.base+p.dx;paint();
    },
    end(p,e,cancelled){
      const box=viewport.getBoundingClientRect();
      over=!cancelled && p.kind!=='touch' && e.clientX>=box.left &&
        e.clientX<=box.right && e.clientY>=box.top && e.clientY<=box.bottom;
      if(p.kind==='touch' && p.moved){
        hold=performance.now()+1500;
        // A flick coasts briefly. A slow drag stops exactly at release.
        if(!cancelled && !reduced.matches && Math.abs(p.speed)>.35){
          startPhase=phase;focusAt=performance.now();
          focusTarget=phase+Math.max(-stride*.65,Math.min(stride*.65,p.speed*90));
        }
      }
      drag=null;runRail();
    }
  });
  on(viewport, 'wheel',e=>{
    if(e.ctrlKey||e.metaKey||drag)return;
    const dx=e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX;
    if(!dx||(!e.shiftKey&&Math.abs(dx)<=Math.abs(e.deltaY)))return;
    e.preventDefault();focusTarget=null;
    phase-=dx*(e.deltaMode===1?16:e.deltaMode===2?width:1);
    hold=performance.now()+700;paint();runRail();
  },{passive:false});
  on(document, 'visibilitychange',runRail);
  on(reduced, 'change',runRail);
  rail.classList.add('continuous');measure();
  if('ResizeObserver' in window){
    const sizes=new ResizeObserver(measure);
    observers.push(sizes);
    sizes.observe(viewport);sizes.observe(originals[0]);
  }else on(window, 'resize',measure);
  if('IntersectionObserver' in window){
    const sight=new IntersectionObserver(([e])=>{inSight=e.isIntersecting;runRail()});
    observers.push(sight);
    sight.observe(viewport);
  }else {inSight=true;runRail()}
  const tour=one('.tour'),stage=one('#step-stage'),steps=all('.step'), sheets=all('.sheet');
  const heading=one('#how-title'),gallery=one('.gallery',tour);
  const slideInterval=3200;
  let active=0,hovering=false,visible=false,elapsed=0,frame=0,stamp=0,origin=null;
  const size=steps.length;
  const move=(element,frames,ms=350)=>{
    if (reduced.matches||!element.animate) return;
    for(const animation of element.getAnimations())animation.cancel();
    element.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.75,.21,1)'});
  };
  function show(index){
    const old=active;active=(index+size)%size;elapsed=0;
    steps[active].style.setProperty('--progress',0);
    const dir=(active-old+size)%size<=size/2?1:-1;
    steps.forEach((step,i)=>{
      step.setAttribute('aria-pressed',String(i===active));
      const delta=(i-active+size)%size;
      const sheet=sheets[i], area=delta===0?'current':delta===1?'after':delta===size-1?'before':delta===size-2?'far-left':delta===2?'far-right':'away';
      sheet.dataset.area=area;
      sheet.setAttribute('aria-hidden',String(i!==active));
      const image=one('img',sheet);
      if(image && area!=='away')image.loading='eager';
    });
    one('span',heading).textContent=steps[active].dataset.start;
    one('em',heading).textContent=steps[active].dataset.end;
    if(old!==active){
      move(heading,[{opacity:.15,transform:'translateX('+dir*13+'px)'},{opacity:1,transform:'none'}],410);
      const adjacent=(Math.abs(active-old)===1||Math.abs(active-old)===size-1);
      if(!adjacent)move(sheets[active],[{opacity:.18,transform:'translateX('+dir*36+'px)'},{opacity:1,transform:'none'}],410);
    }
  }
  function tick(now){
    elapsed+=stamp?Math.min(250,now-stamp):0;stamp=now;
    steps[active].style.setProperty('--progress',Math.min(elapsed/slideInterval,1));
    if(elapsed>=slideInterval)show(active+1);
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    stamp=0;
    // Preserve the elapsed time, so leaving a screenshot resumes the same interval.
    const canAdvance=!reduced.matches && visible && !hovering && !document.hidden &&
      !reader.open && !origin;
    tour.dataset.autoplay=String(!reduced.matches);
    heading.setAttribute('aria-live',canAdvance?'off':'polite');
    if(canAdvance)frame=requestAnimationFrame(tick);
  }
  // A carousel scrolling under a stationary cursor is not a hover gesture.
  // Only a pointer that actually moves over it should pause its playback.
  const topics=one('.strips');
  let lastX=null,lastY=null;
  function clearRailHover(){
    const front=one('.front',rail);
    if(front)front.classList.remove('front');
    if(over){over=false;runRail()}
  }
  function clearGalleryHover(){
    if(hovering){hovering=false;sync()}
  }
  function releaseHover(){
    clearRailHover();clearGalleryHover();topics.classList.remove('reading');
  }
  on(document, 'pointermove',e=>{
    if(e.pointerType==='touch'||!e.isPrimary||e.buttons)return;
    if(e.clientX===lastX && e.clientY===lastY)return;
    lastX=e.clientX;lastY=e.clientY;
    if(reader.open||drag||origin)return;
    if(viewport.contains(e.target)){
      if(!over){over=true;runRail()}
      foreground(e);
    }
    if(!hovering && gallery.contains(e.target)){hovering=true;sync()}
    if(topics.contains(e.target))topics.classList.add('reading');
  },{passive:true});
  on(viewport, 'pointerleave',clearRailHover);
  on(gallery, 'pointerleave',clearGalleryHover);
  on(topics, 'pointerleave',()=>topics.classList.remove('reading'));
  on(window, 'scroll',()=>{
    if(over||hovering||topics.classList.contains('reading'))releaseHover();
  },{passive:true});
  on(window, 'blur',releaseHover);
  on(document, 'visibilitychange',()=>{if(document.hidden)releaseHover()});
  function select(index){show(index);sync()}
  if ('IntersectionObserver' in window) {
    const tourSight=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting && entry.intersectionRatio>=.12;sync()},{threshold:[0,.12]});
    observers.push(tourSight);
    tourSight.observe(stage);
  } else visible=true;
  on(document, 'visibilitychange',sync);
  on(reduced, 'change',sync);
  on(viewport, 'click',sync);
  steps.forEach((step,i)=>step.onclick=()=>select(i));
  on(tour, 'keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    select(({ArrowLeft:active-1,ArrowRight:active+1,Home:0,End:size-1})[e.key]);
    if(e.target.closest('.step-list'))steps[active].focus({preventScroll:true});
  });
  // The main screenshot and both side previews form a single drag area.
  horizontalDrag(gallery,{
    start(p){
      if(origin)return false;
      p.width=stage.clientWidth;
      p.travel=p.width*parseFloat(getComputedStyle(stage).getPropertyValue('--travel'))/100;
      const matrix=getComputedStyle(sheets[active]).transform;
      p.offset=matrix==='none'?0:new DOMMatrixReadOnly(matrix).m41;
      origin=p;sync();
    },
    update(p){
      stage.style.setProperty('--swipe',Math.max(-1,Math.min(1,(p.offset+p.dx)/p.travel)));
    },
    end(p,e,cancelled){
      origin=null;
      stage.style.removeProperty('--swipe');
      const r=gallery.getBoundingClientRect();
      hovering=!cancelled && p.kind!=='touch' && e.clientX>=r.left &&
        e.clientX<=r.right && e.clientY>=r.top && e.clientY<=r.bottom;
      const distance=Math.abs(p.dx);
      const flick=distance>=20 && Math.abs(p.speed)>.45 && p.dx*p.speed>0;
      if(!cancelled && p.moved && (distance>=Math.min(84,p.width*.14) || flick)){
        show(active+(p.dx<0?1:-1));
      }else if(p.moved){
        elapsed=0;steps[active].style.setProperty('--progress',0);
      }
      sync();
    }
  });
  show(0);sync();
  // Start each entrance as it reaches the viewport, without hiding content on load.
  if('IntersectionObserver' in window && !reduced.matches){
    const entrance=new IntersectionObserver((entries,observer)=>{
      for(const {target,isIntersecting} of entries){
        if(!isIntersecting)continue;
        observer.unobserve(target);
        if(reduced.matches)continue;
        move(target,[{opacity:.38,transform:'translate3d(0,14px,0)'},{opacity:1,transform:'none'}],480);
      }
    },{threshold:.04});
    observers.push(entrance);
    for(const el of all('#compare,.gallery-paper,.faqs h2,#plans-title,.plan-pair'))entrance.observe(el);
  }
  return function cleanup() {
    life.abort();
    toggle.onclick = null;
    menu.onclick = null;
    if (typeof steps !== "undefined") steps.forEach((step) => { step.onclick = null; });
    cancelAnimationFrame(railFrame);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(glide);
    observers.forEach((observer) => observer.disconnect());
    if (rail) {
      rail.querySelectorAll('.file[aria-hidden="true"]').forEach((node) => node.remove());
      rail.classList.remove('continuous');
    }
    if (typeof cards !== "undefined") cards.forEach((card) => { card.style.transform = ""; });
  };
}
