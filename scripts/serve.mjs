import {createServer} from 'node:http';
import places from '../netlify/functions/places.js';
import {readFile,stat,realpath} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {sourceTranslations,localizeHTML,routes} from './site-html.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)), port=Number(process.env.PORT||5173);
const pages=new Set(['index.html','imprint.html','privacy.html','find-us.html','sources.html']);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.avif':'image/avif','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-src 'none'; frame-ancestors 'none'; form-action 'self'"};
const send=(res,status,type,body,head=false)=>{res.writeHead(status,{...headers,'Content-Type':type});res.end(head?undefined:body)};
createServer(async(req,res)=>{
 try{
  // Reject DNS rebinding / non-loopback hostnames and ambiguous paths.
  if(!/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(req.headers.host||''))return send(res,403,types['.txt'],'Forbidden');
  const raw=req.url||'/',u=new URL(raw,'http://localhost'),path=decodeURIComponent(u.pathname);
  if(path.includes('\\')||path.includes('\u0000')||path.split('/').some(part=>part==='..'||part.startsWith('.')))return send(res,404,types['.txt'],'Not found');
  if(path==='/api/places'){
   if(!['GET','POST'].includes(req.method))return send(res,405,types['.txt'],'Method not allowed');
   const chunks=[];let size=0;
   for await(const chunk of req){size+=chunk.length;if(size>2048)return send(res,413,types['.txt'],'Request too large');chunks.push(chunk)}
   const request=new Request('http://'+req.headers.host+path,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})});
   const result=await places(request);res.writeHead(result.status,{...headers,...Object.fromEntries(result.headers)});res.end(Buffer.from(await result.arrayBuffer()));return;
  }
  if(!['GET','HEAD'].includes(req.method))return send(res,405,types['.txt'],'Method not allowed');
  const head=req.method==='HEAD';
  if(path==='/'||path==='/index.html'||/^\/(en|fr|tr|ar)\/?$/.test(path)){
   const q=u.searchParams.get('lang'),route=path.split('/')[1];
   const lang=Object.hasOwn(routes,q)?q:Object.hasOwn(routes,route)?route:'de';
   const html=localizeHTML(await readFile(resolve(root,'index.html'),'utf8'),await sourceTranslations(new URL('../',import.meta.url)),lang);
   return send(res,200,types['.html'],html,head);
  }
  if(path==='/robots.txt')return send(res,200,types['.txt'],'User-agent: *\nAllow: /\n',head);
  const name=path.slice(1),parts=name.split('/');
  if(!(pages.has(name)||(['css','js','images'].includes(parts[0])&&parts.length>1)))throw Error();
  const full=resolve(root,name),actual=await realpath(full);
  if(!actual.startsWith(root.endsWith(sep)?root:root+sep)||actual!==full||!types[extname(full)]||!(await stat(full)).isFile())throw Error();
  send(res,200,types[extname(full)],await readFile(full),head);
 }catch{send(res,404,types['.txt'],'Not found')}
}).listen(port,'127.0.0.1',()=>console.log('City Taxi 2027 local review: http://localhost:'+port+' — booking requests disabled; Places optional'));
