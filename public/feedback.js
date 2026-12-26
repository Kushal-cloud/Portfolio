(() => {
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('click', event=>{
    if(!event.isTrusted || quiet.matches || event.button!==0)return;
    const control=event.target.closest('a,button,summary');
    if(control && navigator.vibrate)navigator.vibrate(12);
    if(!event.detail)return;
    const pulse=document.createElement('span');
    pulse.className='tap-pulse';
    pulse.setAttribute('aria-hidden','true');
    pulse.style.left=event.clientX+'px';
    pulse.style.top=event.clientY+'px';
    (event.target.closest('dialog') || document.body).append(pulse);
    setTimeout(()=>pulse.remove(),360);
  },true);
})();

// A small canvas follows the pointer. The native cursor stays independent of frame timing.
(() => {
  const enabled=matchMedia('(pointer:fine) and (hover:hover) and (prefers-reduced-motion:no-preference)');
  const trail=document.createElement('canvas');
  const ratio=Math.min(2,devicePixelRatio);
  trail.width=trail.height=440*ratio;
  trail.className='cursor-flame';
  trail.setAttribute('aria-hidden','true');
  const ctx=trail.getContext('2d');
  ctx.scale(ratio,ratio);
  const path=[];
  const fadeMs=1050;
  let frame=0;

  function stop(){
    cancelAnimationFrame(frame);
    frame=0;
    path.length=0;
    trail.style.opacity=0;
  }

  // Keep the last stroke intact at rest. Sample by distance so slower moves
  // produce a short flame instead of stacking all the points at the cursor.
  function sampleStroke(){
    const head=path[0];
    const spine=[];
    let length=0;
    let dx=0,dy=1;
    for(let i=1;i<path.length && length<178;i++){
      const a=path[i-1],b=path[i];
      const distance=Math.hypot(b.x-a.x,b.y-a.y);
      if(distance<.1)continue;
      dx=(b.x-a.x)/distance;
      dy=(b.y-a.y)/distance;
      for(let s=spine.length*3-length;s<distance && spine.length<60;s+=3){
        spine.push({x:a.x-head.x+s*dx,y:a.y-head.y+s*dy});
      }
      length+=distance;
    }
    if(!spine.length)spine.push({x:0,y:0});
    while(spine.length<19){
      const end=spine[spine.length-1];
      spine.push({x:end.x+3*dx,y:end.y+3*dy});
    }
    return spine;
  }

  let stroke;
  function paint(now){
    const head=path[0];
    const age=Math.max(0,now-head.time);
    if(age>=fadeMs || !enabled.matches){stop();return}
    const fade=age/fadeMs;
    const alpha=1-fade*fade*(3-2*fade);
    trail.style.opacity=alpha;
    ctx.setTransform(ratio,0,0,ratio,220*ratio,220*ratio);
    ctx.clearRect(-220,-220,440,440);
    const phase=now*.011;
    const line=stroke.map((point,i)=>{
      const a=stroke[Math.max(0,i-3)],b=stroke[Math.min(stroke.length-1,i+3)];
      const len=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
      const nx=(a.y-b.y)/len,ny=(b.x-a.x)/len;
      const t=i/(stroke.length-1);
      const wave=t*(8*Math.sin(phase-10*t)+3*Math.sin(1.73*phase-19*t));
      return {x:point.x+nx*wave,y:point.y+ny*wave-18*t*t*fade,nx,ny};
    });

    // Each tongue has a broad base and a separate, curling point.
    function tongue(color,width,start,end,bend,seed){
      const first=Math.floor(start*(line.length-1));
      const last=Math.round(end*(line.length-1));
      ctx.fillStyle=color;
      ctx.beginPath();
      for(const side of [1,-1]){
        for(let i=side===1?first:last;i>=first && i<=last;i+=side){
          const p=line[i],u=(i-first)/(last-first);
          const curl=bend*u*(1+.36*Math.sin(phase+seed-u*7));
          const taper=Math.pow(1-u,.85)*Math.min(1,u*8);
          const edge=1+.17*Math.sin(phase*1.4+seed+side-u*13);
          const offset=curl+side*width*taper*edge*(1-.55*fade);
          ctx.lineTo(p.x+p.nx*offset,p.y+p.ny*offset);
        }
      }
      ctx.closePath();
      ctx.fill();
    }
    const flicker=.045*Math.sin(phase);
    tongue('#7940f538',15,0,1,0,0);
    tongue('#140d29',11,0,1,0,0);
    tongue('#211139',7,.08,.58+flicker,-15,1);
    tongue('#22103e',6,.18,.78-flicker,13,2);
    tongue('#5923b2',8.5,0,.87+flicker,1,3);
    tongue('#8243ed',5,.09,.51-flicker,-11,4);
    tongue('#9953ff',4,.13,.62+flicker,9,5);
    tongue('#c391ff',5,0,.63-flicker,-2,6);
    tongue('#fff2ff',2.5,0,.39+flicker,1,7);

    // Small, detached embers drift up and fade along with the flame.
    for(let i=0;i<8;i++){
      const t=(now/640+i*.38197)%1;
      const p=line[Math.floor((.22+.78*t)*(line.length-1))];
      const drift=(i%2?1:-1)*(7+14*t+3*Math.sin(phase+i));
      ctx.fillStyle=i%2?'#7a38ed':'#362152';
      ctx.beginPath();
      ctx.ellipse(p.x+p.nx*drift,p.y+p.ny*drift-14*t,1.4*(1-t),3*(1-t),i+phase*.2,0,Math.PI*2);
      ctx.fill();
    }
    frame=requestAnimationFrame(paint);
  }
  document.addEventListener('pointermove',event=>{
    if(!enabled.matches || event.pointerType!=='mouse' || event.buttons){
      if(frame)stop();
      return;
    }
    // A modal is in the browser's top layer, above anything drawn in the body.
    const host=event.target.closest('dialog[open]') || document.body;
    if(trail.parentElement!==host)host.append(trail);
    const x=event.clientX,y=event.clientY+16,time=performance.now();
    if(path.length && x===path[0].x && y===path[0].y)return;
    path.unshift({x,y,time});
    while(path.length>100 || time-path[path.length-1].time>320)path.pop();
    stroke=sampleStroke();
    trail.style.transform='translate3d('+(x-220)+'px,'+(y-220)+'px,0)';
    if(!frame)frame=requestAnimationFrame(paint);
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',stop);
  window.addEventListener('blur',stop);
  enabled.addEventListener('change',stop);
})();

// Page progress follows the document even when more certificates are expanded.
(() => {
  const bar=document.createElement('div');
  bar.className='reading-progress';
  bar.setAttribute('aria-hidden','true');
  (document.querySelector('body > header') || document.body).append(bar);
  const orbit=document.createElement('span');
  orbit.className='scroll-orbit';
  orbit.setAttribute('aria-hidden','true');
  document.body.append(orbit);
  const motion=matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
  let pointer, timeout;
  function progress(){
    const range=document.documentElement.scrollHeight-innerHeight;
    const fraction=range>0?Math.min(1,Math.max(0,scrollY/range)):0;
    bar.style.transform='scaleX('+fraction+')';
  }
  function clear(){
    pointer=null;
    orbit.classList.remove('active');
    clearTimeout(timeout);
  }
  function track(event){
    if(event.buttons || event.pointerType==='touch'){clear();return}
    pointer=[event.clientX,event.clientY];
    if(orbit.classList.contains('active'))place();
  }
  function place(){
    orbit.style.transform='translate3d('+pointer[0]+'px,'+pointer[1]+'px,0) rotate('+(scrollY*.75)+'deg)';
  }
  window.addEventListener('scroll',()=>{
    progress();
    if(!pointer || !motion.matches)return;
    place();
    orbit.classList.add('active');
    clearTimeout(timeout);
    timeout=setTimeout(()=>orbit.classList.remove('active'),210);
  },{passive:true});
  window.addEventListener('pointermove',track,{passive:true});
  window.addEventListener('wheel',track,{passive:true});
  window.addEventListener('blur',clear);
  document.documentElement.addEventListener('pointerleave',clear);
  window.addEventListener('resize',progress);
  new ResizeObserver(progress).observe(document.body);
  progress();
})();
