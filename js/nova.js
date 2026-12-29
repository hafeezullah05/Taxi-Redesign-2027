(() => {
const $=id=>document.getElementById(id);
const launch=$('novaLaunch'),panel=$('novaPanel'),messages=$('novaMessages'),input=$('novaInput'),review=$('novaReview'),form=$('novaForm');
const copy={
 tr:{
  hello:'Merhaba, ben Nova. Taksi istemek veya bir soru sormak ister misiniz?',demo:'Bu bir denemedir. Bilgileriniz gönderilmez.',
  prompts:['Sizi nereden alalım?','Nereye gidiyorsunuz?','Sizi ne zaman alalım? (Saarbrücken yerel saati)','Kaç yolcusunuz?','Adınız nedir?','Size hangi numaradan ulaşabiliriz?'],
  send:'Talebi gönder',edit:'Formda düzenle',summary:'Yolculuğunuzu kontrol edin:',fail:'Bir sorun oluştu. Tekrar deneyin veya bizi arayın.',invalid:'Bilgilerinizi kontrol edin. 1–8 yolcu ve en az 6 haneli bir telefon numarası girin.',wait:'Nova yazıyor …',cancel:'Sohbet temizlendi.',starting:'Taksi iste',faq:'Ücret ne kadar?',fare:'Ücret tarifeye ve güzergâha göre değişir. Tahmini tutar için hesaplayıcıyı kullanın. Sorularınız için arayın.',review:'Talebi kontrol et'
 },
 ar:{
  hello:'أهلاً، أنا نوفا. هل تود طلب سيارة أم لديك سؤال؟',demo:'هذه تجربة محلية ولن تُرسل أي بيانات.',
  prompts:['ما عنوان الانطلاق؟','إلى أين تريد الذهاب؟','متى ننطلق؟ (التاريخ والوقت بتوقيت ساربروكن)','كم عدد الركاب؟','ما اسمك؟','ما رقم الهاتف الذي يمكننا الاتصال بك عليه؟'],
  send:'أرسل الطلب',edit:'عدّل في النموذج',summary:'راجع تفاصيل رحلتك:',fail:'حدث خطأ. أعد المحاولة أو اتصل بنا.',invalid:'تحقّق من البيانات. أدخل من راكب واحد إلى ٨ ركاب ورقم هاتف من ٦ أرقام على الأقل.',wait:'نوفا تكتب …',cancel:'مُسحت المحادثة.',starting:'اطلب سيارة',faq:'كم تكلفة الرحلة؟',fare:'تختلف الأجرة حسب التعرفة والمسار. استخدم الحاسبة للحصول على تقدير أو اتصل بنا للاستفسار.',review:'راجع الطلب'
 },
 de:{hello:'Hallo! Ich bin Nova. Möchtest du eine Fahrt anfragen oder hast du eine Frage?',demo:'Du testest Nova lokal. Ich führe dich durch eine Beispielanfrage – es werden keine Daten versendet.',prompts:['Wo sollen wir dich abholen?','Wohin geht die Fahrt?','Wann möchtest du abgeholt werden? (Datum und Uhrzeit, Ortszeit Saarbrücken)','Wie viele Personen fahren mit?','Wie lautet dein Name?','Unter welcher Telefonnummer können wir dich erreichen?'],send:'Anfrage jetzt senden',edit:'Im Formular bearbeiten',summary:'Bitte prüfe deine Fahrtdaten:',fail:'Das hat leider nicht geklappt. Bitte versuche es erneut oder ruf uns an.',invalid:'Bitte gib gültige Fahrtdaten ein. Die Personenanzahl muss zwischen 1 und 8 liegen, die Telefonnummer mindestens 6 Stellen haben.',wait:'Nova schreibt …',cancel:'Chat gelöscht.',starting:'Fahrt anfragen',faq:'Was kostet eine Fahrt?',fare:'Die Kosten hängen vom gültigen Taxitarif und der Strecke ab. Unser Tarifrechner bietet eine unverbindliche Orientierung. Für genaue Fragen ruf uns an.',review:'Anfrage prüfen'},
 en:{hello:'Hi! I’m Nova. Want to request a ride or ask me something?',demo:'You are testing Nova locally. I can guide you through a sample request; no data is sent.',prompts:['Where should we pick you up?','Where are you heading?','When should we pick you up? (Date and time in Saarbrücken)','How many passengers?','What is your name?','What phone number can we reach you on?'],send:'Send request now',edit:'Edit in booking form',summary:'Please review your ride details:',fail:'Something went wrong. Please try again or call us.',invalid:'Please enter valid details. Passenger count must be between 1 and 8 and phone number at least 6 characters.',wait:'Nova is typing …',cancel:'Chat cleared.',starting:'Request a ride',faq:'How much does a ride cost?',fare:'The price depends on the applicable taxi tariff and route. Our fare calculator provides an indicative estimate. Call us with specific questions.',review:'Review request'},
 fr:{hello:'Bonjour ! Je suis Nova. Voulez-vous demander un trajet ou poser une question ?',demo:'Vous testez Nova localement. Je vous guide dans une demande de test ; aucune donnée ne sera envoyée.',prompts:['Où devons-nous vous prendre en charge ?','Quelle est votre destination ?','Quand souhaitez-vous partir ? (Date et heure à Sarrebruck)','Combien de passagers ?','Quel est votre nom ?','À quel numéro pouvons-nous vous joindre ?'],send:'Envoyer la demande',edit:'Modifier dans le formulaire',summary:'Vérifiez votre trajet :',fail:'Une erreur est survenue. Réessayez ou appelez-nous.',invalid:'Indiquez des informations valides : entre 1 et 8 passagers et un téléphone d’au moins 6 caractères.',wait:'Nova écrit …',cancel:'Chat effacé.',starting:'Demander un trajet',faq:'Combien coûte un trajet ?',fare:'Le prix dépend du tarif applicable et du trajet. Notre calculateur fournit une estimation indicative. Appelez-nous pour plus de détails.',review:'Vérifier la demande'}
};
const c=()=>copy[CTS.lang];let history=[],draft={},stage=-1,busy=false,active=false, generation=0,controller=null;
const launchers=[launch,$('bookingNova'),$('heroNova')];
let opener=launch;
const keys=['pickup','dropoff','datetime','passengers','name','phone'];
const labelKeys={pickup:'fieldPickup',dropoff:'fieldDropoff',datetime:'fieldWhen',passengers:'fieldPassengers',name:'fieldName',phone:'fieldPhone',vehicle:'fieldVehicle',notes:'fieldNotes'};
function bubble(value,role='assistant'){let el=document.createElement('div');el.className='nova-bubble '+role;el.dir='auto';el.textContent=value;messages.append(el);messages.scrollTop=messages.scrollHeight;return el}
function open(origin=launch){opener=origin;panel.hidden=false;launchers.forEach(b=>b.setAttribute('aria-expanded','true'));(active?input:$('novaStart')).focus()}
function close(){panel.hidden=true;launchers.forEach(b=>b.setAttribute('aria-expanded','false'));opener.focus({preventScroll:true})}
function reset(){generation++;controller?.abort();controller=null;history=[];draft={};stage=-1;busy=false;active=false;messages.replaceChildren();review.hidden=true;review.replaceChildren();input.disabled=false;form.querySelector('button').disabled=false;$('novaBody').hidden=true;$('novaConsent').hidden=false;input.value='';setStage(-1);}
function setStage(value){stage=value;input.type=!CTS.live&&stage===2?'datetime-local':!CTS.live&&stage===3?'number':!CTS.live&&stage===5?'tel':'text';input.removeAttribute('min');input.removeAttribute('max');input.removeAttribute('step');if(input.type==='datetime-local'){input.min=CTS.berlinNow();input.step=60;}if(input.type==='number'){input.min=1;input.max=8;input.step=1;}input.value='';}
function start(){active=true;$('novaConsent').hidden=true;$('novaBody').hidden=false;bubble(c().hello);if(!CTS.live)bubble(c().demo);let quick=document.createElement('div');quick.className='nova-quick';[c().starting,c().faq].forEach((value,i)=>{let b=document.createElement('button');b.type='button';b.textContent=value;b.onclick=()=>{quick.remove();if(!CTS.live&&i===0){bubble(value,'user');setStage(0);bubble(c().prompts[stage])}else send(value)};quick.append(b)});messages.append(quick);input.focus()}
launchers.forEach(b=>b.addEventListener('click',()=>!panel.hidden&&opener===b?close():open(b)));$('novaClose').onclick=close;$('novaStart').onclick=start;$('novaReset').onclick=()=>{reset();$('novaStart').focus()};$('novaFares').onclick=()=>{close();$('estimateTab').click();$('distanceKm').focus({preventScroll:true})};
$('novaFormLink').onclick=()=>{close();$('pickup').focus()};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)close()});document.addEventListener('city-language',()=>{if(active){reset();if(!panel.hidden)$('novaStart').focus()}});
function showReview(data){draft=data;review.replaceChildren();review.hidden=false;let h=document.createElement('strong');h.textContent=c().summary;review.append(h);let list=document.createElement('div');list.textContent=Object.entries(data).filter(([k,v])=>labelKeys[k]&&v).map(([k,v])=>CTS.t(labelKeys[k])+': '+v).join('\n');review.append(list);let confirm=document.createElement('button');confirm.type='button';confirm.textContent=c().send;let edit=document.createElement('button');edit.type='button';edit.className='edit';edit.textContent=c().edit;
 // Collect the optional receipt address only at review, never in the AI conversation.
 const email=document.createElement('input');
 if(CTS.receipts){
  const label=document.createElement('label');
  label.textContent=CTS.t('emailLabel');
  email.type='email';email.autocomplete='email';email.maxLength=254;
  label.append(email);review.append(label);
 }
 confirm.onclick=async()=>{if(confirm.disabled||CTS.receipts&&!email.reportValidity())return;
 confirm.disabled=true;edit.disabled=true;let token=generation;try{let result=await CTS.submitRide({...data,email:email.value.trim()});if(token!==generation)return;bubble(CTS.rideStatus(result));review.hidden=true;review.replaceChildren();setStage(-1);draft={};history=[]}catch{if(token===generation){bubble(c().fail);confirm.disabled=false;edit.disabled=false}}};
 edit.onclick=()=>{if(email.value.trim())$('email').value=email.value.trim();Object.keys(labelKeys).forEach(k=>{if($(k)&&data[k])$(k).value=k==='datetime'?CTS.normalizeDate(data[k]):data[k]});review.hidden=true;if(data.vehicle||data.notes)$('bookingExtras').open=true;$('vehicle').dispatchEvent(new Event('change'));close();location.hash='booking';$('pickup').focus()};review.append(confirm,edit);confirm.focus();
}
async function send(value){
 if(busy||!value.trim())return;review.hidden=true;bubble(value,'user');input.value='';
 if(!CTS.live){
  if(stage===-1&&/cost|preis|kost|tarif|coût|fare|ücret|fiyat|تكلفة|أجرة|سعر/i.test(value)){bubble(c().fare);return}
  if(stage===-1){setStage(0);bubble(c().prompts[stage]);return}
  if(stage===2){value=CTS.normalizeDate(value);if(!value||value<CTS.berlinNow()){bubble(CTS.t('invalidDate'));return}}
  if(stage===3&&(!Number.isInteger(Number(value))||Number(value)<1||Number(value)>8)){bubble(c().invalid);return}
  if(stage===5)value=CityBooking.digits(value);
  if(stage===5&&!/^\+?[\d\s()./-]{6,40}$/.test(value)){bubble(c().invalid);return}
  draft[keys[stage]]=value;const next=stage+1;setStage(next<keys.length?next:-1);
  if(next<keys.length)bubble(c().prompts[stage]);else{if(CTS.validated(draft))showReview({...draft});else bubble(c().invalid)}
  return;
 }
 busy=true;input.disabled=true;form.querySelector('button').disabled=true;const wait=bubble(c().wait);let token=generation;controller=new AbortController();const activeRequest=controller;let timeout=setTimeout(()=>activeRequest.abort(),18000);
 try{const res=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:value,lang:CTS.lang,history}),signal:controller.signal});if(!res.ok)throw Error();const answer=await res.json();if(token!==generation)return;wait.remove();history.push({role:'user',content:value});if(answer.booking){if(typeof answer.booking.phone==='string')answer.booking.phone=CityBooking.digits(answer.booking.phone);if(!CTS.validated(answer.booking)){history=history.slice(-18);bubble(c().invalid);return}showReview(answer.booking);history.push({role:'assistant',content:c().summary})}else if(typeof answer.reply==='string'&&answer.reply.trim()){bubble(answer.reply);history.push({role:'assistant',content:answer.reply})}else throw Error();history=history.slice(-18)}
 catch{if(token===generation){wait.remove();bubble(c().fail)}}finally{clearTimeout(timeout);if(token===generation){busy=false;input.disabled=false;form.querySelector('button').disabled=false;if(!panel.hidden)input.focus()}}
}
panel.addEventListener('keydown',e=>{
 if(e.key!=='Tab')return;
 const controls=[...panel.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled)')].filter(el=>el.getClientRects().length);
 const first=controls[0],last=controls.at(-1);
 if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});
form.addEventListener('submit',e=>{e.preventDefault();send(input.value)});
})();
