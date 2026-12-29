(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches, vehicle = 0, elapsed = 0, previous = 0, frame = 0;
  let heroVehicle = 0, lastHeroSwitch = 0, journeyVehicle = 0;
  const toggle = document.getElementById('motionToggle');
  const canvas = document.getElementById('journeyCanvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const buttons = [...document.querySelectorAll('[data-vehicle]')];
  const slides = [...document.querySelectorAll('.vehicle-slide')];
  const steps = [...document.querySelectorAll('[data-step]')];
  const model = document.getElementById('journeyModel');
  const W = 1000, H = 460, cycle = 11500;
  const fleet = [
    {name:'Mercedes-Benz E-Klasse', src:'images/benz-e-class.avif', crop:[74,83,566,253], width:355, flip:false, decal:{x:267,y:217,w:85,angle:5}},
    {name:'Volkswagen Touran', src:'images/VW-Touran.webp', crop:[0,191,1910,689], width:375, flip:true, decal:{x:800,y:560,w:216,angle:-1}}
  ];
  const photos = fleet.map(v => load(v.src));
  const landmark = load('images/ludwig-night.jpg');
  const logo = load('images/logo png.png');

  // The actual photographs remain separate from the animated passenger and road.
  function load(src) {
    const img = new Image();
    img.addEventListener('load', () => draw(elapsed));
    img.src = src;
    return img;
  }
  function ready(img) { return img.complete && img.naturalWidth > 0; }
  function select(i) {
    heroVehicle = i;
    slides.forEach((s,j) => { s.classList.toggle('active', i === j); s.setAttribute('aria-hidden', String(i !== j)); });
    buttons.forEach((b,j) => b.setAttribute('aria-pressed', String(i === j)));
    document.getElementById('stageName').innerHTML = i ? 'Volkswagen<br>Touran' : 'Mercedes-Benz<br>E-Klasse';
  }
  function updateToggle() {
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.textContent = (paused ? '▶ ' : 'Ⅱ ') + CTS.t(paused ? 'playMotion' : 'pauseMotion');
    toggle.setAttribute('aria-label', CTS.t(paused ? 'playMotion' : 'pauseMotion'));
  }
  function setPaused(v) {
    paused = v; previous = 0; updateToggle();
    if (paused && frame) { cancelAnimationFrame(frame); frame = 0; }
    if (!paused && !frame) frame = requestAnimationFrame(loop);
  }
  buttons.forEach((b,i) => b.addEventListener('click', () => {
    vehicle = i; journeyVehicle = i; select(i); elapsed = 5200; lastHeroSwitch = elapsed;
    setPaused(true); draw(elapsed);
  }));
  toggle.addEventListener('click', () => setPaused(!paused));
  document.getElementById('replayJourney').addEventListener('click', () => {
    elapsed = 0; lastHeroSwitch = 0; journeyVehicle = vehicle; draw(0); setPaused(false);
  });
  reduced.addEventListener('change', e => setPaused(e.matches));
  document.addEventListener('city-language', updateToggle);

  function rect(x,y,w,h,r,c) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
  }
  function line(x1,y1,x2,y2,c,w=2) {
    ctx.strokeStyle=c; ctx.lineWidth=w; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  }
  function circle(x,y,r,c) {
    ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
  }
  const clamp = v => Math.max(0, Math.min(1,v));
  function ease(v) { v=clamp(v); return v*v*(3-2*v); }

  function background() {
    ctx.fillStyle = '#10191c'; ctx.fillRect(0,0,W,H);
    if (ready(landmark)) {
      // Soft edge extension keeps the complete church façade visible in a wide scene.
      ctx.save();
      ctx.filter='blur(24px) brightness(0.6)';
      ctx.drawImage(landmark,-45,-130,1090,650);
      ctx.restore();
      const h=438, w=landmark.naturalWidth*h/landmark.naturalHeight, x=(W-w)/2;
      ctx.save();
      ctx.drawImage(landmark,x,-8,w,h);
      const blend=ctx.createLinearGradient(x,0,x+w,0);
      blend.addColorStop(0,'rgba(14,22,25,.92)');
      blend.addColorStop(.13,'rgba(14,22,25,0)');
      blend.addColorStop(.87,'rgba(14,22,25,0)');
      blend.addColorStop(1,'rgba(14,22,25,.92)');
      ctx.fillStyle=blend;ctx.fillRect(x,-8,w,h);
      ctx.restore();
    }
    const shade=ctx.createLinearGradient(0,0,0,H);
    shade.addColorStop(0,'rgba(10,18,21,.22)');
    shade.addColorStop(.55,'rgba(10,18,21,0)');
    shade.addColorStop(.84,'rgba(13,23,25,.78)');
    shade.addColorStop(1,'#111d20');
    ctx.fillStyle=shade; ctx.fillRect(0,0,W,H);
    // Warm pavement light and understated street markings, aligned below the church.
    const road=ctx.createLinearGradient(0,359,0,H);
    road.addColorStop(0,'rgba(28,32,31,0)');road.addColorStop(.43,'#25302e');road.addColorStop(1,'#142220');
    ctx.fillStyle=road;ctx.fillRect(0,359,W,101);
    line(0,417,W,417,'rgba(230,206,151,.15)',1);
    for(let x=-90;x<W;x+=180) line(x,444,x+86,444,'rgba(245,231,191,.32)',3);
  }

  function passenger(x,y,walk,alpha) {
    ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);
    ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(0,0,17,5,0,0,Math.PI*2);ctx.fill();
    const stride=Math.sin(walk)*10;
    line(-5,-33,-8+stride,-2,'#192626',8);
    line(5,-33,8-stride,-2,'#293634',8);
    line(-8+stride,-2,-3+stride,-2,'#161f21',5);
    line(8-stride,-2,13-stride,-2,'#161f21',5);
    rect(-13,-72,26,45,9,'#a79176');
    rect(-9,-70,18,39,7,'#b4a087');
    line(-12,-63,-17,-39+stride*.3,'#8f7a65',8);
    line(12,-63,16,-38-stride*.3,'#a79176',8);
    circle(-17,-37+stride*.3,4,'#c29a80');
    circle(16,-36-stride*.3,4,'#c29a80');
    rect(17,-32,23,28,5,'#263b37');
    line(23,-32,23,-40,'#b8b2a1',2);
    circle(0,-83,10,'#c39d82');circle(0,-87,10,'#332c29');
    rect(-5,-88,15,12,4,'#c39d82');
    ctx.restore();
  }

  function drawCar(index,x) {
    const car=fleet[index], pic=photos[index];
    if(!ready(pic)) return;
    const [sx,sy,sw,sh]=car.crop, h=car.width*sh/sw, y=411-h;
    ctx.save();
    ctx.fillStyle='rgba(0,0,0,.37)';ctx.beginPath();ctx.ellipse(x+car.width/2,405,car.width*.47,12,0,0,Math.PI*2);ctx.fill();
    if(car.flip){ctx.translate(x+car.width,y);ctx.scale(-1,1);ctx.drawImage(pic,sx,sy,sw,sh,0,0,car.width,h);}
    else ctx.drawImage(pic,sx,sy,sw,sh,x,y,car.width,h);
    ctx.restore();
    // Draw the door decal in world coordinates after undoing the car flip,
    // so the original City Taxi lettering stays readable in both directions.
    if(ready(logo)){
      const d=car.decal, scale=car.width/sw, w=d.w*scale, dh=w*.78;
      const localX=(d.x-sx)*scale, dx=x+(car.flip?car.width-localX:localX);
      const dy=y+(d.y-sy)*scale;
      ctx.save();ctx.translate(dx,dy);ctx.rotate((car.flip?-d.angle:d.angle)*Math.PI/180);
      rect(-w/2,-dh/2,w,dh,2,'rgba(250,249,241,.94)');
      const inset=w*.08, innerW=w-inset*2, innerH=innerW*144/187;
      ctx.drawImage(logo,36,42,187,144,-innerW/2,-innerH/2,innerW,innerH);
      ctx.restore();
    }
  }

  function draw(ms) {
    const t=(ms%cycle)/1000;
    const phase=t<3.6?0:t<7.2?1:2;
    steps.forEach((s,i)=>s.classList.toggle('active',i===phase));
    const i=(journeyVehicle+Math.floor(ms/cycle))%fleet.length;
    const car=fleet[i], stopX=325;
    if(model.textContent!==car.name) model.textContent=car.name;
    background();
    // The silhouette walks toward the rear passenger door and is occluded by the photographic vehicle.
    if(t<6.65){
      const p=ease((t-3.65)/2.45), x=242+170*p, y=365+13*p;
      passenger(x,y,t<3.65?0:(t-3.65)*10,1-clamp((t-6.05)/.6));
    }
    const x=t<3.6 ? -car.width-30+ease(t/3.6)*(stopX+car.width+30)
      : t<7.2 ? stopX : stopX+ease((t-7.2)/3.45)*(W+80-stopX);
    drawCar(i,x);
  }

  function loop(ts) {
    frame=0;if(paused)return;
    if(previous) elapsed+=Math.min(ts-previous,80);
    previous=ts;draw(elapsed);
    if(elapsed-lastHeroSwitch>5500){select(1-heroVehicle);lastHeroSwitch=elapsed;}
    frame=requestAnimationFrame(loop);
  }
  select(0);updateToggle();
  if(paused) elapsed=5200;draw(elapsed);
  if(!paused)frame=requestAnimationFrame(loop);
})();
