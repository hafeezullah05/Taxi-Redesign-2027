// Fixed recipients and static acknowledgement copy. Never echo user text into replies.
const receipts={
  de:['Fahrtanfrage eingegangen', 'Vielen Dank für deine Anfrage. Wir prüfen die Verfügbarkeit und melden uns persönlich. Bitte warte auf unsere Zusage, bevor du mit der Abholung rechnest. Für eine kurzfristige Fahrt oder Änderungen ruf uns bitte an.'],
  en:['Ride request received','Thank you for contacting City Taxi Saarbrücken. We’ll check availability and contact you personally. Your ride is only booked once our team confirms your pickup. For urgent requests or changes, please call us.'],
  tr:['Taksi talebiniz alındı','Teşekkür ederiz. Uygunluğu kontrol edip size ulaşacağız. Rezervasyonunuz ekibimizin onayıyla kesinleşir. Acil talepler ve değişiklikler için lütfen arayın.'],
  ar:['استلمنا طلب رحلتك','شكراً لتواصلك معنا. سنتحقق من توفر سيارة ونتصل بك. يكتمل الحجز بعد تأكيد فريقنا فقط. للطلبات العاجلة أو التغييرات اتصل بنا.'],
  fr:['Demande de trajet reçue','Merci pour votre demande. Nous vérifions les disponibilités et vous contacterons personnellement. La course sera réservée après confirmation de notre équipe. Pour une demande urgente ou une modification, appelez-nous.']
};
const dispatchMail='citytaxisaarbruecken@gmail.com';
export function production(env,req){
 const origin='https://citytaxisaarbrucken.de';
 return env.URL?.replace(/\/$/,'')===origin&&new URL(req.url).origin===origin&&(!env.CONTEXT||env.CONTEXT==='production');
}
export function receiptReady(env){
 return env.CTS_RECEIPTS_ENABLED==='true'&&!!env.RESEND_API_KEY&&/^[^\s<>@,]+@citytaxisaarbrucken\.de$/i.test(env.CTS_RECEIPT_FROM||'');
}
async function post(url,token,body,extra={}){
 const res=await fetch(url,{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(4500),
  headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...extra},body:JSON.stringify(body)
 });
 if(!res.ok)throw Error('Provider rejected notification');
 return res.json();
}
async function receipt(data,ref,env){
 if(!receiptReady(env))return false;
 const [subject,body]=receipts[data.lang]||receipts.de;
 const answer=await post('https://api.resend.com/emails',env.RESEND_API_KEY,{
  from:'City Taxi Saarbrücken <'+env.CTS_RECEIPT_FROM+'>',to:[data.email],reply_to:dispatchMail,
  subject:subject+' · '+ref,text:[body,'','City Taxi Saarbrücken · '+ref,'+49 155 607 770 77',dispatchMail].join('\n')
 },{'Idempotency-Key':'receipt/'+ref});
 return !!answer?.id;
}
async function whatsapp(data,ref,env){
 const {WA_GRAPH_VERSION:version,WA_PHONE_NUMBER_ID:sender,WA_ACCESS_TOKEN:token,WA_TEMPLATE:template}=env;
 if(!/^v\d{1,3}\.\d$/.test(version||'')||!/^\d{5,24}$/.test(sender||'')||!token||!/^\w{1,100}$/.test(template||''))return false;
 // The approved short template deliberately excludes names, route and phone.
 const fields=[ref,data.datetime.replace('T',' '),data.passengers,data.vehicle||'Keine Präferenz'];
 if(env.CTS_WA_TRIP_DETAILS==='true')fields.push(data.name,data.phone,data.pickup,data.dropoff);
 const parameters=fields.map(text=>({type:'text',text:text.trim().replace(/\s+/g,' ')}));
 const answer=await post('https://graph.facebook.com/'+version+'/'+sender+'/messages',token,{
  messaging_product:'whatsapp',to:'4915560777077',type:'template',
  template:{name:template,language:{code:'de'},components:[{type:'body',parameters}]}
 });
 return !!answer?.messages?.[0]?.id;
}
// A secondary outage must never ask the rider to resubmit an accepted request.
export async function dispatch(data,ref,env=process.env){
 const result={};
 if(env.CTS_LIVE_ENABLED!=='true')return result;
 const jobs=[];
 if(env.CTS_NOTIFY_ENABLED==='true')jobs.push(['whatsapp',whatsapp]);
 if(data.email&&env.CTS_RECEIPTS_ENABLED==='true')jobs.push(['receipt',receipt]);
 await Promise.all(jobs.map(async ([channel,send])=>{
  try{result[channel]=await send(data,ref,env)}catch{result[channel]=false}
  if(!result[channel])console.warn('City Taxi notification unavailable',channel,ref);
 }));
 return result;
}
