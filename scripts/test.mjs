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
