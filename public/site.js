const nav = document.querySelector('nav');
const menu = document.querySelector('.menu');
function showMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  menu.textContent = open ? '×' : '☰';
  nav.classList.toggle('open',open);
}
menu.onclick = () => showMenu(!nav.classList.contains('open'));
document.addEventListener('click',event=>{
  if(!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && nav.classList.contains('open')){
    showMenu(false);
    menu.focus();
  }
});
function highlight(){
  let active = nav.firstElementChild;
  for(const link of nav.children){
    if(document.querySelector(link.hash).getBoundingClientRect().top<=140) active=link;
  }
  for(const link of nav.children){
    link.classList.toggle('active',link===active);
    if(link===active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll',highlight,{passive:true});
highlight();

const cards = document.querySelectorAll('.card');
const filters = document.querySelectorAll('.filters button');
for(const filter of filters){
  filter.onclick=()=>{
    for(const button of filters) button.setAttribute('aria-pressed',String(button===filter));
    let delay=0;
    for(const card of cards){
      card.hidden=filter.textContent!=="All" && !card.dataset.type.includes(filter.textContent);
      if(!card.hidden && !reducedMotion.matches){
        card.animate([{opacity:0,transform:"translateY(10px)"},{opacity:1,transform:"none"}],{duration:320,delay,fill:"backwards",easing:"ease-out"});
        delay+=45;
      }
    }
  };
}
for(const card of cards){
  const modal=document.getElementById(card.dataset.popup);
  card.setAttribute('aria-haspopup','dialog');
  modal.setAttribute('aria-label',modal.querySelector('h2').textContent);
  card.onclick=()=>modal.showModal();
  modal.querySelector('.close').onclick=()=>modal.close();
  modal.onclick=event=>{
    const {top,left,right,bottom}=modal.getBoundingClientRect();
    if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)modal.close();
  };
}

// Original illustrations, independent of research and financial data.
function surface(name){
  const el=document.querySelector('.'+name+' canvas');
  el.width=1200;
  el.height=648;
  const brush=el.getContext('2d');
  brush.scale(2,2);
  return brush;
}
const wave=surface('audio');
for(let j=0;j<88;j++){
  wave.beginPath();
  for(let x=0;x<=600;x++){
    const t=j/88;
    const y=196+(77*sin(x*.016+t*4)+43*cos(x*.039-t*2))*Math.exp(-(((x-300)/208)**2));
    wave.lineTo(x,y+40*(t-.5));
  }
  wave.strokeStyle='hsla('+(177+j*.85)+',100%,72%,.7)';
  wave.lineWidth=.85;
  wave.stroke();
}
const atom=surface('quantum');
atom.translate(310,190);
for(let i=0;i<72;i++){
  atom.rotate(PI/72);
  atom.beginPath();
  atom.ellipse(0,0,118,50+26*sin(i*PI/12),0,0,2*PI);
  atom.strokeStyle='#4028ce9c';
  atom.stroke();
  atom.beginPath();
  atom.arc(118,0,2.4,0,PI*2);
  atom.fillStyle='#3723a3';
  atom.fill();
}
const chart=surface('markets');
for(let i=0;i<70;i++){
  const y=255-i*2.25+28*sin(i*.23)+13*cos(i*.51);
  const high=sin(i*15)*28;
  chart.fillStyle=high<0?'#4efac6':'#6898ab';
  chart.fillRect(i*9,y,6,high);
  chart.fillRect(i*9+2.5,y-12,1,high+24);
}

// Reveal once on entry. Content stays readable even if scripting is disabled.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const reveal=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!isIntersecting)continue;
    reveal.unobserve(target);
    if(!reducedMotion.matches)target.classList.add('revealed');
  }
},{rootMargin:'0px 0px 30px'});
document.querySelectorAll('.block > :not(.projects), .card, footer').forEach(el=>reveal.observe(el));

// Load only the certificate being inspected. The PDF remains a native same-tab link.
(() => {
  const preview = new Image();
  preview.className = 'certificate-preview';
  preview.alt = '';
  preview.hidden = true;
  document.body.append(preview);
  let active, timer;

  function dismiss() {
    clearTimeout(timer);
    active = null;
    preview.hidden = true;
  }

  function position() {
    if (!active) return;
    const rect = active.getBoundingClientRect();
    const gap = 16;
    const leftSpace = rect.left - gap;
    const rightSpace = innerWidth - rect.right - gap;
    const sideSpace = Math.max(leftSpace, rightSpace);
    const beside = sideSpace > 300;
    const width = Math.min(560, (beside ? sideSpace : innerWidth) - gap * 2);
    const left = beside
      ? (rightSpace >= leftSpace ? rect.right + gap : rect.left - gap - width)
      : (innerWidth - width) / 2;
    preview.style.width = width + 'px';
    preview.style.left = left + 'px';
    const height = preview.offsetHeight;
    const top = beside ? (rect.top + rect.bottom - height) / 2
      : (rect.top > innerHeight - rect.bottom ? rect.top - height - gap : rect.bottom + gap);
    preview.style.top = Math.max(gap, Math.min(top, innerHeight - height - gap)) + 'px';
  }

  function show(link, delay) {
    dismiss();
    active = link;
    timer = setTimeout(async () => {
      preview.src = link.href.replace(/\.pdf$/, '.jpg');
      try {
        await preview.decode();
      } catch {
        return;
      }
      if (active !== link) return;
      preview.hidden = false;
      position();
    }, delay);
  }

  for (const link of document.querySelectorAll('.credential')) {
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') show(link, 160);
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) show(link, 0);
    });
    for (const type of ['pointerleave','blur','click']) {
      link.addEventListener(type, () => { if (active === link) dismiss(); });
    }
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss();
  });
  window.addEventListener('scroll', () => {
    if (!active || preview.hidden) return;
    const rect = active.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) dismiss();
    else position();
  }, {passive:true});
  window.addEventListener('resize', dismiss);
  window.addEventListener('pagehide', dismiss);
})();
