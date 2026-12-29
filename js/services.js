(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 if(!$('serviceExplorer'))return;
 const t=key=>window.CTS.t(key), buttons=[...document.querySelectorAll('[data-service]')];
 const names={city:'serviceCity',airport:'serviceAirport',business:'serviceBusiness',medical:'serviceMedical',school:'serviceSchool'};
 const airportNames={SCN:'Saarbrücken Airport (SCN)',LUX:'Luxembourg Airport (LUX)',FRA:'Frankfurt Main Airport (FRA)',HHN:'Frankfurt-Hahn Airport (HHN)',ETZ:'Metz-Nancy Airport (ETZ)'};
 const scenes={
  city:{photo:'images/landmarks/market.jpg',label:'SAARBRÜCKEN · ST. JOHANNER MARKT',author:'AnRo0002',source:'https://commons.wikimedia.org/wiki/File:20130829St_Johanner_Markt.jpg',license:'CC0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/'},
  airport:{photo:'images/airports/scn.jpg',label:'SAARBRÜCKEN · SCN',author:'Carsten Steger',source:'https://commons.wikimedia.org/wiki/File:Aerial_image_of_the_Saarbr%C3%BCcken_airport.jpg',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/'},
  business:{photo:'images/services/business.jpg',label:'serviceIllustrative'},
  medical:{photo:'images/services/medical.jpg',label:'serviceIllustrative'},
  school:{photo:'images/services/school.jpg',label:'serviceIllustrative'}
 };
 let selected='city', pending=null,shownPhoto='images/landmarks/market.jpg';
 function clearConflict(){
  pending=null;$('serviceConflict').hidden=true;$('serviceKeep').hidden=true;$('serviceContinueLabel').textContent=t('serviceContinue');
 }
 function renderScene(){
  const photo=$('servicePhoto'),scene=$('serviceScene');
  const airport=selected==='airport'?window.CTS.airports?.[$('serviceAirportDestination').value]:null;
  let d=scenes[selected];
  if(airport){
   d={...airport,photo:'images/airports/'+airport.photo+'.jpg',label:airport.location+' · '+$('serviceAirportDestination').value,source:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(airport.source)};
   const h=Math.floor(airport.minutes/60),m=airport.minutes%60;
   $('serviceAirportKm').textContent='≈ '+airport.km+' km';
   $('serviceAirportTime').textContent='≈ '+(h?h+' h'+(m?' '+m+' min':''):m+' min');
   $('serviceAirportPrice').textContent='≈ '+new Intl.NumberFormat(window.CTS.lang==='en'?'en-IE':window.CTS.lang,{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(airport.price);
  }
  scene.dataset.scene=selected;
  if(shownPhoto!==d.photo){shownPhoto=d.photo;photo.src=d.photo;scene.classList.remove('scene-change');void scene.offsetWidth;scene.classList.add('scene-change');}
  $('serviceSceneLabel').textContent=d.author?d.label:t(d.label);
  $('serviceSceneCredit').hidden=!d.author;
  if(d.author){$('serviceCreditAuthor').textContent=d.author;$('serviceCreditAuthor').href=d.source;$('serviceCreditLicense').textContent=d.license;$('serviceCreditLicense').href=d.licenseUrl;}
 }
 function select(key,announce=true){
  if(!Object.hasOwn(names,key))return;
  selected=key;clearConflict();
  buttons.forEach(b=>{const active=b.dataset.service===key;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
  for(const name of Object.keys(names))$('service'+name[0].toUpperCase()+name.slice(1)+'Options').hidden=name!==key;
  $('serviceDetailTitle').textContent=t(names[key]);
  $('serviceDetailDesc').textContent=t(names[key]+'Desc');
  renderScene();
  if(announce)$('serviceStatus').textContent=t(names[key]);
 }
 function choice(){
  if(selected==='city')return {field:'dropoff',address:$('serviceCityDestination').value,note:''};
  if(selected==='airport'){
   const code=$('serviceAirportDestination').value,address=window.CTS.airports?.[code]?.booking||airportNames[code]||'';
   return {field:$('serviceAirportDirection').value==='from'?'pickup':'dropoff',address,note:''};
  }
  if(selected==='business')return {note:$('serviceReceipt').checked?t('serviceReceiptNote'):''};
  if(selected==='medical')return {note:$('serviceMedicalReturn').value==='return'?t('serviceReturnNote'):''};
  return {note:$('serviceSchoolFrequency').value==='recurring'?t('serviceRecurringNote'):''};
 }
 function finish(data,keep=false){
  if(data.field&&data.address&&!keep){
   $(data.field).value=data.address;
   if(data.moveOther&&$(data.moveOther).value.trim()===data.address)$(data.moveOther).value='';
  }
  if(data.note){
   const notes=$('notes'),existing=notes.value.trim();
   // Never discard existing user notes or exceed the form's length limit.
   if(!existing.split('\n').includes(data.note)){
    const combined=[existing,data.note].filter(Boolean).join('\n');
    if(combined.length<=400)notes.value=combined;
    else $('serviceStatus').textContent=t('serviceNotesFull');
   }
   $('bookingExtras').open=true;
  }
  clearConflict();
  location.hash='booking';
  const next=['pickup','dropoff','datetime','name','phone'].find(id=>!$(id).value.trim())||'pickup';
  $(next).focus({preventScroll:true});
  $('bookingStatus').classList.remove('error');
  $('bookingStatus').textContent=data.note&&!$('notes').value.includes(data.note)?t('serviceNotesFull'):t('serviceReady');
 }
 buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.service)));
 for(const id of ['serviceCityDestination','serviceAirportDestination','serviceAirportDirection','serviceReceipt','serviceMedicalReturn','serviceSchoolFrequency'])$(id).addEventListener('change',()=>{clearConflict();if(id==='serviceAirportDestination')renderScene();});
 $('serviceContinue').addEventListener('click',()=>{
  const data=choice();
  if(data.address&&data.field){
   const other=data.field==='pickup'?'dropoff':'pickup',existing=$(data.field).value.trim(),moveOther=$(other).value.trim()===data.address?other:null;
   if(moveOther)data.moveOther=moveOther;
   const conflict=(existing&&existing!==data.address)||moveOther;
   if(conflict&&(!pending||pending.field!==data.field||pending.address!==data.address||pending.moveOther!==data.moveOther||pending.existing!==existing)){
    pending={...data,existing};$('serviceConflict').textContent=t(moveOther?'serviceMovePrompt':'serviceReplacePrompt');$('serviceConflict').hidden=false;$('serviceKeep').hidden=false;$('serviceContinueLabel').textContent=t(moveOther?'serviceMove':'serviceReplace');return;
   }
  }
  finish(data);
 });
 $('serviceKeep').addEventListener('click',()=>{if(pending)finish(pending,true)});
 $('serviceCompare').addEventListener('click',()=>{
  const code=$('serviceAirportDestination').value;
  document.querySelector('[data-airport-select="'+code+'"]')?.click();
  $($('serviceAirportDirection').value==='from'?'airportFrom':'airportTo').click();
 });
 document.addEventListener('city-language',()=>select(selected,false));
 select('city',false);
})();
