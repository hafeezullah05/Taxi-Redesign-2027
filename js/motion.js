(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const byId=id=>document.getElementById(id);
  const t=key=>window.CTS?.t(key)||key;
  const toggle=byId('motionToggle'), journeyToggle=byId('journeyMotion'), journey=byId('cityJourney');
  if(!toggle||!journeyToggle||!journey)return;
  const buttons=[...document.querySelectorAll('[data-vehicle]')],slides=[...document.querySelectorAll('.vehicle-slide')];
  const places=[...document.querySelectorAll('[data-landmark-select]')],photos=[...document.querySelectorAll('[data-landmark-photo]')];
  const car=journey.querySelector('.journey-car');
  const landmarks=[
    {name:'Ludwigskirche'},
    {name:'St. Johanner Markt'},
    {name:'Alte Brücke'},
    {name:'Saarbrücker Schloss'},
    {name:'Saarbrücken Hauptbahnhof',booking:'Saarbrücken Hauptbahnhof'},
    {name:'Europa-Galerie',booking:'Europa-Galerie, Trierer Straße 1, Saarbrücken'},
    {name:'Saarbrücken-Burbach',booking:'Bahnhof Saarbrücken-Burbach'}
  ];
  let current=0,landmark=0,heroPaused=reduced.matches,journeyPaused=reduced.matches,timer=0,heroVisible=true,manualPlace=false;
  function label(button,paused){
    const text=t(paused?'playMotion':'pauseMotion');
    button.setAttribute('aria-pressed',String(paused));button.setAttribute('aria-label',text);button.textContent=(paused?'▶ ':'Ⅱ ')+text;
  }
  function selectHero(i){
    current=i;slides.forEach((s,j)=>{s.classList.toggle('active',i===j);s.setAttribute('aria-hidden',String(i!==j));});
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    byId('benzCaption').hidden=i!==0;byId('touranCaption').hidden=i!==1;
  }
  function heroPause(paused){
    heroPaused=paused;label(toggle,paused);syncHeroTimer();
  }
  function syncHeroTimer(){clearInterval(timer);timer=0;if(!heroPaused&&heroVisible&&!document.hidden)timer=setInterval(()=>selectHero(1-current),6500);}
  function loadPhoto(i){
    const photo=photos[i];
    if(photo?.dataset?.src&&!photo.hasAttribute('src'))photo.src=photo.dataset.src;
  }
  function selectLandmark(i){
    loadPhoto(i);
    if(i>0&&!manualPlace&&!journeyPaused)loadPhoto((i+1)%photos.length);
    landmark=i;const d=landmarks[i];byId('journeyLandmarkName').textContent=d.name;
    photos.forEach((p,j)=>{p.classList.toggle('active',j===i);p.setAttribute('aria-hidden',String(j!==i));});
    places.forEach((p,j)=>{p.classList.toggle('active',j===i);p.setAttribute('aria-pressed',String(j===i));});
  }
  function journeyPause(paused){journeyPaused=paused;journey.classList.toggle('motion-paused',paused);label(journeyToggle,paused);}
  function restart(){journey.classList.add('restart');void journey.offsetWidth;journey.classList.remove('restart');}
  byId('fleetStage').addEventListener('focusin',event=>{
    if(event.target!==toggle&&!heroPaused)heroPause(true);
  });
  buttons.forEach((b,i)=>b.addEventListener('click',()=>{selectHero(i);heroPause(true);}));
  function updateVehicle(){
    const vehicle=byId('vehicle').value;
    byId('vehicleSummary').hidden=!vehicle;
    byId('vehicleSummary').textContent=vehicle?t('fieldVehicle')+' · '+vehicle:'';
  }
  byId('vehicle').addEventListener('change',updateVehicle);
  byId('bookingForm').addEventListener('reset',()=>{byId('vehicleSummary').hidden=true;byId('vehicleSummary').textContent=''});
  byId('requestCar').addEventListener('click',()=>{
    const vehicle=byId('vehicle');
    vehicle.value=current?'VW Touran':'Mercedes-Benz E-Klasse 200';
    byId('bookingExtras').open=true;
    heroPause(true);
    location.hash='booking';
    updateVehicle();
    byId('pickup').focus();
    byId('bookingForm').scrollIntoView?.({block:'start'});
  });
  toggle.addEventListener('click',()=>heroPause(!heroPaused));
  places.forEach((b,i)=>b.addEventListener('click',()=>{manualPlace=true;selectLandmark(i);restart();}));
  journeyToggle.addEventListener('click',()=>{if(journeyPaused&&reduced.matches){journey.classList.add('motion-opt-in');restart();}journeyPause(!journeyPaused);});
  byId('journeyBook').addEventListener('focus',()=>{manualPlace=true});
  byId('journeyBook').addEventListener('click',()=>window.CTS?.choosePlace(landmarks[landmark].booking||landmarks[landmark].name+', Saarbrücken'));
  byId('replayJourney').addEventListener('click',()=>{journey.classList.add('motion-opt-in');manualPlace=false;selectLandmark(0);restart();journeyPause(false);});
  car.addEventListener('animationiteration',e=>{if(e.animationName==='city-ride'&&!journeyPaused&&!manualPlace)selectLandmark((landmark+1)%landmarks.length);});
  reduced.addEventListener('change',e=>{journey.classList.remove('motion-opt-in');heroPause(e.matches);journeyPause(e.matches);});
  document.addEventListener('city-language',()=>{updateVehicle();label(toggle,heroPaused);label(journeyToggle,journeyPaused);});
  if(typeof IntersectionObserver!=='undefined'){
    const stage=byId('fleetStage');
    const observer=new IntersectionObserver(entries=>{for(const entry of entries){entry.target.classList.toggle('motion-offscreen',!entry.isIntersecting);if(entry.target===journey&&entry.isIntersecting&&!journeyPaused&&!manualPlace)loadPhoto((landmark+1)%photos.length);if(entry.target===stage){heroVisible=entry.isIntersecting;syncHeroTimer();}}});
    for(const el of [stage,journey,document.querySelector('.airport-experience')])if(el)observer.observe(el);
  }
  document.addEventListener('visibilitychange',syncHeroTimer);
  selectHero(0);selectLandmark(0);heroPause(heroPaused);journeyPause(journeyPaused);
})();
