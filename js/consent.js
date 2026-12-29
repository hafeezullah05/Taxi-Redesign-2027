(()=>{
 'use strict';
 const id=key=>document.getElementById(key);
 const banner=id('cookieBanner'),content=id('cookieContent'),settings=id('cookieSettings');
 const dialog=id('cookieDialog'),current=id('cookieCurrent'),checkbox=id('placesConsent');
 const key='citytaxi.privacy',version=1,lifetime=180*86400000;
 let choice=null;
 function read(){
  try{
   const raw=localStorage.getItem(key);
   if(!raw)return null;
   const data=JSON.parse(raw);
   if(data?.version===version&&typeof data.google==='boolean'&&Number.isSafeInteger(data.expires)
     &&data.expires>Date.now()&&data.expires<=Date.now()+lifetime)return data;
   localStorage.removeItem(key);
  }catch{/* Storage blocked or malformed. Never assume consent. */}
  return null;
 }
 function allowed(){return choice?.google===true&&choice.expires>Date.now()}
 function label(){
  current.textContent=window.CTS.t(allowed()?'cookieCurrentYes':'cookieCurrentNo');
 }
 function apply(next){
  choice=next;
  checkbox.checked=checkbox.defaultChecked=allowed();
  banner.hidden=!!choice||dialog.open;
  label();
  document.dispatchEvent(new CustomEvent('city-consent'));
 }
 function save(google){
  const next={version,google,expires:Date.now()+lifetime};
  let saved=false;
  try{
   localStorage.setItem(key,JSON.stringify(next));saved=true;
  }catch{try{localStorage.removeItem(key)}catch{}}
  const moveFocus=banner.contains(document.activeElement);
  apply(next);
  if(!saved)id('cookieFeedback').textContent=window.CTS.t('cookieTemporary');
  if(dialog.open)dialog.close();
  else if(moveFocus)id('main').focus({preventScroll:true});
 }
 function open(){
  if(dialog.open)return;
  banner.hidden=true;dialog.append(content);current.hidden=false;
  label();dialog.showModal();
 }
 dialog.addEventListener('close',()=>{
  banner.append(content);banner.hidden=!!choice;current.hidden=true;
  if(location.hash==='#privacy-settings'&&location.protocol!=='file:')history.replaceState(null,'',location.pathname+location.search);
 });
 id('cookieClose').addEventListener('click',()=>dialog.close());
 id('cookieReject').addEventListener('click',()=>save(false));
 id('cookieAllow').addEventListener('click',()=>save(true));
 settings.hidden=false;
 settings.addEventListener('click',open);
 checkbox.addEventListener('change',()=>save(checkbox.checked));
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(read())});
 const checkExpiry=()=>{if(choice&&choice.expires<=Date.now())apply(read())};
 document.addEventListener('visibilitychange',checkExpiry);
 window.addEventListener('pageshow',e=>{if(e.persisted)apply(read())});
 document.addEventListener('city-language',label);
 window.addEventListener('hashchange',()=>{if(location.hash==='#privacy-settings')open()});
 window.CTS.googleAllowed=allowed;
 apply(read());
 if(location.hash==='#privacy-settings')open();
})();
