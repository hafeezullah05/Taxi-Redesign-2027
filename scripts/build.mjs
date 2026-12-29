import {mkdir,rm,cp,readFile,writeFile} from 'node:fs/promises';
import {SITE,routes,sourceTranslations,localizeHTML,releaseSettings,sitemap} from './site-html.mjs';
const root=new URL('../',import.meta.url),dist=new URL('dist/',root),release=releaseSettings();
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});
for(const p of ['imprint.html','privacy.html','find-us.html','sources.html','css','js','images'])await cp(new URL(p,root),new URL(p,dist),{recursive:true});
const source=await readFile(new URL('index.html',root),'utf8'),dict=await sourceTranslations(root);
for(const [lang,path] of Object.entries(routes)){
 const dir=new URL('.'+path,dist);await mkdir(dir,{recursive:true});
 await writeFile(new URL('index.html',dir),localizeHTML(source,dict,lang,release));
}
await writeFile(new URL('js/config.js',dist),'window.CT_CONFIG=Object.freeze('+JSON.stringify({live:release.live,reviews:release.live&&process.env.CTS_REVIEWS_ENABLED==='true'&&Boolean(process.env.CTS_GOOGLE_PLACE_ID),receipts:release.live&&process.env.CTS_RECEIPTS_ENABLED==='true'})+');\n');
let find=await readFile(new URL('find-us.html',dist),'utf8');
find=find.replace('</head>','<meta name="description" content="City Taxi Saarbrücken: Standort, Telefonnummer und Kontakt. Taxi rund um die Uhr anfragen."><link rel="canonical" href="'+SITE+'/find-us.html"></head>');
if(release.indexing)find=find.replace('noindex,nofollow','index,follow');
await writeFile(new URL('find-us.html',dist),find);
if(release.indexing){
 await writeFile(new URL('sitemap.xml',dist),sitemap());
 await writeFile(new URL('robots.txt',dist),'User-agent: *\nAllow: /\nSitemap: '+SITE+'/sitemap.xml\n');
}else await writeFile(new URL('robots.txt',dist),'User-agent: *\nAllow: /\n');
const headers=(release.indexing?'':'/*\n  X-Robots-Tag: noindex, nofollow\n')+(release.production?'/*\n  Strict-Transport-Security: max-age=31536000\n':'');
if(headers)await writeFile(new URL('_headers',dist),headers);
console.log('Build ready: dist/ — '+(release.indexing?'indexing enabled':'review / noindex')+'; bookings '+(release.live?'enabled':'disabled'));
