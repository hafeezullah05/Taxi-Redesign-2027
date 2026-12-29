import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import vm from 'node:vm';
import {setTimeout as delay} from 'node:timers/promises';
import chat from '../netlify/functions/chat.js';
import notify from '../netlify/functions/notify.js';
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
 for(const page of ['index.html','imprint.html','privacy.html','find-us.html']){
  const html=await readFile(new URL('../'+page,import.meta.url),'utf8');
  for(const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
   if(/^(https?:|tel:|mailto:|#)/.test(url))continue;
   await access(new URL('../'+decodeURIComponent(url.split('#')[0].split('?')[0]),import.meta.url));
  }
  assert.doesNotMatch(html,/<(?:script|iframe)[^>]+src="https?:/);
 }
});
test('local frontend is non-live, all languages work and no network request is made',async()=>{
 const nodes=new Map();
 function node(id){if(!nodes.has(id))nodes.set(id,{value:({distance:'10',distanceKm:'10',waiting:'0'}[id]||''),checked:false,hidden:false,textContent:'',classList:{toggle(){}},addEventListener(){},setAttribute(){},querySelector(){return node('button')},querySelectorAll(){return []}});return nodes.get(id)}
 let requestCount=0;
 const ctx=vm.createContext({console,URL,URLSearchParams,Intl,Date,Number,Object,Set,Math,Promise,setTimeout,CustomEvent:class{},location:{hostname:'localhost',protocol:'http:',href:'http://localhost:5173/?lang=en',search:'?lang=en'},history:{replaceState(){}},document:{getElementById:node,createElement:()=>node('preview'),body:{prepend(){}},documentElement:{},querySelectorAll(){return []},addEventListener(){},dispatchEvent(){}},window:{CT_CONFIG:{live:true}},fetch(){requestCount++;throw Error('Network forbidden')}});
 vm.runInContext(await readFile(new URL('../js/tariff.js',import.meta.url),'utf8'),ctx);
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
 vm.runInContext("setLang('fr');setLang('de');",ctx);
 assert.equal(ctx.window.CTS.lang,'de');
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
 listeners.get('place2:click')();assert.equal(node('journeyLandmarkName').textContent,'Alte Brücke');assert.equal(photos[2]['aria-hidden'],'false');assert.match(node('journeyCreditSource').href,/commons.wikimedia.org/);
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
  assert.equal(get('airportPhoto').src,'images/airports/'+code.toLowerCase()+'.jpg');
  assert.match(get('airportPrice').textContent,new RegExp(String(price)));
  assert.match(get('airportPhotoSource').href,/commons.wikimedia.org/);
  assert.match(get('airportPhotoLicense').href,/creativecommons.org/);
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
 assert.equal(branded.length,6,'two hero cars, two fleet cards, city and airport transfers');
 assert.equal((html.match(/class="car-photo"/g)||[]).length,6);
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


test('booking is prioritized, familiar local places and FAQ remain actionable',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const css=await readFile(new URL('../css/2027.css',import.meta.url),'utf8');
 assert.ok(html.indexOf('id="booking"')<html.indexOf('id="journey"'));
 for(const place of ['Saarbrücken Hauptbahnhof','Europa-Galerie, Trierer Straße 1, Saarbrücken','Apartment Club, Bahnhofstraße 37, Saarbrücken','Saarbrücken-Burbach']){
  assert.ok(html.includes('data-place="'+place+'"'),place);
 }
 assert.match(html,/id="bookingNova"/);assert.match(html,/class="mobile-actions"/);assert.match(html,/id="faq"/);
 assert.match(css,/@keyframes airport-reveal/);assert.match(css,/prefers-reduced-motion:reduce[\s\S]*airport-reveal-grid/);
});

test('Nova local ride flow collects a valid date, builds review and never submits automatically',async()=>{
 const listeners=new Map(),nodes=new Map();let sends=0;
 function node(id){if(!nodes.has(id))nodes.set(id,{children:[],textContent:'',value:'',type:'text',hidden:false,disabled:false,setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},focus(){},append(...children){this.children.push(...children)},replaceChildren(){this.children=[]},remove(){},addEventListener(e,fn){listeners.set(id+':'+e,fn)},querySelector(){return node('formButton')}});return nodes.get(id)}
 let elem=0;const CTS={lang:'en',live:false,t:k=>k,berlinNow:()=> '2027-01-01T00:00',normalizeDate:v=>v,validated:d=>!!d.name&&!!d.phone&&!!d.pickup&&!!d.dropoff&&!!d.datetime&&!!d.passengers,submitRide:async()=>{sends++;return {demo:true}}};
 const ctx=vm.createContext({CTS,document:{getElementById:node,createElement:()=>node('dynamic'+(++elem)),addEventListener(){}},location:{hash:''},Math,Number});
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
 let footerTop=2000,docked=false;node('contact').getBoundingClientRect=()=>({top:footerTop});node('footerDock').classList={toggle(name,value){docked=value}};
 const win={scrollY:0,innerHeight:800,addEventListener(e,fn){events.set('window:'+e,fn)},scrollTo(v){scrolled=v},matchMedia:()=>({matches:reduce})};
 const ctx=vm.createContext({window:win,document:{getElementById:node,querySelector:()=>node('brand'),addEventListener(e,fn){events.set('document:'+e,fn)}},Math});
 vm.runInContext(await readFile(new URL('../js/quick-actions.js',import.meta.url),'utf8'),ctx);
 const menu=node('quickContactMenu'),toggle=node('quickContactToggle'),top=node('backToTop');
 assert.equal(menu.hidden,true);assert.equal(top.hidden,true);
 events.get('quickContactToggle:click')();assert.equal(menu.hidden,false);assert.equal(toggle['aria-expanded'],'true');
 events.get('document:keydown')({key:'Escape',preventDefault(){}});assert.equal(menu.hidden,true);assert.equal(toggle.focused,true);
 events.get('quickContactToggle:click')();events.get('document:click')({target:node('outside')});assert.equal(menu.hidden,true);
 events.get('quickContactToggle:click')();events.get('whatsapp:click')();assert.equal(menu.hidden,true);
 win.scrollY=700;events.get('window:scroll')();assert.equal(top.hidden,false);assert.equal(docked,false);
 footerTop=600;events.get('window:scroll')();assert.equal(docked,true);footerTop=2000;events.get('window:scroll')();assert.equal(docked,false);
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
 assert.equal((translations.match(/paymentKicker:/g)||[]).length,3);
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
 assert.equal(get('servicePhoto').src,'images/airports/fra.jpg');assert.equal(get('serviceAirportKm').textContent,'≈ 168 km');assert.match(get('serviceAirportPrice').textContent,/480/);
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
