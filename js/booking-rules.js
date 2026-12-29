(()=>{
'use strict';
// Use the pickup city’s timezone, regardless of the visitor’s device timezone.
function berlinNow(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
 return parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute;
}
function normalizeDate(value){const s=String(value||'').trim().replace(' ','T');if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s))return '';const dt=new Date(s+'Z');if(!Number.isFinite(dt.valueOf())||dt.toISOString().slice(0,16)!==s)return '';
 // A local time skipped during the spring clock change cannot be booked.
 return [1,2].some(offset=>berlinNow(new Date(dt.valueOf()-offset*3600000))===s)?s:''}
function digits(value){
 return String(value??'').replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15));
}
function phoneValid(v){const s=String(v||'').trim();return /^\+?[\d\s()./-]{6,40}$/.test(s)&&s.replace(/\D/g,'').length>=6&&s.replace(/\D/g,'').length<=15}
function validated(data){
 if(!data||typeof data!=='object')return false;
 const limits={name:100,phone:40,pickup:240,dropoff:240,datetime:16,passengers:1,vehicle:40,notes:400,email:254,lang:2},optional=new Set(['vehicle','notes','email','lang']);
 for(const [key,limit] of Object.entries(limits)){
  const value=data[key];
  if(value===undefined&&optional.has(key))continue;
  if(typeof value!=='string'||value.length>limit||/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(value)||(!optional.has(key)&&!value.trim()))return false;
 }
 if(data.lang!==undefined&&!['de','en','fr','tr','ar'].includes(data.lang))return false;
 if(data.email&&!/^[A-Za-z0-9_+.%'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(data.email))return false;
 const date=normalizeDate(data.datetime);
 if(['name','phone','pickup','dropoff'].some(key=>/[\r\n]/.test(data[key])))return false;
 if(data.pickup.trim().toLowerCase()===data.dropoff.trim().toLowerCase())return false;
 return phoneValid(data.phone)&&date!==''&&date>=berlinNow()&&/^[1-8]$/.test(data.passengers)&&['','VW Touran','Mercedes-Benz E-Klasse 200'].includes(data.vehicle||'')&&!(data.vehicle?.includes('Mercedes')&&Number(data.passengers)>4);
}
globalThis.CityBooking=Object.freeze({digits,berlinNow,normalizeDate,phoneValid,validated});
})();
