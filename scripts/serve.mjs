import {createServer} from 'node:http';
import places from '../netlify/functions/places.js';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)), port=Number(process.env.PORT||5173);
const allowed=new Set(['index.html','imprint.html','privacy.html','find-us.html','css','js','images']);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.avif':'image/avif','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
createServer(async(req,res)=>{
 try{const u=new URL(req.url,'http://localhost');const path=decodeURIComponent(u.pathname);
 if(path==='/api/places'){
  const chunks=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>2048){res.writeHead(413);res.end();return;}chunks.push(chunk)}
  const request=new Request('http://'+req.headers.host+path,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})});
  const result=await places(request);res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));return;
 }
 const name=path==='/'?'index.html':path.slice(1);const full=resolve(root,name);if(!allowed.has(name.split('/')[0])||!full.startsWith(root.endsWith(sep)?root:root+sep)||!types[extname(full)]||!(await stat(full)).isFile())throw Error();
 res.writeHead(200,{'Content-Type':types[extname(full)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(await readFile(full));
 }catch{res.writeHead(404);res.end('Not found')}
}).listen(port,'127.0.0.1',()=>console.log('City Taxi 2027 local review: http://localhost:'+port+' — booking requests disabled; Places optional'));
