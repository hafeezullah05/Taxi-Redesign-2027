// Shared request controls for public, metered API endpoints. No secrets or PII logged.
export function json(body,status=200,extra={}){
 return Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
}
export function sameOrigin(req){
 try{
  return req.headers.get('origin')===new URL(req.url).origin&&(!req.headers.has('sec-fetch-site')||req.headers.get('sec-fetch-site')==='same-origin');
 }catch{return false;}
}
export async function boundedJson(req,maxBytes){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return {error:json({error:'Unsupported media type'},415)};
 const length=req.headers.get('content-length');
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>maxBytes))return {error:json({error:'Request too large'},413)};
 try{
  const reader=req.body.getReader(),chunks=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel();return {error:json({error:'Request too large'},413)}}chunks.push(value)}
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
  if(!data||typeof data!=='object'||Array.isArray(data))return {error:json({error:'Invalid request'},400)};
  return {data};
 }catch{return {error:json({error:'Invalid request'},400)}}
}
