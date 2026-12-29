(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const section = document.querySelector('.airport-experience');
  if (!section) return;
  const destinations = {
    SCN: {name:'Saarbrücken',location:'SAARBRÜCKEN · DE',subtitle:'Flughafen Saarbrücken · Ensheim',km:13,minutes:20,price:45,booking:'Saarbrücken Airport (SCN)',photo:'scn',author:"Carsten Steger",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0",source:"Aerial_image_of_the_Saarbrücken_airport.jpg"},
    LUX: {name:'Luxembourg',location:'FINDEL · LU',subtitle:'Luxembourg Airport · Findel',km:96,minutes:75,price:280,booking:'Luxembourg Airport (LUX)',photo:'lux',author:"Les Meloures",license:"CC BY-SA 3.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/3.0/",source:"Luxembourg-Findel_International_Airport.jpg"},
    HHN: {name:'Frankfurt-Hahn',location:'HAHN · DE',subtitle:'Frankfurt-Hahn Airport · Hunsrück',km:103,minutes:90,price:300,booking:'Frankfurt-Hahn Airport (HHN)',photo:'hhn',author:"Carsten Steger",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0",source:"Aerial_image_of_the_Frankfurt-Hahn_airport.jpg"},
    FRA: {name:'Frankfurt Main',location:'FRANKFURT AM MAIN · DE',subtitle:'Frankfurt Airport · Terminal 3',km:168,minutes:120,price:480,booking:'Frankfurt Main Airport (FRA)',photo:'fra',author:"Yuezhi Huang",license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0",source:"FRA_T3_2024.jpg"},
    ETZ: {name:'Metz-Nancy',location:'LORRAINE · FR',subtitle:'Aéroport Metz-Nancy-Lorraine',km:85,minutes:75,price:245,booking:'Metz-Nancy Airport (ETZ)',photo:'etz',author:"Ske",license:"CC BY-SA 3.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/3.0",source:"Aeroport_Metz-Nancy3.jpg"}
  };
  // Shared read-only destination data for the ride explorer.
  if(window.CTS)window.CTS.airports=Object.freeze(Object.fromEntries(Object.entries(destinations).map(([code,d])=>[code,Object.freeze({...d})])));
  const buttons = [...document.querySelectorAll('[data-airport-select]')];
  const photo = byId('airportPhoto'), toggle = byId('airportMotion'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = 'SCN', paused = reduced.matches, returning=false;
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
    byId('airportCode').textContent=returning?'SB':code;
    byId('passOrigin').textContent=returning?code:'SB';
    byId('passOriginName').textContent=returning?d.name+' Airport':'Saarbrücken';
    byId('passDestinationName').textContent=returning?'Saarbrücken':d.name+' Airport';
    byId('airportSceneCode').textContent=code;
    byId('airportSceneLocation').textContent=d.location;
    byId('airportRoadStart').textContent=returning?code:'SAARBRÜCKEN';
    byId('airportRoadCode').textContent=returning?'SAARBRÜCKEN':code;
    byId('airportName').textContent=d.name;
    byId('airportSubtitle').textContent=d.subtitle;
    byId('airportDistance').textContent='≈ '+d.km+' km';
    byId('airportTime').textContent='≈ '+minutes(d.minutes);
    byId('airportPrice').textContent='≈ '+new Intl.NumberFormat(language()==='en'?'en-IE':language(),{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(d.price);
    byId('airportRevealDistance').textContent=byId('airportDistance').textContent;
    byId('airportRevealTime').textContent=byId('airportTime').textContent;
    byId('airportRevealPrice').textContent=byId('airportPrice').textContent;
    const source=byId('airportPhotoSource'), license=byId('airportPhotoLicense');
    source.textContent=d.author;source.href='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(d.source);
    license.textContent=d.license;license.href=d.licenseUrl;
    buttons.forEach(b=>{const active=b.dataset.airportSelect===code;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    if(announce)byId('airportStatus').textContent=d.name+' · '+code+' · '+byId('airportTime').textContent+' · '+byId('airportPrice').textContent;
    if(changed)resetMotion();
  }
  buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.airportSelect)));
  function direction(value){
    returning=value;section.classList.toggle('returning',returning);
    ['airportTo','airportFrom'].forEach((id,i)=>{const active=Boolean(i)===returning;byId(id).classList.toggle('selected',active);byId(id).setAttribute('aria-pressed',String(active));});
    select(selected,false);resetMotion();
  }
  byId('airportTo').addEventListener('click',()=>direction(false));
  byId('airportFrom').addEventListener('click',()=>direction(true));
  byId('airportBook').addEventListener('click',()=>{
    const field=returning?'pickup':'dropoff',other=returning?'dropoff':'pickup';
    byId(field).value=destinations[selected].booking;
    // Do not leave the same airport in both fields when changing direction.
    if(byId(other).value===destinations[selected].booking)byId(other).value='';
    location.hash='booking';
    byId(other).focus({preventScroll:true});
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

  select(selected,false);updateToggle();
})();
