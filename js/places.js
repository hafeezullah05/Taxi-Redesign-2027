(()=>{
 'use strict';
 const byId=id=>document.getElementById(id), consent=byId('placesConsent');
 if(!consent)return;
 const t=k=>window.CTS.t(k), status=byId('placesAvailability');
 const local=[...document.querySelectorAll('[data-place]')].map(b=>b.dataset.place).concat(['Saarbrücken Hauptbahnhof (Hbf)','Saarbrücken Airport (SCN), Ensheim','Luxembourg Airport (LUX), Findel','Frankfurt-Hahn Airport (HHN)','Frankfurt Main Airport (FRA)','Metz-Nancy Airport (ETZ)','Ludwigskirche, Am Ludwigsplatz, Saarbrücken','Saarbrücker Schloss, Saarbrücken','St. Johanner Markt, Saarbrücken']);
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/ß/g,'ss');
 let enabled=false,revision=0;
 const fields=['pickup','dropoff'].map(id=>{
  const input=byId(id),popup=byId(id+'Popup'),list=byId(id+'Suggestions'),credit=byId(id+'Attribution'),announcement=byId(id+'SuggestStatus');
  let timer,controller,selected=-1,items=[];
  function close(){clearTimeout(timer);controller?.abort();popup.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');selected=-1;items=[];list.replaceChildren();announcement.textContent='';}
  function choose(i){if(!items[i])return;input.value=items[i];close();input.focus();}
  function highlight(i){selected=i;[...list.children].forEach((el,j)=>el.setAttribute('aria-selected',String(j===i)));if(i>=0){input.setAttribute('aria-activedescendant',id+'Option'+i);list.children[i].scrollIntoView({block:'nearest'});}else input.removeAttribute('aria-activedescendant');}
  function render(values,google){
   items=[...new Set(values)].slice(0,5);selected=-1;list.replaceChildren();input.removeAttribute('aria-activedescendant');
   if(!items.length){popup.hidden=true;input.setAttribute('aria-expanded','false');announcement.textContent='';return;}
   items.forEach((value,i)=>{const li=document.createElement('li');li.id=id+'Option'+i;li.setAttribute('role','option');li.setAttribute('aria-selected','false');li.textContent=value;li.addEventListener('pointerdown',e=>e.preventDefault());li.addEventListener('click',()=>choose(i));list.append(li);});
   credit.textContent=google?'Google Maps':t('placesLocal');credit.translate=!google;
   popup.hidden=false;input.setAttribute('aria-expanded','true');announcement.textContent=items.length+' '+t('placesResults');
  }
  input.addEventListener('input',()=>{
   close();const query=input.value.trim();if(query.length<2)return;
   const near=local.filter(x=>normalize(query).split(/\s+/).every(word=>normalize(x).includes(word)));
   render(near,false);
   if(!window.CTS.googleAllowed?.()||!enabled||!consent.checked||query.length<3||query.length>160)return;
   timer=setTimeout(async()=>{
    if(!window.CTS.googleAllowed?.()||!enabled||!consent.checked)return;
    controller=new AbortController();const signal=controller.signal;
    try{const r=await fetch('/api/places',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:query,lang:window.CTS.lang}),signal});if(!r.ok)throw Error();const data=await r.json();if(!signal.aborted&&input.value.trim()===query&&document.activeElement===input&&enabled&&consent.checked&&data.suggestions?.length)render(data.suggestions,true);}
    catch{if(!signal.aborted)status.textContent=t('placesUnavailable');}
   },400);
  });
  input.addEventListener('keydown',e=>{if(popup.hidden)return;if(e.key==='ArrowDown'){e.preventDefault();highlight((selected+1)%items.length);}else if(e.key==='ArrowUp'){e.preventDefault();highlight((selected<0?items.length-1:selected+items.length-1)%items.length);}else if(e.key==='Enter'&&selected>=0){e.preventDefault();choose(selected);}else if(e.key==='Escape'){e.preventDefault();close();}else if(e.key==='Tab')close();});
  input.addEventListener('blur',close);
  return {close};
 });
 byId('bookingForm').addEventListener('reset',()=>{
  fields.forEach(f=>f.close());
 });
 document.addEventListener('city-consent',async()=>{
  const request=++revision;enabled=false;fields.forEach(f=>f.close());status.textContent='';
  if(!window.CTS.googleAllowed?.()||!consent.checked)return;
  try{if(location.protocol==='file:')throw Error();const r=await fetch('/api/places',{cache:'no-store'});const d=await r.json();if(request!==revision||!consent.checked)return;enabled=r.ok&&d.enabled===true;if(!enabled)status.textContent=t('placesUnavailable');}
  catch{if(request===revision&&consent.checked)status.textContent=t('placesUnavailable');}
 });
 document.addEventListener('city-language',()=>{fields.forEach(f=>f.close());if(status.textContent)status.textContent=t('placesUnavailable');});
})();
