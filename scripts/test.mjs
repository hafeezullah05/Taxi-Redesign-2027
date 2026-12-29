import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import vm from 'node:vm';
import {setTimeout as delay} from 'node:timers/promises';
import chat from '../netlify/functions/chat.js';
import notify from '../netlify/functions/notify.js';
import reviews from '../netlify/functions/reviews.js';
import places from '../netlify/functions/places.js';
await import('../js/tariff.js');

test('2027 regulated tariff, day and night, waiting and surcharge',()=>{
 const calc=CityTariff.estimate;
 assert.equal(calc(0),5.3);
 assert.ok(Math.abs(calc(3)-15.5)<1e-8);
 assert.ok(Math.abs(calc(10)-37.2)<1e-8);
 assert.ok(Math.abs(calc(10,'night')-37.9)<1e-8);
 assert.ok(Math.abs(calc(20,'day',true,60)-121.2)<1e-8);
 assert.throws(()=>calc(-1),RangeError);
 assert.ok(Math.abs(calc(168)-479.6)<1e-8);
 assert.ok(Math.abs(calc(500)-1409.2)<1e-8);
});
test('all local HTML asset paths exist; no external embeds or scripts',async()=>{
 for(const page of ['index.html','imprint.html','privacy.html','find-us.html','sources.html']){
  const html=await readFile(new URL('../'+page,import.meta.url),'utf8');
  for(const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
   if(/^(https?:|tel:|mailto:|#)/.test(url)||['/','/en/','/fr/','/tr/','/ar/'].includes(url))continue;
   await access(new URL('../'+decodeURIComponent(url.split('#')[0].split('?')[0]).replace(/^\//,''),import.meta.url));
  }
  assert.doesNotMatch(html,/<(?:script|iframe)[^>]+src="https?:/);
 }
});
test('local frontend is non-live, all languages work and no network request is made',async()=>{
 const nodes=new Map();
 function node(id){if(!nodes.has(id))nodes.set(id,{value:({distance:'10',distanceKm:'10',waiting:'0'}[id]||''),checked:false,hidden:false,dataset:{},textContent:'',classList:{toggle(){}},addEventListener(){},setAttribute(){},querySelector(){return node('button')},querySelectorAll(){return []}});return nodes.get(id)}
 let requestCount=0;
 const ctx=vm.createContext({console,URL,URLSearchParams,Intl,Date,Number,Object,Set,Math,Promise,setTimeout,CustomEvent:class{},location:{hostname:'localhost',protocol:'http:',href:'http://localhost:5173/?lang=en',search:'?lang=en'},history:{replaceState(){}},document:{getElementById:node,createElement:()=>node('preview'),body:{prepend(){}},documentElement:{},querySelectorAll(){return []},addEventListener(){},dispatchEvent(){}},window:{CT_CONFIG:{live:true}},fetch(){requestCount++;throw Error('Network forbidden')}});
 vm.runInContext(await readFile(new URL('../js/tariff.js',import.meta.url),'utf8'),ctx);
 vm.runInContext(await readFile(new URL('../js/booking-rules.js',import.meta.url),'utf8'),ctx);
 vm.runInContext(await readFile(new URL('../js/redesign.js',import.meta.url),'utf8'),ctx);
 assert.equal(ctx.window.CTS.live,false);
 assert.equal(ctx.window.CTS.lang,'en');
 assert.equal(node('estimatedFare').textContent,'€37.20');
 node('distanceKm').value='168';vm.runInContext('syncFareDistance()',ctx);
 assert.equal(node('estimatedFare').textContent,'€479.60');
 assert.equal(node('distance').max,'300');
 node('distanceKm').value='500';vm.runInContext('syncFareDistance()',ctx);
 assert.equal(node('estimatedFare').textContent,'€1,409.20');
 assert.equal(node('distance').max,'500');
 assert.equal(node('distance').value,'500');
 node('distanceKm').value='-1';vm.runInContext('syncFareDistance()',ctx);
 assert.equal(node('estimatedFare').textContent,'—');
 assert.equal(node('distanceError').hidden,false);
 node('distanceKm').value='';vm.runInContext('syncFareDistance()',ctx);
 assert.equal(node('estimatedFare').textContent,'—');
 node('distanceKm').value='10';vm.runInContext('syncFareDistance()',ctx);
 assert.equal(node('estimatedFare').textContent,'€37.20');

 const future=new Date(Date.now()+86400000*2);const valid={name:'Test',phone:'+49 1234567',pickup:'A',dropoff:'B',datetime:ctx.window.CTS.berlinNow(future),passengers:'2',vehicle:'',notes:''};
 assert.equal(ctx.window.CTS.validated(valid),true);
 assert.equal(ctx.window.CTS.normalizeDate('2027-02-30T12:00'),'');
 assert.equal(ctx.window.CTS.normalizeDate('2027-01-02 12:00'),'2027-01-02T12:00');
 assert.equal(ctx.window.CTS.validated({...valid,datetime:'2020-01-01T10:00'}),false);
 assert.equal(ctx.window.CTS.validated({...valid,phone:'------'}),false);
 assert.equal(ctx.window.CTS.berlinNow(new Date('2027-07-01T12:00Z')),'2027-07-01T14:00');

 assert.equal(ctx.window.CTS.validated({...valid,passengers:'5',vehicle:'Mercedes'}),false);
 assert.equal((await ctx.window.CTS.submitRide(valid)).demo,true);
 assert.equal(requestCount,0);
 vm.runInContext("setLang('fr');setLang('tr');setLang('ar');",ctx);
 assert.equal(ctx.window.CTS.lang,'ar');assert.equal(ctx.document.documentElement.dir,'rtl');
 vm.runInContext("setLang('de')",ctx);assert.equal(ctx.document.documentElement.dir,'ltr');
});
test('live Netlify functions disabled without explicit release configuration',async()=>{
 delete process.env.CTS_LIVE_ENABLED;
 const req=new Request('http://localhost/api/chat',{method:'POST',body:JSON.stringify({message:'Test',lang:'en'})});
 assert.equal((await chat(req)).status,503);
 assert.equal((await chat(new Request('http://localhost/api/chat'))).status,405);
 assert.equal((await notify(new Request('http://localhost/api/notify',{method:'POST'}))).status,503);
});
test('local HTTP server serves website and blocks source secrets',async()=>{
 const port=18573, server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
 try{
  let res;
  for(let i=0;i<30;i++){try{res=await fetch('http://127.0.0.1:'+port+'/');break}catch{await delay(100)}}
  assert.equal(res?.status,200);
  assert.match(await res.text(),/Nova/);
  for(const [path,lang] of [['index.html','de'],['ar/','ar'],['tr','tr'],['?lang=ar','ar']]){
   const page=await fetch('http://127.0.0.1:'+port+'/'+path);
   assert.equal(page.status,200);assert.ok((await page.text()).includes('<html lang="'+lang+'"'));
  }
  assert.equal((await fetch('http://127.0.0.1:'+port+'/js/tariff.js')).status,200);
  const paypal=await fetch('http://127.0.0.1:'+port+'/images/payments/paypal.svg');assert.equal(paypal.status,200);assert.equal(paypal.headers.get('content-type'),'image/svg+xml');
  assert.equal((await fetch('http://127.0.0.1:'+port+'/.git/config')).status,404);
  assert.equal((await fetch('http://127.0.0.1:'+port+'/.env.example')).status,404);
  assert.equal((await fetch('http://127.0.0.1:'+port+'/api/chat')).status,404);
  assert.deepEqual(await (await fetch('http://127.0.0.1:'+port+'/api/places')).json(),{enabled:false});
 }finally{server.kill()}
});

test('landmark journey rotates real photo scenes, responds to selection and respects reduced motion',async()=>{
 const listeners=new Map(),nodes=new Map(),timers=new Map();let seq=0;
 function node(id){if(!nodes.has(id)){const classes=new Set();nodes.set(id,{textContent:'',hidden:false,classes,classList:{toggle(c,on){on?classes.add(c):classes.delete(c)},add(c){classes.add(c)},remove(c){classes.delete(c)}},addEventListener(e,fn){listeners.set(id+':'+e,fn)},setAttribute(k,v){this[k]=v},querySelector(){return node('car')}})}return nodes.get(id)}
 const buttons=[node('benz'),node('touran')],slides=[node('slide0'),node('slide1')],places=Array.from({length:7},(_,i)=>node('place'+i)),photos=Array.from({length:7},(_,i)=>node('photo'+i));
 const reduced={matches:true,addEventListener(e,fn){listeners.set('reduced:'+e,fn)}};
 const ctx=vm.createContext({window:{CTS:{t:k=>k}},matchMedia:()=>reduced,document:{getElementById:node,querySelectorAll:s=>({'[data-vehicle]':buttons,'.vehicle-slide':slides,'[data-landmark-select]':places,'[data-landmark-photo]':photos}[s]),addEventListener(e,fn){listeners.set('document:'+e,fn)}},setInterval:fn=>{timers.set(++seq,fn);return seq},clearInterval:id=>timers.delete(id)});
 vm.runInContext(await readFile(new URL('../js/motion.js',import.meta.url),'utf8'),ctx);
 assert.equal(timers.size,0);assert.equal(node('journeyMotion')['aria-pressed'],'true');assert.equal(node('journeyLandmarkName').textContent,'Ludwigskirche');
 listeners.get('touran:click')();assert.equal(buttons[1]['aria-pressed'],'true');
 listeners.get('place5:click')();assert.equal(node('journeyLandmarkName').textContent,'Europa-Galerie');
 listeners.get('place6:click')();assert.equal(node('journeyLandmarkName').textContent,'Saarbrücken-Burbach');
 listeners.get('place2:click')();assert.equal(node('journeyLandmarkName').textContent,'Alte Brücke');assert.equal(photos[2]['aria-hidden'],'false');
 listeners.get('replayJourney:click')();assert.equal(node('journeyMotion')['aria-pressed'],'false');assert.equal(node('journeyLandmarkName').textContent,'Ludwigskirche');
 listeners.get('car:animationiteration')({animationName:'city-ride'});assert.equal(node('journeyLandmarkName').textContent,'St. Johanner Markt');
 listeners.get('journeyMotion:click')();assert.equal(node('journeyMotion')['aria-pressed'],'true');assert.ok(node('cityJourney').classes.has('motion-paused'));
});
test('airport experience selects each real destination, updates estimates and booking, and honors reduced motion',async()=>{
 const nodes=new Map(), listeners=new Map(), classes=new Set(), calls={focused:false};
 const makeNode=id=>({textContent:'',src:'',href:'',value:'',alt:'',classList:{add(c){classes.add(c)},remove(c){classes.delete(c)},toggle(c,active){if(active)classes.add(c);else classes.delete(c)}},setAttribute(name,value){this[name]=value},addEventListener(type,fn){listeners.set(id+':'+type,fn)},focus(){calls.focused=true},getContext(){return new Proxy({}, {get(){return ()=>{}},set(){return true}})}});
 const get=id=>{if(!nodes.has(id))nodes.set(id,makeNode(id));return nodes.get(id)};
 const buttons=['SCN','LUX','HHN','FRA','ETZ'].map(code=>Object.assign(makeNode(code),{dataset:{airportSelect:code}}));
 const section=get('section'),location={hash:''},ctx=vm.createContext({window:{CTS:{lang:'en',t:k=>k}},document:{querySelector:()=>section,querySelectorAll:()=>buttons,getElementById:get,addEventListener(){}},matchMedia:()=>({matches:true,addEventListener(){}}),location,Intl,Object,Math});
 vm.runInContext(await readFile(new URL('../js/airports.js',import.meta.url),'utf8'),ctx);
 assert.equal(get('airportName').textContent,'Saarbrücken');
 assert.equal(get('airportMotion')['aria-pressed'],'true');
 for(const [code,name,price] of [['LUX','Luxembourg',280],['HHN','Frankfurt-Hahn',300],['FRA','Frankfurt Main',480],['ETZ','Metz-Nancy',245],['SCN','Saarbrücken',45]]){
  listeners.get(code+':click')();
  assert.equal(get('airportName').textContent,name);
  assert.equal(get('airportPhoto').src,'/images/airports/'+code.toLowerCase()+'.jpg');
  assert.match(get('airportPrice').textContent,new RegExp(String(price)));
  assert.ok(get('airportPhoto').alt.includes(name.split(' ')[0])||code==='FRA');
 }
 listeners.get('FRA:click')(); listeners.get('airportBook:click')();
 assert.equal(get('dropoff').value,'Frankfurt Main Airport (FRA)');
 assert.equal(location.hash,'booking');assert.equal(calls.focused,true);
 assert.equal(get('airportRevealDistance').textContent,get('airportDistance').textContent);
 assert.equal(get('airportRevealTime').textContent,get('airportTime').textContent);
 assert.equal(get('airportRevealPrice').textContent,get('airportPrice').textContent);
 listeners.get('airportFrom:click')();listeners.get('airportBook:click')();
 assert.equal(get('passOrigin').textContent,'FRA');assert.equal(get('airportCode').textContent,'SB');
 assert.equal(get('airportRoadStart').textContent,'FRA');assert.equal(get('airportRoadCode').textContent,'SAARBRÜCKEN');
 assert.equal(get('pickup').value,'Frankfurt Main Airport (FRA)');assert.equal(get('dropoff').value,'');
 listeners.get('airportMotion:click')();
 assert.equal(get('airportMotion')['aria-pressed'],'false');assert.ok(classes.has('motion-opt-in'));
});


test('all fleet and airport vehicle images include the original logo door decal',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const branded=[...html.matchAll(/<span class="branded-car branded-car--(?:benz|touran)">[\s\S]*?<span class="car-decal" aria-hidden="true"><img src="images\/logo%20png.png" alt=""><\/span>(?:<span class="airport-wheel[^"]*"><\/span>)*<\/span>/g)];
 assert.equal(branded.length,4,'two hero cars, city and airport transfers');
 assert.equal((html.match(/class="car-photo"/g)||[]).length,4);
});

test('airport route keeps the side-on fleet car horizontal and respects motion preferences',async()=>{
 const css=await readFile(new URL('../css/2027.css',import.meta.url),'utf8');
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/airport-journey-car[\s\S]*?images\/VW-Touran\.webp/);
 assert.match(css,/\.airport-journey-car \.car-photo\{transform:scaleX\(-1\)\}/);
 assert.match(css,/@keyframes airport-car\{0%\{left:/);
 assert.match(css,/airport-wheel-spin/);
 assert.match(css,/prefers-reduced-motion:reduce[\s\S]*?airport-route-plane/);
 assert.doesNotMatch(html,/id="airportPlane"/);
});

test('paint-like transparent branding and horizontal city ride',async()=>{
 const css=await readFile(new URL('../css/2027.css',import.meta.url),'utf8');
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.match(css,/\.branded-car \.car-decal\{[^}]*background:transparent/);
 assert.match(css,/mix-blend-mode:multiply/);
 assert.match(css,/mask:url\('\.\.\/images\/logo%20png\.png'\)/);
 assert.match(css,/@keyframes city-ride\{[^}]*left:/);
 assert.equal([...html.matchAll(/data-landmark-photo=/g)].length,7);
 assert.doesNotMatch(html,/journeyCanvas/);
});


test('city rides and services precede booking with direct access from the hero',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const css=await readFile(new URL('../css/2027.css',import.meta.url),'utf8');
 const order=[...html.matchAll(/<section [^>]*?id="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(order,['home','journey','services','airports','booking','fares','payment','reviews','faq','contact']);
 assert.ok(html.slice(html.indexOf('id="home"'),html.indexOf('id="journey"')).includes('href="#booking"'));
 assert.doesNotMatch(html,/class="fleet-grid"/);
 for(const place of ['Saarbrücken Hauptbahnhof','Europa-Galerie, Trierer Straße 1, Saarbrücken','Apartment Club, Bahnhofstraße 37, Saarbrücken','Saarbrücken-Burbach']){
  assert.ok(html.includes('data-place="'+place+'"'),place);
 }
 assert.match(html,/id="bookingNova"/);assert.match(html,/class="mobile-actions"/);assert.match(html,/id="faq"/);
 assert.match(css,/@keyframes airport-reveal/);assert.match(css,/prefers-reduced-motion:reduce[\s\S]*airport-reveal-grid/);
});

test('Nova local ride flow collects a valid date, builds review and never submits automatically',async()=>{
 const listeners=new Map(),nodes=new Map();let sends=0;
 function node(id){if(!nodes.has(id))nodes.set(id,{children:[],textContent:'',value:'',type:'text',hidden:false,disabled:false,setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},focus(){},append(...children){this.children.push(...children)},replaceChildren(){this.children=[]},remove(){},addEventListener(e,fn){listeners.set(id+':'+e,fn)},querySelector(){return node('formButton')}});return nodes.get(id)}
 let elem=0;const CTS={lang:'en',live:false,rideStatus:()=> 'demoSuccess',t:k=>k,berlinNow:()=> '2027-01-01T00:00',normalizeDate:v=>v,validated:d=>!!d.name&&!!d.phone&&!!d.pickup&&!!d.dropoff&&!!d.datetime&&!!d.passengers,submitRide:async()=>{sends++;return {demo:true}}};
 const ctx=vm.createContext({CTS,CityBooking:{digits:v=>v},document:{getElementById:node,createElement:()=>node('dynamic'+(++elem)),addEventListener(){}},location:{hash:''},Math,Number});
 vm.runInContext(await readFile(new URL('../js/nova.js',import.meta.url),'utf8'),ctx);
 listeners.get('bookingNova:click')();assert.equal(node('novaPanel').hidden,false);
 node('novaStart').onclick();
 const quick=node('novaMessages').children.find(e=>e.className==='nova-quick');quick.children[0].onclick();
 const input=node('novaInput'),advance=value=>{input.value=value;listeners.get('novaForm:submit')({preventDefault(){}})};
 advance('Saarbrücken Hbf');advance('Europa-Galerie');assert.equal(input.type,'datetime-local');
 advance('2027-01-02T12:30');assert.equal(input.type,'number');advance('2');advance('Test Customer');advance('+49123456789');
 const review=node('novaReview');assert.equal(review.hidden,false);assert.equal(sends,0);assert.match(review.children[1].textContent,/2027-01-02T12:30/);
 await review.children.find(c=>c.textContent==='Send request now').onclick();assert.equal(sends,1);
});

test('quick contact menu, scroll-to-top, and real contact links work without network calls',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const block=html.slice(html.indexOf('id="quickContact"'),html.indexOf('id="novaLaunch"'));
 assert.match(block,/href="https:\/\/wa.me\/4915560777077"/);
 assert.match(block,/href="tel:\+4915560777077"/);
 assert.match(block,/href="mailto:citytaxisaarbruecken@gmail.com"/);
 const events=new Map(),nodes=new Map();let scrolled=null,reduce=false;
 function node(id){if(!nodes.has(id))nodes.set(id,{hidden:['quickContactMenu','novaPanel','backToTop'].includes(id),focus(){this.focused=true},setAttribute(k,v){this[k]=v},addEventListener(e,fn){events.set(id+':'+e,fn)},contains(t){return t===node('quickContactToggle')},querySelectorAll(){return [node('whatsapp'),node('call'),node('email')]},click(){this.hidden=true}});return nodes.get(id)}
 const win={scrollY:0,innerHeight:800,addEventListener(e,fn){events.set('window:'+e,fn)},scrollTo(v){scrolled=v},matchMedia:()=>({matches:reduce})};
 const ctx=vm.createContext({window:win,document:{getElementById:node,querySelector:()=>node('brand'),addEventListener(e,fn){events.set('document:'+e,fn)}},Math});
 vm.runInContext(await readFile(new URL('../js/quick-actions.js',import.meta.url),'utf8'),ctx);
 const menu=node('quickContactMenu'),toggle=node('quickContactToggle'),top=node('backToTop');
 assert.equal(menu.hidden,true);assert.equal(top.hidden,true);
 events.get('quickContactToggle:click')();assert.equal(menu.hidden,false);assert.equal(toggle['aria-expanded'],'true');
 events.get('document:keydown')({key:'Escape',preventDefault(){}});assert.equal(menu.hidden,true);assert.equal(toggle.focused,true);
 events.get('quickContactToggle:click')();events.get('document:click')({target:node('outside')});assert.equal(menu.hidden,true);
 events.get('quickContactToggle:click')();events.get('whatsapp:click')();assert.equal(menu.hidden,true);
 win.scrollY=700;events.get('window:scroll')();assert.equal(top.hidden,false);
 events.get('backToTop:click')();assert.equal(scrolled.top,0);assert.equal(scrolled.behavior,'smooth');
 reduce=true;events.get('backToTop:click')();assert.equal(scrolled.behavior,'instant');assert.equal(node('brand').focused,true);
});

test('Places API is opt-in, rejects cross-origin requests and only sends address queries to Google',async()=>{
 const oldEnabled=process.env.CTS_PLACES_ENABLED,oldKey=process.env.GOOGLE_PLACES_API_KEY,oldFetch=globalThis.fetch;
 const url='https://example.test/api/places';
 const make=(input='Trierer Straße',origin='https://example.test')=>new Request(url,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({input,lang:'de'})});
 try{
  process.env.CTS_PLACES_ENABLED='false';delete process.env.GOOGLE_PLACES_API_KEY;
  assert.deepEqual(await (await places(new Request(url))).json(),{enabled:false});
  assert.equal((await places(make())).status,503);
  process.env.CTS_PLACES_ENABLED='true';process.env.GOOGLE_PLACES_API_KEY='mock-key';
  assert.equal((await places(make('Trierer Straße','https://other.example'))).status,403);
  assert.equal((await places(make('ab'))).status,400);
  globalThis.fetch=async (target,options)=>{
   assert.equal(target,'https://places.googleapis.com/v1/places:autocomplete');
   assert.equal(options.headers['X-Goog-Api-Key'],'mock-key');
   assert.equal(options.headers['X-Goog-FieldMask'],'suggestions.placePrediction.text.text');
   const body=JSON.parse(options.body);assert.equal(body.input,'Trierer Straße');assert.equal(body.languageCode,'de');assert.equal(body.locationBias.circle.radius,50000);
   return Response.json({suggestions:[{placePrediction:{text:{text:'Trierer Straße, Saarbrücken'}}}]});
  };
  const result=await places(make());assert.equal(result.status,200);assert.deepEqual(await result.json(),{suggestions:['Trierer Straße, Saarbrücken']});
 }finally{globalThis.fetch=oldFetch;if(oldEnabled===undefined)delete process.env.CTS_PLACES_ENABLED;else process.env.CTS_PLACES_ENABLED=oldEnabled;if(oldKey===undefined)delete process.env.GOOGLE_PLACES_API_KEY;else process.env.GOOGLE_PLACES_API_KEY=oldKey}
});

test('payment section preserves original payment options, vouchers and honest trust information',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const block=html.slice(html.indexOf('id="payment"'),html.indexOf('id="faq"'));
 for(const key of ['paymentCash','paymentCard','paymentContactless','paymentPaypalDesc','paymentDB','paymentNoCard','paymentReceipt'])assert.match(block,new RegExp('data-i="'+key+'"'));
 assert.doesNotMatch(block,/<form|<input|<iframe|<script/);
 assert.match(block,/href="tel:\+4915560777077"/);
 const translations=await readFile(new URL('../js/redesign.js',import.meta.url),'utf8');
 assert.equal((translations.match(/"paymentKicker":/g)||[]).length,5);
 assert.match(html,/href="#payment"/);
});

test('interactive journey explorer personalizes choices, protects existing data and never submits a ride',async()=>{
 const nodes=new Map(), listeners=new Map(), classes=new Set(), calls={airport:'',direction:'',submit:0};
 function get(id){
  if(!nodes.has(id))nodes.set(id,{value:({serviceAirportDestination:'SCN',serviceAirportDirection:'to',serviceMedicalReturn:'oneway',serviceSchoolFrequency:'once'}[id]||''),checked:false,hidden:false,textContent:'',src:'',dataset:{},classList:{add(){},remove(){},toggle(){}},setAttribute(key,value){this[key]=value},addEventListener(type,fn){listeners.set(id+':'+type,fn)},focus(){this.focused=true},click(){calls.direction=id},submit(){calls.submit++}});
  return nodes.get(id);
 }
 const buttons=['city','airport','business','medical','school'].map(key=>Object.assign(get(key),{dataset:{service:key}}));
 const location={hash:''},airport={photo:'fra',location:'FRANKFURT · DE',name:'Frankfurt Main',booking:'Frankfurt Main Airport (FRA)',km:168,minutes:120,price:480,author:'Yuezhi Huang',source:'FRA_T3_2024.jpg',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0'};
 const ctx=vm.createContext({window:{CTS:{lang:'en',t:k=>k,airports:{FRA:airport}}},document:{getElementById:get,querySelectorAll:()=>buttons,querySelector(s){return {click(){calls.airport=s}}},addEventListener(type,fn){listeners.set('document:'+type,fn)}},location,Intl,Object,Math,encodeURIComponent});
 vm.runInContext(await readFile(new URL('../js/services.js',import.meta.url),'utf8'),ctx);
 assert.equal(get('city')['aria-pressed'],'true');assert.equal(get('serviceCityOptions').hidden,false);assert.equal(get('serviceAirportOptions').hidden,true);
 get('serviceCityDestination').value='Saarbrücken Hauptbahnhof';
 listeners.get('serviceContinue:click')();assert.equal(get('dropoff').value,'Saarbrücken Hauptbahnhof');assert.equal(location.hash,'booking');assert.equal(get('pickup').focused,true);
 listeners.get('airport:click')();assert.equal(get('airport')['aria-pressed'],'true');assert.equal(get('serviceAirportOptions').hidden,false);
 get('serviceAirportDestination').value='FRA';listeners.get('serviceAirportDestination:change')();
 assert.equal(get('servicePhoto').src,'/images/airports/fra.jpg');assert.equal(get('serviceAirportKm').textContent,'≈ 168 km');assert.match(get('serviceAirportPrice').textContent,/480/);
 listeners.get('serviceContinue:click')();assert.equal(get('dropoff').value,'Saarbrücken Hauptbahnhof');assert.equal(get('serviceConflict').hidden,false);
 listeners.get('serviceKeep:click')();assert.equal(get('dropoff').value,'Saarbrücken Hauptbahnhof');
 listeners.get('serviceContinue:click')();listeners.get('serviceContinue:click')();assert.equal(get('dropoff').value,'Frankfurt Main Airport (FRA)');
 get('serviceAirportDirection').value='from';listeners.get('serviceAirportDirection:change')();
 listeners.get('serviceCompare:click')();assert.equal(calls.airport,'[data-airport-select="FRA"]');assert.equal(calls.direction,'airportFrom');
 listeners.get('serviceContinue:click')();assert.equal(get('serviceConflict').hidden,false);assert.equal(get('pickup').value,'');listeners.get('serviceContinue:click')();assert.equal(get('pickup').value,'Frankfurt Main Airport (FRA)');assert.equal(get('dropoff').value,'');
 listeners.get('business:click')();get('serviceReceipt').checked=true;get('notes').value='Luggage';
 listeners.get('serviceContinue:click')();assert.equal(get('notes').value,'Luggage\nserviceReceiptNote');assert.equal(get('bookingExtras').open,true);
 listeners.get('medical:click')();get('serviceMedicalReturn').value='return';listeners.get('serviceContinue:click')();assert.match(get('notes').value,/serviceReturnNote/);assert.doesNotMatch(get('notes').value,/medical/i);
 listeners.get('school:click')();get('serviceSchoolFrequency').value='recurring';listeners.get('serviceContinue:click')();assert.match(get('notes').value,/serviceRecurringNote/);
 assert.equal(calls.submit,0);
});

test('localized pages are crawlable without JavaScript and release indexing requires explicit approval',async()=>{
 const {sourceTranslations,localizeHTML,releaseSettings,sitemap}=await import('./site-html.mjs');
 const root=new URL('../',import.meta.url),dict=await sourceTranslations(root),source=await readFile(new URL('index.html',root),'utf8');
 const env={CONTEXT:'production',URL:'https://citytaxisaarbrucken.de',CTS_INDEXING_ENABLED:'true',CTS_LIVE_ENABLED:'true'};
 assert.deepEqual(releaseSettings(env),{production:true,indexing:true,live:true});
 assert.equal(releaseSettings({...env,CONTEXT:'deploy-preview'}).indexing,false);
 assert.equal(releaseSettings({...env,URL:'https://preview.netlify.app'}).live,false);
 assert.equal(releaseSettings({...env,CTS_INDEXING_ENABLED:'false'}).indexing,false);
 for(const [lang,path,heading] of [['de','/','Taxi Saarbrücken'],['en','/en/','Taxi Saarbrücken'],['fr','/fr/','Taxi Sarrebruck'],['tr','/tr/','Saarbrücken Taksi'],['ar','/ar/','تاكسي ساربروكن']]){
  const html=localizeHTML(source,dict,lang);
  assert.match(html,new RegExp('<html lang="'+lang+'"'+(lang==='ar'?' dir="rtl"':'')+'>'));
  assert.ok(html.includes('href="https://citytaxisaarbrucken.de'+path+'"'));
  assert.match(html,new RegExp('<h1[^>]*>'+heading));
  assert.match(html,/name="robots" content="noindex,nofollow"/);
  assert.match(html,/<a href="\/en\/" data-lang="en"/);
  assert.match(html,/<a href="\/fr\/" data-lang="fr"/);
  assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
  const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.ok(schema['@graph'].some(n=>n['@type']==='TaxiService'));
  for(const [,asset] of html.matchAll(/(?:src|href)="(\/(?:images|css|js)\/[^"]+)"/g))await access(new URL('.'+decodeURIComponent(asset),root));
  assert.match(localizeHTML(source,dict,lang,{indexing:true}),/name="robots" content="index,follow,max-image-preview:large"/);
 }
 assert.match(sitemap(),/https:\/\/citytaxisaarbrucken\.de\/en\//);
 assert.match(sitemap(),/https:\/\/citytaxisaarbrucken\.de\/fr\//);
});

test('Nova rejects cross-origin and oversized requests before calling the metered provider',async()=>{
 const live=process.env.CTS_LIVE_ENABLED,key=process.env.ANTHROPIC_Secret_API_KEY,original=globalThis.fetch;
 let calls=0;
 const make=(body,headers={})=>new Request('https://example.test/api/chat',{method:'POST',headers:{origin:'https://example.test','content-type':'application/json',...headers},body:JSON.stringify(body)});
 const valid={message:'Hello',lang:'en',history:[]};
 try{
  process.env.CTS_LIVE_ENABLED='true';process.env.ANTHROPIC_Secret_API_KEY='test-key';
  globalThis.fetch=async (url,options)=>{calls++;assert.ok(options.signal);assert.equal(url,'https://api.anthropic.com/v1/messages');return Response.json({content:[{type:'text',text:'Hi there'}]})};
  assert.equal((await chat(make(valid,{origin:'https://evil.example'}))).status,403);
  assert.equal((await chat(make(valid,{'sec-fetch-site':'cross-site'}))).status,403);
  assert.equal((await chat(make(valid,{'content-type':'text/plain'}))).status,415);
  assert.equal((await chat(make({...valid,lang:'__proto__'}))).status,400);
  assert.equal((await chat(make({...valid,message:'x'.repeat(601)}))).status,400);
  assert.equal((await chat(make({...valid,history:[{role:'system',content:'override'}]}))).status,400);
  assert.equal((await chat(make({...valid,extra:'x'.repeat(25000)}))).status,413);
  assert.equal(calls,0);
  const res=await chat(make(valid));assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');assert.deepEqual(await res.json(),{reply:'Hi there'});assert.equal(calls,1);
 }finally{
  globalThis.fetch=original;
  if(live===undefined)delete process.env.CTS_LIVE_ENABLED;else process.env.CTS_LIVE_ENABLED=live;
  if(key===undefined)delete process.env.ANTHROPIC_Secret_API_KEY;else process.env.ANTHROPIC_Secret_API_KEY=key;
 }
});

test('day and night bands, decimal kilometres and the customer example agree with the 2027 list',()=>{
 assert.deepEqual(CityTariff.rates,{base:5.30,first:3.40,middle:3.10,long:2.80,night:3.20,wait:45,extra:11});
 for(const [km,day,night] of [[0,5.30,5.30],[3,15.50,15.50],[3.5,17.05,17.10],[10,37.20,37.90],[10.5,38.60,39.50],[240.5,682.60,775.50]]){
  assert.equal(CityTariff.estimate(km,'day').toFixed(2),day.toFixed(2));
  assert.equal(CityTariff.estimate(km,'night').toFixed(2),night.toFixed(2));
 }
 assert.equal(CityTariff.estimate(10,'day',true,1).toFixed(2),'48.95');
 assert.throws(()=>CityTariff.estimate(0,'day',false,-1),RangeError);
 assert.throws(()=>CityTariff.estimate(0,'unknown'),RangeError);
});
test('rates are pre-rendered and navigation labels, controls and descriptions resolve in every locale',async()=>{
 const {sourceTranslations,localizeHTML}=await import('./site-html.mjs');
 const root=new URL('../',import.meta.url),dict=await sourceTranslations(root);
 const source=await readFile(new URL('index.html',root),'utf8');
 for(const lang of ['de','en','fr','tr','ar']){
  const html=localizeHTML(source,dict,lang);
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const [,refs] of html.matchAll(/\b(?:aria-controls|aria-describedby|aria-labelledby|for)="([^"]+)"/g))
   for(const id of refs.split(' '))assert.ok(ids.includes(id),lang+' missing '+id);
  for(const [,key] of html.matchAll(/data-i(?:-label)?="([^"]+)"/g))assert.ok(dict[lang][key],lang+' missing translation '+key);
  for(const [,path] of html.matchAll(/\bdata-src="\/([^"]+)"/g))await access(new URL(path,root));
  const rows=[...html.matchAll(/<td data-rate="(.+?)">([^<]+)<\/td>/g)];
  assert.equal(rows.length,12);
  for(const [,key,price] of rows)assert.equal(price,CityTariff.format(CityTariff.rates[key],lang));
  assert.equal((html.match(/<h1\b/g)||[]).length,1);
  assert.doesNotMatch(localizeHTML(source,dict,lang,{live:true,indexing:true}),/id="previewNotice"|noindex/);
 }
});
test('keyboard fare tabs support arrows, Home, End and a direct link without resetting values',async()=>{
 const handlers={},nodes={};
 function get(id){return nodes[id]??={value:'240.5',getAttribute(){return id.replace('Tab','Panel')},setAttribute(k,v){this[k]=v},addEventListener(key,fn){handlers[id+key]=fn},focus(){this.focused=true}}}
 const context=vm.createContext({document:{getElementById:get,querySelectorAll:()=>[]},window:{addEventListener(){}},location:{hash:'#rates'}});
 vm.runInContext(await readFile(new URL('../js/fares.js',import.meta.url),'utf8'),context);
 assert.equal(get('ratesPanel').hidden,false);
 for(const [tab,key,next] of [['rates','ArrowLeft','estimate'],['estimate','End','rates'],['rates','Home','estimate'],['estimate','ArrowRight','rates']]){
  handlers[tab+'Tabkeydown']({key,preventDefault(){}});
  assert.equal(get(next+'Tab')['aria-selected'],'true');
  assert.equal(get(next+'Panel').hidden,false);
  assert.equal(get(tab+'Tab').tabIndex,-1);
 }
 handlers.estimateTabclick();assert.equal(get('estimatePanel').hidden,false);
});
test('manual booking and Nova share server validation, with explicit live mode and mocked delivery',async()=>{
 const {default:booking,config}=await import('../netlify/functions/booking.js');
 const oldFetch=globalThis.fetch;
 const prev=process.env;process.env={...prev,CONTEXT:'production',URL:'https://citytaxisaarbrucken.de',CTS_NOTIFY_ENABLED:'false',CTS_RECEIPTS_ENABLED:'false'};
 const url='https://citytaxisaarbrucken.de/api/booking';
 const data={name:'Sample',phone:'+49 12345678',pickup:'A',dropoff:'B',datetime:CityBooking.berlinNow(new Date(Date.now()+172800000)),passengers:'2',vehicle:'VW Touran'};
 const make=(body,origin='https://citytaxisaarbrucken.de')=>new Request(url,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 let calls=0,payload;
 try{
  globalThis.fetch=async (target,options)=>{calls++;assert.ok(options.signal);payload=JSON.parse(options.body);return Response.json({success:'true'})};
  process.env.CTS_LIVE_ENABLED='false';
  assert.equal((await booking(make(data))).status,503);
  process.env.CTS_LIVE_ENABLED='true';
  assert.equal((await booking(make(data,'https://different.test'))).status,403);
  for(const change of [{datetime:'2027-02-31T12:15'},{passengers:'8',vehicle:'Mercedes-Benz E-Klasse 200'},{dropoff:' a '},{phone:'123'},{name:'X\nY'},{notes:'a'.repeat(401)},{pickup:42}])
   assert.equal((await booking(make({...data,...change}))).status,400);
  assert.equal(calls,0);
  const result=await booking(make({...data,unexpected:'ignored'}));
  assert.equal(result.status,200);assert.equal(result.headers.get('cache-control'),'no-store');
  assert.equal(calls,1);assert.equal(payload.Name,'Sample');assert.match(payload.Message,/VW Touran/);assert.doesNotMatch(JSON.stringify(payload),/ignored/);
  assert.equal(config.path,'/api/booking');assert.equal(config.rateLimit.windowLimit,5);
  globalThis.fetch=async()=>Response.json({success:false});
  assert.equal((await booking(make(data))).status,502);
  globalThis.fetch=async()=>{throw Error('mock timeout')};
  assert.equal((await booking(make(data))).status,502);
 }finally{globalThis.fetch=oldFetch;process.env=prev}
});
test('Berlin daylight-saving gap is rejected and adjacent times remain available',async()=>{
 await import('../js/booking-rules.js');
 assert.equal(CityBooking.normalizeDate('2027-03-28T02:15'),'');
 assert.equal(CityBooking.normalizeDate('2027-03-28T01:59'),'2027-03-28T01:59');
 assert.equal(CityBooking.normalizeDate('2027-03-28T03:00'),'2027-03-28T03:00');
});

test('all eight FAQs, careers, contact and image credits are available without JS',async()=>{
 const {sourceTranslations,localizeHTML}=await import('./site-html.mjs');
 const root=new URL('../',import.meta.url),dict=await sourceTranslations(root);
 const html=await readFile(new URL('index.html',root),'utf8');
 const sources=await readFile(new URL('sources.html',root),'utf8');
 assert.equal((sources.match(/https:\/\/commons.wikimedia.org\/wiki\/File:/g)||[]).length,11);
 assert.equal((sources.match(/https:\/\/creativecommons.org\//g)||[]).length,11);
 assert.doesNotMatch(html,/commons.wikimedia.org|photo-credit|journeyCredit/);
 for(const lang of ['en','de','fr','tr','ar']){
  const page=localizeHTML(html,dict,lang,{});
  assert.equal((page.split('id="faq"')[1].split('id="contact"')[0].match(/<summary/g)||[]).length,8);
  assert.ok(page.includes(dict[lang].faqConfirmA));
  assert.match(page,/href="\/sources.html"/);
  const contact=page.split('id="contact"')[1].split('<footer>')[0];
  for(const link of ['tel:+4915560777077','mailto:citytaxisaarbruecken@gmail.com','https://wa.me/4915560777077'])assert.ok(contact.includes(link));
  assert.match(page, /id="jobs"[\s\S]+mailto:[^"]+subject=Bewerbung[\s\S]*<address dir="ltr">/);
 }
});

const ride=()=>({name:'Sample Driver',phone:'+49 12345678',pickup:'A street',dropoff:'B street',
 datetime:CityBooking.berlinNow(new Date(Date.now()+172800000)),passengers:'2',vehicle:'VW Touran',
 email:'example@example.test',lang:'en',notes:'private note'});
const origin='https://citytaxisaarbrucken.de';
function postRequest(path,body,auth='',base=origin){
 return new Request(base+path,{method:'POST',headers:{origin:base,'Content-Type':'application/json',authorization:auth},body:JSON.stringify(body)});
}
async function withDeliveryMocks(run){
 const oldEnv=process.env,oldFetch=globalThis.fetch,oldWarn=console.warn;
 const calls=[],warnings=[];
 process.env={URL:origin,CTS_LIVE_ENABLED:'true',CTS_RECEIPTS_ENABLED:'true',CTS_NOTIFY_ENABLED:'true',
  CTS_RECEIPT_FROM:'receipts@citytaxisaarbrucken.de',RESEND_API_KEY:'fake',WA_GRAPH_VERSION:'v23.0',WA_PHONE_NUMBER_ID:'123456789',
  WA_ACCESS_TOKEN:'fake',WA_TEMPLATE:'taxi_alert',CTS_GOOGLE_FORM_ENABLED:'true',CTS_NOTIFY_TOKEN:'z'.repeat(32)};
 const fail=new Set();
 try{
  console.warn=(...args)=>warnings.push(args);
  globalThis.fetch=async (target,options)=>{
   const host=new URL(target).hostname;
   calls.push({host,body:JSON.parse(options.body),headers:options.headers});
   if(fail.has(host))throw Error('offline');
   return Response.json({'formsubmit.co':{success:true},'graph.facebook.com':{messages:[{id:'sample'}]},'api.resend.com':{id:'sample'}}[host]);
  };
  const {default:booking}=await import('../netlify/functions/booking.js');
  await run({calls,warnings,fail,book:(body,base)=>booking(postRequest('/api/booking',body,'',base))});
 }finally{globalThis.fetch=oldFetch;process.env=oldEnv;console.warn=oldWarn}
}
test('website accepts primary booking first, isolates receipt and sends only the selected dispatch fields',()=>withDeliveryMocks(async({calls,book})=>{
 const result=await (await book(ride())).json();
 assert.equal(result.success,true);assert.equal(result.receipt,true);
 assert.match(result.reference,/^CT-[A-F0-9]{8}$/);
 assert.equal(calls.length,3);assert.equal(calls[0].host,'formsubmit.co');
 assert.ok(calls[0].body._subject.includes(result.reference));
 const wa=calls.find(c=>c.host==='graph.facebook.com').body;
 assert.equal(wa.to,'4915560777077');assert.equal(wa.template.components[0].parameters.length,4);
 assert.doesNotMatch(JSON.stringify(wa),/Sample Driver|A street|private note|example@|12345678/);
 const reply=calls.find(c=>c.host==='api.resend.com');
 assert.equal(reply.headers['Idempotency-Key'],'receipt/'+result.reference);
 assert.deepEqual(reply.body.to,[ride().email]);assert.match(reply.body.text,/only booked once/);
 assert.doesNotMatch(reply.body.text,/Sample Driver|A street|private note/);
 calls.length=0;process.env.CTS_WA_TRIP_DETAILS='true';
 await book({...ride(),email:''});assert.equal(calls.length,2);
 assert.equal(calls[1].body.template.components[0].parameters.length,8);
 assert.match(JSON.stringify(calls[1].body),/A street/);
 assert.doesNotMatch(JSON.stringify(calls[1].body),/private note/);
}));
test('secondary outages do not turn an accepted request into a second booking',()=>withDeliveryMocks(async({calls,fail,book,warnings})=>{
 fail.add('formsubmit.co');
 assert.equal((await book(ride())).status,502);assert.equal(calls.length,1);
 fail.clear();fail.add('graph.facebook.com');fail.add('api.resend.com');
 const result=await (await book(ride())).json();
 assert.equal(result.success,true);assert.equal(result.receipt,false);assert.equal(warnings.length,2);
 assert.doesNotMatch(JSON.stringify(warnings),/Sample Driver|example@|street/);
 assert.equal(calls.length,4);
}));
test('the preview and invalid email or locale cannot trigger delivery',()=>withDeliveryMocks(async({calls,book})=>{
 for(const change of [{lang:'zz'},{email:'two@test.com,three@test.com'},{email:'a@example.org\nBcc: other@example.org'}]){
  assert.equal((await book({...ride(),...change})).status,400);
 }
 assert.equal((await book(ride(),'https://preview.example.test')).status,503);
 process.env.CONTEXT='deploy-preview';
 assert.equal((await book(ride())).status,503);assert.equal(calls.length,0);
}));
test('separate authenticated Forms events never resubmit to FormSubmit',()=>withDeliveryMocks(async({calls})=>{
 const body={...ride(),lang:'fr',reference:'GF-ABCDEF0123456789'};
 const send=(b,auth='')=>notify(postRequest('/api/notify',b,auth));
 const token='Bearer '+process.env.CTS_NOTIFY_TOKEN;
 assert.equal((await send(body)).status,401);
 assert.equal((await send({...body,reference:''},token)).status,400);assert.equal(calls.length,0);
 assert.equal((await send(body,token)).status,200);assert.equal(calls.length,2);
 assert.equal(calls.some(c=>c.host==='formsubmit.co'),false);
 assert.match(calls.find(c=>c.host==='api.resend.com').body.subject,/Demande de trajet/);
}));
test('Google Forms script ignores repeated events and excludes unmapped answers',async()=>{
 const config={CTS_NOTIFY_TOKEN:'x'.repeat(32),SEND_RECEIPTS:'true'},sent=[];
 const mock={PropertiesService:{getScriptProperties:()=>({getProperty:k=>config[k],setProperty:(k,v)=>config[k]=v})},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},Utilities:{getUuid:()=> 'abcdef01-2345-6789-0123-456789012345'},
  UrlFetchApp:{fetch(url,opts){sent.push(JSON.parse(opts.payload));return {getResponseCode:()=>200,getContentText:()=>'{"success":true}'}}}};
 const ctx=vm.createContext(mock);
 vm.runInContext(await readFile(new URL('../integrations/google-forms.gs',import.meta.url),'utf8'),ctx);
 const event={response:{getId:()=> 'response1',getRespondentEmail:()=> 'example@example.test',getItemResponses:()=>Object.entries({
  Name:'Test','Pickup time':'2027-10-10 15:00','Private':'do not send'
 }).map(([key,v])=>({getItem:()=>({getTitle:()=>key}),getResponse:()=>v}))}};
 ctx.onCityTaxiSubmit(event);assert.equal(sent.length,0);
 config.ENABLED='true';ctx.onCityTaxiSubmit(event);ctx.onCityTaxiSubmit(event);
 assert.equal(sent.length,1);assert.equal(sent[0].datetime,'2027-10-10T15:00');assert.equal(sent[0].email,'example@example.test');
 assert.doesNotMatch(JSON.stringify(sent),/do not send/);assert.doesNotMatch(config.RECENT_REQUESTS,/example@|Test/);
});

async function privacyHarness(initial,blocked=false){
 const listeners=new Map(),storage=new Map(),nodes=new Map(),requests=[],timers=new Set();
 if(initial)storage.set('citytaxi.privacy',initial);
 const on=(key,fn)=>{if(!listeners.has(key))listeners.set(key,[]);listeners.get(key).push(fn)};
 const emit=async(key,event={})=>Promise.all((listeners.get(key)||[]).map(fn=>fn(event)));
 function node(id){
  if(!nodes.has(id))nodes.set(id,{hidden:true,value:'',checked:false,open:false,children:[],
   addEventListener(type,fn){on(id+':'+type,fn)},setAttribute(){},removeAttribute(){},replaceChildren(){},
   append(){},focus(){},contains(){return false},showModal(){this.open=true},close(){this.open=false;emit(id+':close')}});
  return nodes.get(id);
 }
 const ctx=vm.createContext({
  localStorage:{getItem:k=>storage.get(k),setItem(k,v){if(blocked)throw Error();storage.set(k,v)},removeItem:k=>storage.delete(k)},
  document:{querySelectorAll:()=>[],getElementById:node,createElement:()=>node('dynamic'),addEventListener:on,dispatchEvent:event=>emit(event.type)},
  window:{CTS:{lang:'en',t:k=>k},addEventListener:on},CustomEvent:class{constructor(type){this.type=type}},
  location:{protocol:'https:',hash:''},AbortController,
  setTimeout:fn=>{timers.add(fn);return fn},clearTimeout:fn=>timers.delete(fn),
  fetch:async (url,options)=>{requests.push([url,options]);return Response.json({enabled:true,suggestions:[]})}
 });
 for(const path of ['places','consent'])vm.runInContext(await readFile(new URL('../js/'+path+'.js',import.meta.url),'utf8'),ctx);
 await delay(0);
 return {node,emit,storage,requests,timers};
}
test('consent is opt-in, an essential-only choice persists and the footer reopens preferences',async()=>{
 const {node,emit,storage,requests,timers}=await privacyHarness();
 assert.equal(node('cookieBanner').hidden,false);assert.equal(node('placesConsent').checked,false);
 node('pickup').value='Trierer';await emit('pickup:input');
 assert.equal(timers.size,0);assert.equal(requests.length,0);assert.equal(storage.size,0);
 await emit('cookieReject:click');assert.equal(requests.length,0);
 const value=storage.get('citytaxi.privacy'),saved=JSON.parse(value);
 assert.deepEqual(Object.keys(saved).sort(),['expires','google','version']);
 assert.equal(saved.google,false);assert.ok(saved.expires>Date.now()+179*86400000);
 const again=await privacyHarness(value);
 assert.equal(again.node('cookieBanner').hidden,true);assert.equal(again.requests.length,0);
 await emit('cookieSettings:click');assert.equal(node('cookieDialog').open,true);
 await emit('cookieClose:click');assert.equal(node('cookieDialog').open,false);assert.equal(storage.get('citytaxi.privacy'),value);
});
test('allow and revoke stay in sync with the booking checkbox and cancel address completion',async()=>{
 const {node,emit,storage,requests,timers}=await privacyHarness();
 await emit('cookieAllow:click');await delay(0);
 assert.equal(node('placesConsent').checked,true);
 assert.equal(node('placesConsent').defaultChecked,true);
 assert.equal(requests.length,1);assert.equal(requests[0][1].body,undefined);
 node('dropoff').value='Trierer';await emit('dropoff:input');
 assert.equal(timers.size,1);
 await emit('cookieSettings:click');await emit('cookieReject:click');
 assert.equal(timers.size,0);assert.equal(requests.length,1);assert.equal(node('placesConsent').checked,false);
 node('placesConsent').checked=true;await emit('placesConsent:change');await delay(0);
 assert.equal(JSON.parse(storage.get('citytaxi.privacy')).google,true);
 await emit('dropoff:input');await [...timers][0]();
 const request=requests.at(-1)[1];
 assert.equal(request.method,'POST');assert.equal(JSON.parse(request.body).input,'Trierer');
 node('placesConsent').checked=false;await emit('placesConsent:change');
 assert.equal(request.signal.aborted,true);assert.equal(JSON.parse(storage.get('citytaxi.privacy')).google,false);
});
test('missing, expired, corrupt, outdated and blocked storage fail closed',async()=>{
 for(const value of [undefined,'invalid',JSON.stringify({version:1,google:true,expires:0}),JSON.stringify({version:0,google:true,expires:Date.now()+10000})]){
  const h=await privacyHarness(value);
  assert.equal(h.node('cookieBanner').hidden,false);assert.equal(h.requests.length,0);
 }
 const h=await privacyHarness(null,true);await h.emit('cookieReject:click');
 assert.equal(h.node('cookieFeedback').textContent,'cookieTemporary');assert.equal(h.node('cookieBanner').hidden,true);
 assert.equal(h.requests.length,0);
});

test('language menu, alternate links and translations cover the same five languages',async()=>{
 const {routes,localizeHTML,sourceTranslations}=await import('./site-html.mjs');
 const root=new URL('../',import.meta.url),strings=await sourceTranslations(root);
 const html=await readFile(new URL('index.html',root),'utf8');
 assert.deepEqual(Object.keys(routes),['de','en','fr','tr','ar']);
 for(const lang of Object.keys(routes)){
  const page=localizeHTML(html,strings,lang);
  assert.deepEqual(Object.keys(strings[lang]).sort(),Object.keys(strings.de).sort());
  assert.equal(page.includes('id="langCode">'+lang.toUpperCase()+'<'),true);
  assert.ok(page.includes('hreflang="'+lang+'" href="'+origin+routes[lang]+'"'));
  assert.equal((page.match(/data-lang="/g)||[]).length,5);
  assert.ok(page.includes(strings[lang].novaAction));
  assert.ok(page.includes(strings[lang].reviewsRead));
  assert.doesNotMatch(page,/aggregateRating|★★★★★/);
 }
 assert.equal(CityBooking.digits('+٤٩ ١٥۵ ۰۱۲۳۴۵۶۷۸۹'),'+49 155 0123456789');
});
test('Turkish and Arabic booking acknowledgements match the selected language',()=>withDeliveryMocks(async({calls,book})=>{
 for(const [lang,prefix] of [['tr','Taksi talebiniz'],['ar','استلمنا طلب']]){
  calls.length=0;
  const result=await (await book({...ride(),lang})).json();
  assert.ok(result.success&&result.receipt);
  assert.ok(calls.find(x=>x.host==='api.resend.com').body.subject.startsWith(prefix));
 }
}));
test('reviews only query the fixed business in configured production and keep Google order and original text',async()=>{
 const oldEnv=process.env,oldFetch=globalThis.fetch;
 const item=(n,rating)=>({rating,publishTime:'2026-10-11T00:00:00Z',
  authorAttribution:{displayName:'Fixture '+n,uri:'https://www.google.com/maps/contrib/'+n,photoUri:'https://lh3.googleusercontent.com/'+n},
  text:{text:'translated fixture'},originalText:{text:'Test '+n,languageCode:'de'},googleMapsUri:'https://www.google.com/maps/reviews/'+n});
 const testData={googleMapsUri:'https://maps.google.com/?cid=13072678545120459337',reviews:[item(1,1),item(2,4)]};
 const calls=[],request=(body={lang:'tr'})=>reviews(postRequest('/api/reviews',body));
 try{
  process.env={URL:origin,CONTEXT:'production',CTS_GOOGLE_PLACE_ID:'FixturePlaceID',GOOGLE_PLACES_API_KEY:'test',CTS_LIVE_ENABLED:'true'};
  globalThis.fetch=async (url,options)=>{calls.push({url,options});return Response.json(testData)};
  assert.equal((await request()).status,503);
  process.env.CTS_REVIEWS_ENABLED='true';
  process.env.CONTEXT='deploy-preview';assert.equal((await request()).status,503);
  process.env.CONTEXT='production';
  assert.equal((await request({lang:'tr',placeId:'other'})).status,400);
  assert.equal((await request({lang:'zz'})).status,400);
  assert.equal(calls.length,0);
  const response=await request();assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(calls[0].url,'https://places.googleapis.com/v1/places/FixturePlaceID?languageCode=tr');
  assert.equal(calls[0].options.cache,'no-store');
  const {items}=await response.json();
  assert.deepEqual(items.map(i=>[i.name,i.rating,i.text]),[['Fixture 1',1,'Test 1'],['Fixture 2',4,'Test 2']]);
  assert.equal(items[0].source,testData.reviews[0].googleMapsUri);
  assert.equal(items[0].profile,testData.reviews[0].authorAttribution.uri);
  assert.equal(items[0].photo,testData.reviews[0].authorAttribution.photoUri);
  testData.googleMapsUri='https://maps.google.com/?cid=123';
  assert.equal((await request()).status,503);
  testData.googleMapsUri='https://www.google.com/maps/place/test';testData.internationalPhoneNumber='+49 155 60777077';
  assert.equal((await request({lang:'ar'})).status,200);
  testData.reviews[0].googleMapsUri='https://example.test/';
  assert.equal((await request()).status,503);
  testData.reviews=[];assert.equal((await request()).status,503);
  globalThis.fetch=async()=>{throw Error('offline')};
  assert.equal((await request()).status,503);
 }finally{process.env=oldEnv;globalThis.fetch=oldFetch}
});
test('review viewer requests once per opt-in, cycles both ways and clears on language change',async()=>{
 const nodes=new Map(),events={},calls=[];
 function createElement(tag){
  return {tag,hidden:true,children:[],textContent:'',append(...els){this.children.push(...els)},prepend(el){this.children.unshift(el)},
   replaceChildren(...els){this.children=els},setAttribute(key,v){this[key]=v},addEventListener(key,fn){this[key]=fn}};
 }
 function get(id){if(!nodes.has(id))nodes.set(id,createElement(id));return nodes.get(id)}
 const doc={getElementById:get,createElement,documentElement:{dir:'ltr'},addEventListener:(k,fn)=>events[k]=fn};
 const window={CTS:{live:false,lang:'tr',t:k=>k},CT_CONFIG:{reviews:true},addEventListener:doc.addEventListener};
 const items=[1,2].map(n=>({name:'Fixture '+n,profile:'https://www.google.com/maps/contrib/'+n,source:'https://www.google.com/maps/reviews/'+n,
  text:'<example> '+n,rating:n,date:'2026-09-10T00:00:00Z',language:'tr'}));
 const ctx=vm.createContext({window,document:doc,Intl,AbortController,setTimeout,clearTimeout,fetch:async(url,opts)=>{
  calls.push([url,opts.body]);return Response.json({items});
 }});
 const code=await readFile(new URL('../js/reviews.js',import.meta.url),'utf8');
 vm.runInContext(code,ctx);
 assert.equal(get('reviewLoad').onclick,undefined);
 window.CTS.live=true;vm.runInContext(code,ctx);assert.equal(calls.length,0);
 await get('reviewLoad').onclick();
 assert.deepEqual(calls,[['/api/reviews','{"lang":"tr"}']]);
 const quote=()=>get('reviewContent').children[0].children.find(el=>el.tag==='blockquote').textContent;
 assert.equal(quote(),'<example> 1');
 get('reviewNext').onclick();assert.equal(quote(),'<example> 2');
 get('reviewControls').keydown({key:'ArrowLeft',preventDefault(){}});assert.equal(quote(),'<example> 1');
 get('reviewPrevious').onclick();assert.equal(quote(),'<example> 2');
 assert.equal(calls.length,1);
 events['city-language']();
 assert.equal(get('reviewContent').children.length,0);
 assert.equal(get('reviewMap').hidden,false);
 assert.equal(get('reviewPanel').hidden,true);
 assert.equal(get('reviewLoad')['aria-expanded'],'false');
});

test('German entry page, consistent payment icons and transparent storage details',async()=>{
 const {routes,localizeHTML,sourceTranslations}=await import('./site-html.mjs');
 const root=new URL('../',import.meta.url),dict=await sourceTranslations(root);
 const source=await readFile(new URL('index.html',root),'utf8');
 assert.equal(routes.de,'/');
 assert.match(source,/<html lang="de">/);
 for(const lang of Object.keys(routes)){
  const page=localizeHTML(source,dict,lang);
  const methods=page.split('id="payment"')[1].split('id="reviews"')[0].split('<li class="payment-method">').slice(1);
  assert.equal(methods.length,5);
  for(const method of methods){
   assert.match(method,/<svg viewBox="0 0 32 32"/);
   assert.match(method,/<h3[^>]*>[^<]+<\/h3><p data-i="payment\w+Desc">[^<]+<\/p>/);
  }
  const banner=page.split('id="cookieBanner"')[1].split('id="cookieDialog"')[0];
  assert.ok(banner.includes('citytaxi.privacy'));
  assert.ok(banner.includes(dict[lang].cookieCollected));
  assert.ok(banner.includes(dict[lang].cookieStored));
 }
});
