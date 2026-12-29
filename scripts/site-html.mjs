import '../js/tariff.js';
import {readFile} from 'node:fs/promises';
export const SITE='https://citytaxisaarbrucken.de';
export const routes=Object.freeze({de:'/',en:'/en/',fr:'/fr/',tr:'/tr/',ar:'/ar/'});
const meta={
 de:{title:'Taxi Saarbrücken 24/7 | City Taxi – Stadt & Flughafen',description:'City Taxi Saarbrücken: Taxi rund um die Uhr, Stadtfahrten, Flughafentransfers, Kranken- und Geschäftsfahrten. Fahrpreis schätzen und Fahrt anfragen.',locale:'de_DE'},
 en:{title:'Taxi Saarbrücken 24/7 | City Taxi – Airport & City Rides',description:'Book a taxi in Saarbrücken, Germany. City rides, airport transfers, medical and business transport. Estimate your fare or request a ride 24/7.',locale:'en_GB'},
 tr:{title:'Saarbrücken Taksi 7/24 – City Taxi – Şehir içi ve havalimanı',description:'Saarbrücken ve çevresinde şehir içi taksi, havalimanı transferi ve randevular için yolculuklar. Ücret hesaplayın veya 7/24 taksi talep edin.',locale:'tr_TR'},
 ar:{title:'تاكسي ساربروكن على مدار الساعة – رحلات المدينة والمطارات',description:'اطلب سيارة أجرة في ساربروكن وضواحيها، للمدينة والمطار والمواعيد الطبية والعمل. قدّر الأجرة وأرسل طلبك على مدار الساعة.',locale:'ar_DE'},
 fr:{title:'Taxi Sarrebruck 24h/24 | City Taxi – Ville & Aéroports',description:'Taxi à Sarrebruck, Allemagne : trajets en ville, transferts aéroport, déplacements professionnels et médicaux. Estimez le tarif et demandez un trajet.',locale:'fr_FR'}
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const headingKeys=new Set(['heroTitle','servicesTitle','bookingTitle','fareTitle','contactTitle','journeyTitle','airportTitle']);
export function releaseSettings(env=process.env){
 let origin='';try{origin=new URL(env.URL||'').origin}catch{}
 const production=env.CONTEXT==='production'&&origin===SITE;
 return {production,indexing:production&&env.CTS_INDEXING_ENABLED==='true',live:production&&env.CTS_LIVE_ENABLED==='true'};
}
export async function sourceTranslations(root){
 const source=await readFile(new URL('js/redesign.js',root),'utf8');
 const match=source.match(/^const dict=([\s\S]*?);\n/);
 if(!match)throw Error('Missing translation dictionary');
 return JSON.parse(match[1]);
}
export function localizeHTML(html,dict,lang,{indexing=false,live=false}={}){
 const strings=dict[lang],m=meta[lang],canonical=SITE+routes[lang];
 html=html.replace(/<td data-rate="([a-z]+)"><\/td>/g,(_,key)=>'<td data-rate="'+key+'">'+CityTariff.format(CityTariff.rates[key],lang)+'</td>');
 if(!strings||!m)throw Error('Unknown language');
 if(!live)html=html.replace('<body>','<body>\n<div class="preview-banner" id="previewNotice">'+esc(strings.preview)+'</div>');
 html=html.replace(/<html lang="[^"]+">/,'<html lang="'+lang+'"'+(lang==='ar'?' dir="rtl"':'')+'>')
  .replace(/<title>[^<]*<\/title>/,'<title>'+esc(m.title)+'</title>')
  .replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+esc(m.description)+'">')
  .replace(/<meta name="robots" content="[^"]*">/,'<meta name="robots" content="'+(indexing?'index,follow,max-image-preview:large':'noindex,nofollow')+'">')
  .replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="'+canonical+'">')
  .replace(/<link rel="alternate" hreflang="[^"]*"[^>]*>\s*/g,'');
 html=html.replace(/id="langCode">[A-Z]+</,'id="langCode">'+lang.toUpperCase()+'<');
 const alternates=Object.entries(routes).map(([key,path])=>'<link rel="alternate" hreflang="'+key+'" href="'+SITE+path+'">').join('\n');
 const social='<meta property="og:type" content="website">\n<meta property="og:site_name" content="City Taxi Saarbrücken">\n<meta property="og:title" content="'+esc(m.title)+'">\n<meta property="og:description" content="'+esc(m.description)+'">\n<meta property="og:url" content="'+canonical+'">\n<meta property="og:locale" content="'+m.locale+'">\n<meta property="og:image" content="'+SITE+'/images/hero-saar-bridge.jpg">\n<meta name="twitter:card" content="summary_large_image">';
 html=html.replace('</head>',alternates+'\n<link rel="alternate" hreflang="x-default" href="'+SITE+'/">\n'+social+'\n</head>');
 html=html.replace(/<([a-z][\w-]*)([^>]*\bdata-i="([^"]+)"[^>]*)>([\s\S]*?)<\/\1>/gi,(match,tag,attrs,key)=>{
  if(!Object.hasOwn(strings,key))return match;
  const content=headingKeys.has(key)?esc(strings[key]).replace(/&lt;(br|em|\/em)&gt;/g,'<$1>'):esc(strings[key]);
  return '<'+tag+attrs+'>'+content+'</'+tag+'>';
 });
 html=html.replace(/\bdata-i-label="([^"]+)" aria-label="[^"]*"/g,(match,key)=>Object.hasOwn(strings,key)?'data-i-label="'+key+'" aria-label="'+esc(strings[key])+'"':match);
 // Root-relative resources work on every localized path and preserve fragment navigation.
 html=html.replace(/\b(src|href)="((?:images|css|js)\/[^"]+|(?:imprint|privacy|find-us|sources)\.html(?:#[^"]*)?)"/g,'$1="/$2"');
 html=html.replace(/(<a [^>]*data-lang="(de|en|fr|tr|ar)"[^>]*?) aria-current="[^"]*"/g,'$1');
 html=html.replace(/<a ([^>]*data-lang="(de|en|fr|tr|ar)"[^>]*)>/g,(match,attrs,key)=>'<a '+attrs+(key===lang?' aria-current="page"':'')+'>');
 return html;
}
export function sitemap(){
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...Object.values(routes),'/find-us.html'].map(path=>'<url><loc>'+SITE+path+'</loc></url>').join('')+'</urlset>\n';
}
