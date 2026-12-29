(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const section = document.querySelector('.airport-experience');
  if (!section) return;
  const destinations = {
    SCN: {name:'Saarbrücken',location:'SAARBRÜCKEN · DE',subtitle:'Flughafen Saarbrücken · Ensheim',km:13,minutes:20,price:45,booking:'Saarbrücken Airport (SCN)',photo:'scn',author:'Kleinblittersdorfer',license:'CC BY 3.0',licenseUrl:'https://creativecommons.org/licenses/by/3.0/',source:'Saarbrücken_-_Flughafen_-_SCN_-_Terminal.JPG'},
    LUX: {name:'Luxembourg',location:'FINDEL · LU',subtitle:'Luxembourg Airport · Findel',km:96,minutes:75,price:280,booking:'Luxembourg Airport (LUX)',photo:'lux',author:'Jwh',license:'CC BY-SA 3.0 LU',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/lu/',source:'Luxembourg-Findel_International_Airport,_April_2017-101.jpg'},
    HHN: {name:'Frankfurt-Hahn',location:'HAHN · DE',subtitle:'Frankfurt-Hahn Airport · Hunsrück',km:103,minutes:90,price:300,booking:'Frankfurt-Hahn Airport (HHN)',photo:'hhn',author:'123FB',license:'CC0 1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',source:'Flughafen_Frankfurt-Hahn.jpg'},
    FRA: {name:'Frankfurt Main',location:'FRANKFURT AM MAIN · DE',subtitle:'Frankfurt Airport · Terminal 3',km:168,minutes:120,price:480,booking:'Frankfurt Main Airport (FRA)',photo:'fra',author:'Matti Blume',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',source:'Terminal_3,_Frankfurt_(LRM_20240515_063741-RR).jpg'},
    ETZ: {name:'Metz-Nancy',location:'LORRAINE · FR',subtitle:'Aéroport Metz-Nancy-Lorraine',km:85,minutes:75,price:245,booking:'Metz-Nancy Airport (ETZ)',photo:'etz',author:'Ske',license:'CC BY-SA 3.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/',source:'Aeroport_Metz-Nancy2.jpg'}
  };
  const buttons = [...document.querySelectorAll('[data-airport-select]')];
  const photo = byId('airportPhoto'), toggle = byId('airportMotion'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = 'SCN', paused = reduced.matches;
  const language = () => window.CTS?.lang || 'de';
  const translate = key => window.CTS?.t(key) || key;
  function minutes(value) {
    const h = Math.floor(value/60), m = value%60;
    return h ? h+' h'+(m?' '+m+' min':'') : m+' min';
  }
  function updateToggle() {
    section.classList.toggle('motion-paused',paused);
    toggle.setAttribute('aria-pressed',String(paused));
    const label=translate(paused?'playMotion':'pauseMotion');
    toggle.textContent=(paused?'▶ ':'Ⅱ ')+label;
    toggle.setAttribute('aria-label',label);
  }
  function resetMotion() {
    section.classList.add('restart');
    void section.offsetWidth;
    section.classList.remove('restart');
  }
  function select(code, announce=true) {
    if(!Object.hasOwn(destinations,code))return;
    const d=destinations[code];
    const changed=selected!==code;selected=code;
    if(changed)photo.src='images/airports/'+d.photo+'.jpg';
    photo.alt=({de:'Reale Aufnahme: ',en:'Real airport photograph: ',fr:'Photo réelle : '}[language()]||'')+d.subtitle;
    byId('airportCode').textContent=code;
    byId('airportSceneCode').textContent=code;
    byId('airportSceneLocation').textContent=d.location;
    byId('airportRoadCode').textContent=code;
    byId('airportName').textContent=d.name;
    byId('airportSubtitle').textContent=d.subtitle;
    byId('airportDistance').textContent='≈ '+d.km+' km';
    byId('airportTime').textContent='≈ '+minutes(d.minutes);
    byId('airportPrice').textContent='≈ '+new Intl.NumberFormat(language()==='en'?'en-IE':language(),{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(d.price);
    const source=byId('airportPhotoSource'), license=byId('airportPhotoLicense');
    source.textContent=d.author;source.href='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(d.source);
    license.textContent=d.license;license.href=d.licenseUrl;
    buttons.forEach(b=>{const active=b.dataset.airportSelect===code;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    if(announce)byId('airportStatus').textContent=d.name+' · '+code+' · '+byId('airportTime').textContent+' · '+byId('airportPrice').textContent;
    if(changed)resetMotion();
  }
  buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.airportSelect)));
  byId('airportBook').addEventListener('click',()=>{
    byId('dropoff').value=destinations[selected].booking;
    location.hash='booking';
    byId('pickup').focus({preventScroll:true});
  });
  toggle.addEventListener('click',()=>{
    paused=!paused;
    if(!paused){section.classList.add('motion-opt-in');resetMotion();}
    updateToggle();
  });
  reduced.addEventListener('change',e=>{
    paused=e.matches;section.classList.remove('motion-opt-in');updateToggle();
  });
  document.addEventListener('city-language',()=>{select(selected,false);updateToggle();});

  // Original illustrative side-view aircraft, drawn locally, no airline livery or live data.
  function drawPlane() {
    const c=byId('airportPlane').getContext('2d');if(!c)return;
    const path=(points,color)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
    c.clearRect(0,0,300,112);
    path([[110,53],[178,8],[194,10],[160,53]],'#9aadb1');
    path([[40,55],[12,14],[33,13],[71,57]],'#dce8e7');
    c.fillStyle='#eff5f3';c.beginPath();c.moveTo(20,54);c.lineTo(239,54);c.bezierCurveTo(263,54,292,64,296,70);c.bezierCurveTo(298,76,281,82,254,82);c.lineTo(68,82);c.bezierCurveTo(44,81,27,73,20,66);c.closePath();c.fill();
    c.fillStyle='#a5b7b9';c.fillRect(76,75,171,4);
    path([[131,76],[188,105],[207,103],[165,74]],'#d1dddd');
    path([[169,72],[195,73],[200,86],[179,89],[162,83]],'#687e84');
    c.fillStyle='#405a62';c.beginPath();c.ellipse(196,80,5,7,0,0,Math.PI*2);c.fill();
    path([[263,62],[279,65],[284,70],[264,70]],'#36525a');
    for(let x=85;x<243;x+=10){c.fillStyle='#667d83';c.beginPath();c.roundRect(x,62,4,5,1.5);c.fill();}
    c.fillStyle='#58746e';c.fillRect(52,55,7,20);
    c.fillStyle='#d7f56c';c.beginPath();c.arc(145,99,2.4,0,Math.PI*2);c.fill();
  }
  drawPlane();select(selected,false);updateToggle();
})();
