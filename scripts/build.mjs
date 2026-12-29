import {mkdir,rm,cp} from 'node:fs/promises';
const root=new URL('../',import.meta.url),dist=new URL('dist/',root);
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});
for(const p of ['index.html','imprint.html','privacy.html','find-us.html','css','js','images']) await cp(new URL(p,root),new URL(p,dist),{recursive:true});
console.log('Build ready: dist/');
