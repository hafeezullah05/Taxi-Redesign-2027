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
    {name:'St. Johanner Markt',author:'AnRo0002',source:'https://commons.wikimedia.org/wiki/File:20130829St_Johanner_Markt.jpg',license:'CC0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/'},
    {name:'Alte Brücke',author:'Flocci Nivis',source:'https://commons.wikimedia.org/wiki/File:20201019_Alte_Br%C3%BCcke_Saarbr%C3%BCcken.jpg',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'},
    {name:'Saarbrücker Schloss',author:'EpsilonEridani',source:'https://commons.wikimedia.org/wiki/File:Saarbruecken_Schloss_2024.jpg',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/'},
    {name:'Saarbrücken Hauptbahnhof',author:'LoKiLeCh',source:'https://commons.wikimedia.org/wiki/File:Saarbr%C3%BCcken_HPF.jpg',license:'CC BY-SA 3.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/'},
    {name:'Europa-Galerie',booking:'Europa-Galerie, Trierer Straße 1, Saarbrücken',author:'Dguendel',source:'https://commons.wikimedia.org/wiki/File:Saarbr%C3%BCcken,_the_Europa_Galerie-1.jpg',license:'CC BY 3.0',licenseUrl:'https://creativecommons.org/licenses/by/3.0/'},
    {name:'Saarbrücken-Burbach',booking:'Bahnhof Saarbrücken-Burbach',author:'Stefan Oemisch',source:'https://commons.wikimedia.org/wiki/File:BurbachBf.jpg',license:'CC BY-SA 3.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/'}
  ];
  let current=0,landmark=0,heroPaused=reduced.matches,journeyPaused=reduced.matches,timer=0;
  function label(button,paused){
    const text=t(paused?'playMotion':'pauseMotion');
    button.setAttribute('aria-pressed',String(paused));button.setAttribute('aria-label',text);button.textContent=(paused?'▶ ':'Ⅱ ')+text;
  }
  function selectHero(i){
    current=i;slides.forEach((s,j)=>{s.classList.toggle('active',i===j);s.setAttribute('aria-hidden',String(i!==j));});
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    byId('stageName').innerHTML=i?'Volkswagen<br>Touran':'Mercedes-Benz<br>E-Klasse';
  }
  function heroPause(paused){
    heroPaused=paused;clearInterval(timer);timer=0;label(toggle,paused);
    if(!paused)timer=setInterval(()=>selectHero(1-current),6500);
  }
  function selectLandmark(i){
    landmark=i;const d=landmarks[i];byId('journeyLandmarkName').textContent=d.name;
    photos.forEach((p,j)=>{p.classList.toggle('active',j===i);p.setAttribute('aria-hidden',String(j!==i));});
    places.forEach((p,j)=>{p.classList.toggle('active',j===i);p.setAttribute('aria-pressed',String(j===i));});
    byId('journeyCredit').hidden=!d.author;
    if(d.author){const source=byId('journeyCreditSource'),license=byId('journeyCreditLicense');source.href=d.source;source.textContent=d.author;license.href=d.licenseUrl;license.textContent=d.license;}
  }
  function journeyPause(paused){journeyPaused=paused;journey.classList.toggle('motion-paused',paused);label(journeyToggle,paused);}
  function restart(){journey.classList.add('restart');void journey.offsetWidth;journey.classList.remove('restart');}
  buttons.forEach((b,i)=>b.addEventListener('click',()=>{selectHero(i);heroPause(true);}));
  toggle.addEventListener('click',()=>heroPause(!heroPaused));
  places.forEach((b,i)=>b.addEventListener('click',()=>{selectLandmark(i);restart();}));
  journeyToggle.addEventListener('click',()=>{if(journeyPaused&&reduced.matches){journey.classList.add('motion-opt-in');restart();}journeyPause(!journeyPaused);});
  byId('journeyBook').addEventListener('click',()=>window.CTS?.choosePlace(landmarks[landmark].booking||landmarks[landmark].name+', Saarbrücken'));
  byId('replayJourney').addEventListener('click',()=>{journey.classList.add('motion-opt-in');selectLandmark(0);restart();journeyPause(false);});
  car.addEventListener('animationiteration',e=>{if(e.animationName==='city-ride'&&!journeyPaused)selectLandmark((landmark+1)%landmarks.length);});
  reduced.addEventListener('change',e=>{journey.classList.remove('motion-opt-in');heroPause(e.matches);journeyPause(e.matches);});
  document.addEventListener('city-language',()=>{label(toggle,heroPaused);label(journeyToggle,journeyPaused);});
  selectHero(0);selectLandmark(0);heroPause(heroPaused);journeyPause(journeyPaused);
})();
