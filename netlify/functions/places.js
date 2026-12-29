const response=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default async function places(req){
 const enabled=process.env.CTS_PLACES_ENABLED==='true'&&Boolean(process.env.GOOGLE_PLACES_API_KEY);
 if(req.method==='GET')return response({enabled});
 if(req.method!=='POST')return response({error:'Method not allowed'},405);
 if(!enabled)return response({error:'Unavailable'},503);
 if(req.headers.get('origin')!==new URL(req.url).origin)return response({error:'Forbidden'},403);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return response({error:'Invalid request'},415);
 let body;
 try{
  const reader=req.body.getReader(); let size=0; const chunks=[];
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2048){await reader.cancel();return response({error:'Request too large'},413)}chunks.push(value)}
  body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 }catch{return response({error:'Invalid request'},400)}
 const input=typeof body?.input==='string'?body.input.trim():'',lang=body?.lang;
 if(input.length<3||input.length>160||!['de','en','fr'].includes(lang))return response({error:'Invalid request'},400);
 try{
  const result=await fetch('https://places.googleapis.com/v1/places:autocomplete',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':process.env.GOOGLE_PLACES_API_KEY,'X-Goog-FieldMask':'suggestions.placePrediction.text.text'},body:JSON.stringify({input,languageCode:lang,locationBias:{circle:{center:{latitude:49.234,longitude:6.996},radius:50000}},includedRegionCodes:['de','fr','lu','be'],includedPrimaryTypes:['street_address','premise','subpremise','route']}),signal:AbortSignal.timeout(6000)});
  if(!result.ok)return response({error:'Unavailable'},503);
  const data=await result.json();
  return response({suggestions:(data.suggestions||[]).map(x=>x.placePrediction?.text?.text).filter(x=>typeof x==='string'&&x.length<=240).slice(0,5)});
 }catch{return response({error:'Unavailable'},503)}
}
export const config={path:'/api/places',rateLimit:{windowLimit:45,windowSize:60,aggregateBy:['ip','domain']}};
