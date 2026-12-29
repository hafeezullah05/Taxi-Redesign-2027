import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)), port=Number(process.env.PORT||5173);
const allowed=new Set(['index.html','imprint.html','privacy.html','find-us.html','css','js','images']);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.avif':'image/avif','.jpg':'image/jpeg','.webp':'image/webp'};
createServer(async(req,res)=>{
 try{const u=new URL(req.url,'http://localhost');const path=decodeURIComponent(u.pathname);const name=path==='/'?'index.html':path.slice(1);const full=resolve(root,name);if(!allowed.has(name.split('/')[0])||!full.startsWith(root.endsWith(sep)?root:root+sep)||!types[extname(full)]||!(await stat(full)).isFile())throw Error();
 res.writeHead(200,{'Content-Type':types[extname(full)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(await readFile(full));
 }catch{res.writeHead(404);res.end('Not found')}
}).listen(port,'127.0.0.1',()=>console.log('City Taxi 2027 local review: http://localhost:'+port+' — no requests sent'));
