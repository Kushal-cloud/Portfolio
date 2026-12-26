const {sin, cos, PI} = Math;
(() => {
  const canvas = document.querySelector('#art');
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  const toggle = document.querySelector('#motion');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = PI*2;
  let t=0, last=0, frame, visible=false, paused=motion.matches;
  let pitch=0, yaw=0, targetPitch=0, targetYaw=0;
  const samples = Array.from({length:97},(_,i)=>{
    const a=tau*i/96;
    return [cos(a),sin(a),cos(3*a),sin(3*a),cos(5*a),sin(5*a)];
  });

  // Cache the gradient once. Only the alpha coverage of the moving lines changes.
  const layer=document.createElement('canvas');
  const brush=layer.getContext('2d',{willReadFrequently:true});
  let pixels, data, side, scale;
  function prepareMesh(unit){
    side=Math.ceil(466*unit);
    scale=side/466;
    layer.width=layer.height=side;
    const ink=brush.createLinearGradient(70*scale,180*scale,400*scale,270*scale);
    ink.addColorStop(0,'#049cf7');
    ink.addColorStop(.36,'#164cff');
    ink.addColorStop(.7,'#2430dc');
    ink.addColorStop(1,'#8752ff');
    brush.fillStyle=ink;
    brush.fillRect(0,0,side,side);
    pixels=brush.getImageData(0,0,side,side);
    data=pixels.data;
  }

  // Distribute coverage between the two nearest pixels along the minor axis.
  function segment(x,y,endX,endY,opacity){
    const dx=endX-x, dy=endY-y;
    const horizontal=Math.abs(dx)>Math.abs(dy);
    const n=Math.abs(horizontal?dx:dy);
    if(n<.001)return;
    const stepX=dx/n,stepY=dy/n;
    const stride=horizontal?side*4:4;
    for(let k=0;k<n;k++,x+=stepX,y+=stepY){
      const at=((y|0)*side+(x|0))*4+3;
      const f=horizontal?y-(y|0):x-(x|0);
      const weight=opacity*Math.min(1,n-k);
      data[at]+=(255-data[at])*(1-f)*weight;
      data[at+stride]+=(255-data[at+stride])*f*weight;
    }
  }

  function light(x,y,r,color){
    const halo=ctx.createRadialGradient(x,y,0,x,y,r*4);
    halo.addColorStop(0,color+'88');
    halo.addColorStop(1,color+'00');
    ctx.fillStyle=halo;
    ctx.fillRect(x-r*4,y-r*4,8*r,8*r);
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.fillStyle=color;
    ctx.fill();
    ctx.strokeStyle='white';
    ctx.lineWidth=1;
    ctx.stroke();
  }

  // Split each orbit at the depth plane so the far arc passes behind the surface.
  function orbits(front){
    for(let i=0;i<3;i++){
      const angle=[-.49,.52,1.23][i]+.18*sin(.42*t+i)+yaw*.25;
      const radius=[268,242,224][i];
      const minor=radius*(.28+.09*sin(.54*t+i+pitch));
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0,0,radius,minor,0,front?0:PI,front?PI:tau);
      ctx.strokeStyle=front?'#3966ff7a':'#4166ed40';
      ctx.lineWidth=front?1.15:.9;
      ctx.stroke();
      for(let j=0;j<2;j++){
        const a=t*(.64+i*.17)+i*2.15+.34+j*PI;
        if((sin(a)>0)!==front)continue;
        const color=['#174bff','#703bff','#008def'][i];
        for(let k=1;k<=10;k++){
          ctx.fillStyle=color;
          ctx.globalAlpha=(1-k/11)*.6;
          ctx.beginPath();
          ctx.arc(radius*cos(a-k*.024),minor*sin(a-k*.024),1.6-k*.11,0,tau);
          ctx.fill();
        }
        ctx.globalAlpha=1;
        light(radius*cos(a),minor*sin(a),front?5.5:3,color);
      }
      ctx.restore();
    }
  }

  // A rotating spherical field modulated by two traveling harmonics.
  function draw(){
    if(!pixels)return;
    const unit=Math.min(canvas.width/584,canvas.height/496);
    ctx.setTransform(unit,0,0,unit,canvas.width/2,canvas.height/2);
    ctx.clearRect(-400,-320,800,640);
    const spin=t*.36+yaw;
    const incline=.32+.32*sin(.47*t)+pitch;
    const c=cos(spin),s=sin(spin),u=cos(incline),v=sin(incline);
    orbits(false);
    const roll=-.52+.16*sin(t*.36),cr=cos(roll),sr=sin(roll);
    for(let k=3;k<data.length;k+=4)data[k]=0;
    const rows=Math.min(122,Math.round(80*scale));
    for(let i=0;i<=rows;i++){
      const lat=(i/rows-.5)*PI;
      const a=cos(lat),b=sin(lat);
      const phi=lat*4+t*1.05,psi=lat*7-t*1.4;
      const cp=cos(phi),sp=sin(phi),cq=cos(psi),sq=sin(psi);
      const base=1+.055*sin(lat*9-t*1.8);
      const opacity=i%5===0?1:.72+.24*cos(12*lat+t*2);
      let prevX,prevY;
      for(let j=0;j<samples.length;j++){
        const [x,z,x3,z3,x5,z5]=samples[j];
        const wave=a*(.19*(x3*cp-z3*sp)+.08*(z5*cq+x5*sq));
        const r=165*(base+wave);
        const depth=a*(z*c+x*s);
        const k=r*(1+.085*(depth*u+b*v));
        const px=k*a*(x*c-z*s),py=k*(b*u-depth*v);
        const sx=(px*cr-py*sr+233)*scale,sy=(px*sr+py*cr+233)*scale;
        if(j)segment(prevX,prevY,sx,sy,opacity);
        prevX=sx;
        prevY=sy;
      }
    }
    brush.putImageData(pixels,0,0);
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(layer,(canvas.width-side)>>1,(canvas.height-side)>>1);
    ctx.restore();
    orbits(true);
  }
  function tick(now){
    const dt=last?Math.min(100,now-last)/1000:0;
    last=now;
    t+=dt*1.22;
    const ease=1-Math.exp(-dt*12);
    yaw+=(targetYaw-yaw)*ease;
    pitch+=(targetPitch-pitch)*ease;
    draw();
    frame=requestAnimationFrame(tick);
  }
  function update(){
    cancelAnimationFrame(frame);
    last=0;
    toggle.classList.toggle('paused',paused);
    toggle.setAttribute('aria-label',paused?'Play animation':'Pause animation');
    if(visible&&!paused&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  canvas.onpointermove=e=>{
    const box=canvas.getBoundingClientRect();
    targetYaw=((e.clientX-box.left)/box.width-.5)*2.8;
    targetPitch=((e.clientY-box.top)/box.height-.5)*1.5;
  };
  canvas.onpointerleave=canvas.onpointercancel=()=>{targetPitch=targetYaw=0};
  toggle.onclick=()=>{paused=!paused;update()};
  motion.onchange=()=>{paused=motion.matches;update()};
  document.addEventListener('visibilitychange',update);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(canvas);
  new ResizeObserver(()=>{
    const ratio=Math.min(1.75,devicePixelRatio,850/canvas.clientWidth);
    canvas.width=canvas.clientWidth*ratio;
    canvas.height=canvas.clientHeight*ratio;
    prepareMesh(Math.min(canvas.width/584,canvas.height/496));
    draw();
  }).observe(canvas);
})();
