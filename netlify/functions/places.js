import {json as response,sameOrigin,boundedJson} from '../lib/security.js';
export default async function places(req){
 const enabled=process.env.CTS_PLACES_ENABLED==='true'&&Boolean(process.env.GOOGLE_PLACES_API_KEY);
 if(req.method==='GET')return response({enabled});
 if(req.method!=='POST')return response({error:'Method not allowed'},405);
 if(!enabled)return response({error:'Unavailable'},503);
 if(!sameOrigin(req))return response({error:'Forbidden'},403);
 const parsed=await boundedJson(req,2048);
 if(parsed.error)return parsed.error;
 const body=parsed.data;
 const input=typeof body?.input==='string'?body.input.trim():'',lang=body?.lang;
 if(input.length<3||input.length>160||!['de','en','fr','tr','ar'].includes(lang))return response({error:'Invalid request'},400);
 try{
  const result=await fetch('https://places.googleapis.com/v1/places:autocomplete',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':process.env.GOOGLE_PLACES_API_KEY,'X-Goog-FieldMask':'suggestions.placePrediction.text.text'},body:JSON.stringify({input,languageCode:lang,locationBias:{circle:{center:{latitude:49.234,longitude:6.996},radius:50000}},includedRegionCodes:['de','fr','lu','be'],includedPrimaryTypes:['street_address','premise','subpremise','route']}),signal:AbortSignal.timeout(6000)});
  if(!result.ok)return response({error:'Unavailable'},503);
  const data=await result.json();
  return response({suggestions:(data.suggestions||[]).map(x=>x.placePrediction?.text?.text).filter(x=>typeof x==='string'&&x.length<=240).slice(0,5)});
 }catch{return response({error:'Unavailable'},503)}
}
export const config={path:'/api/places',rateLimit:{windowLimit:45,windowSize:60,aggregateBy:['ip','domain']}};
