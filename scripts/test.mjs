import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import vm from 'node:vm';
import {setTimeout as delay} from 'node:timers/promises';
import chat from '../netlify/functions/chat.js';
import notify from '../netlify/functions/notify.js';
await import('../js/tariff.js');

test('2027 regulated tariff, day and night, waiting and surcharge',()=>{
 const calc=CityTariff.estimate;
 assert.equal(calc(0),5.3);
 assert.ok(Math.abs(calc(3)-15.5)<1e-8);
 assert.ok(Math.abs(calc(10)-37.2)<1e-8);
 assert.ok(Math.abs(calc(10,'night')-37.9)<1e-8);
 assert.ok(Math.abs(calc(20,'day',true,60)-121.2)<1e-8);
 assert.throws(()=>calc(-1),RangeError);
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
 function node(id){if(!nodes.has(id))nodes.set(id,{value:({distance:'10',waiting:'0'}[id]||''),checked:false,hidden:false,textContent:'',classList:{toggle(){}},addEventListener(){},setAttribute(){},querySelector(){return node('button')},querySelectorAll(){return []}});return nodes.get(id)}
 let requestCount=0;
 const ctx=vm.createContext({console,URL,URLSearchParams,Intl,Date,Number,Object,Set,Math,Promise,setTimeout,CustomEvent:class{},location:{hostname:'localhost',protocol:'http:',href:'http://localhost:5173/?lang=en',search:'?lang=en'},history:{replaceState(){}},document:{getElementById:node,createElement:()=>node('preview'),body:{prepend(){}},documentElement:{},querySelectorAll(){return []},dispatchEvent(){}},window:{CT_CONFIG:{live:true}},fetch(){requestCount++;throw Error('Network forbidden')}});
 vm.runInContext(await readFile(new URL('../js/tariff.js',import.meta.url),'utf8'),ctx);
 vm.runInContext(await readFile(new URL('../js/redesign.js',import.meta.url),'utf8'),ctx);
 assert.equal(ctx.window.CTS.live,false);
 assert.equal(ctx.window.CTS.lang,'en');
 const valid={name:'Test',phone:'+49 1234567',pickup:'A',dropoff:'B',datetime:'2027-01-02T10:00',passengers:'2',vehicle:'',notes:''};
 assert.equal(ctx.window.CTS.validated(valid),true);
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
  assert.equal((await fetch('http://127.0.0.1:'+port+'/.git/config')).status,404);
  assert.equal((await fetch('http://127.0.0.1:'+port+'/.env.example')).status,404);
  assert.equal((await fetch('http://127.0.0.1:'+port+'/api/chat')).status,404);
 }finally{server.kill()}
});

test('landmark journey renders both original fleet photographs, pauses, and replays', async()=>{
 const listeners=new Map(), rendered=[], frames=new Map();let frameId=0;
 const gradient={addColorStop(){}};
 const context=new Proxy({}, {get(target,key){if(key==='createLinearGradient')return ()=>gradient;if(key==='drawImage')return (img,...args)=>rendered.push({src:img.src,args});return ()=>{}},set(){return true}});
 function node(id){return {textContent:'',classList:{toggle(){}},addEventListener(type,fn){listeners.set(id+':'+type,fn)},setAttribute(){},getContext(){return context}}}
 const nodes=new Map(), buttons=[node('benz'),node('touran')], slides=[node('slide0'),node('slide1')],steps=[node('step0'),node('step1'),node('step2')];
 const get=id=>{if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)};
 const ctx=vm.createContext({
  Image:class {constructor(){this.complete=true;this.naturalWidth=794;this.naturalHeight=596;}addEventListener(){}},
  matchMedia:()=>({matches:true,addEventListener(){}}),
  document:{getElementById:get,querySelectorAll:s=>s==='[data-vehicle]'?buttons:s==='[data-step]'?steps:slides,addEventListener(){}},
  requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id),
  CTS:{t:k=>k},Math
 });
 vm.runInContext(await readFile(new URL('../js/motion.js',import.meta.url),'utf8'),ctx);
 assert.equal(frames.size,0,'reduced motion starts paused');
 assert.ok(rendered.some(r=>r.src==='images/ludwig-night.jpg'));
 assert.ok(rendered.some(r=>r.src==='images/benz-e-class.avif'));
 assert.ok(rendered.some(r=>r.src==='images/logo png.png'),'Mercedes door decal rendered');
 listeners.get('touran:click')();
 assert.ok(rendered.some(r=>r.src==='images/VW-Touran.webp'));
 assert.ok(rendered.slice(-5).some(r=>r.src==='images/logo png.png'),'Touran door decal rendered');
 assert.equal(get('journeyModel').textContent,'Volkswagen Touran');
 listeners.get('replayJourney:click')();assert.equal(frames.size,1);
 listeners.get('motionToggle:click')();assert.equal(frames.size,0);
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
 listeners.get('airportMotion:click')();
 assert.equal(get('airportMotion')['aria-pressed'],'false');assert.ok(classes.has('motion-opt-in'));
});


test('all fleet and airport vehicle images include the original logo door decal',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const branded=[...html.matchAll(/<span class="branded-car branded-car--(?:benz|touran)">[\s\S]*?<span class="car-decal" aria-hidden="true"><img src="images\/logo%20png.png" alt=""><\/span>(?:<span class="airport-wheel[^"]*"><\/span>)*<\/span>/g)];
 assert.equal(branded.length,5,'two hero cars, two fleet cards and airport transfer');
 assert.equal((html.match(/class="car-photo"/g)||[]).length,5);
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
