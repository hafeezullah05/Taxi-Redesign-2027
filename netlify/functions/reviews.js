import {boundedJson,json,sameOrigin} from '../lib/security.js';
import {production} from '../lib/dispatch.js';

// Listing identifier from the operator's original Google reviews link.
const CID='13072678545120459337';
const maps=['www.google.com','maps.google.com','maps.app.goo.gl'];
function trusted(value,hosts=maps){
 try{
  const url=new URL(value);
  return url.protocol==='https:'&&hosts.includes(url.hostname)&&!url.username&&!url.password&&!url.port?url.href:'';
 }catch{return ''}
}
function correctListing(place){
 const href=trusted(place.googleMapsUri);
 if(!href)return false;
 const id=new URL(href).searchParams.get('cid');
 if(id)return id===CID;
 // Some Maps links use a path instead of a numeric CID.
 return place.internationalPhoneNumber?.replace(/\D/g,'')==='4915560777077';
}
function reviewData(item){
 const author=item?.authorAttribution;
 const source=trusted(item?.googleMapsUri),profile=trusted(author?.uri);
 const photo=trusted(author?.photoUri,['lh3.googleusercontent.com']);
 const text=item?.originalText?.text||'';
 const lang=item?.originalText?.languageCode;
 const date=Date.parse(item?.publishTime);
 if(!source||!profile||!author?.displayName||typeof text!=='string'||!Number.isFinite(date)||
    !Number.isInteger(item.rating)||item.rating<1||item.rating>5)return null;
 return {source,profile,photo,name:author.displayName,text,rating:item.rating,
  language:/^[a-z]{2,3}(-[a-zA-Z0-9]+)*$/.test(lang)?lang:'und',date:new Date(date).toISOString()};
}
export default async function reviews(req){
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 if(!sameOrigin(req))return json({error:'Forbidden'},403);
 const env=process.env,key=env.GOOGLE_PLACES_API_KEY,place=env.CTS_GOOGLE_PLACE_ID;
 const unavailable=()=>json({error:'Unavailable'},503);
 if(!production(env,req)||env.CTS_LIVE_ENABLED!=='true'||env.CTS_REVIEWS_ENABLED!=='true'||
    !key||!place||!/^[-_A-Za-z0-9]{10,256}$/.test(place))return unavailable();
 const parsed=await boundedJson(req,128);
 if(parsed.error)return parsed.error;
 const {lang}=parsed.data;
 if(!['de','en','fr','tr','ar'].includes(lang)||Object.keys(parsed.data).length!==1)return json({error:'Invalid language'},400);
 try{
  const result=await fetch('https://places.googleapis.com/v1/places/'+place+'?languageCode='+lang,{
   headers:{'X-Goog-Api-Key':key,'X-Goog-FieldMask':'googleMapsUri,internationalPhoneNumber,reviews'},
   signal:AbortSignal.timeout(6000),redirect:'error',cache:'no-store'
  });
  if(!result.ok)return unavailable();
  const data=await result.json();
  if(!correctListing(data)||!Array.isArray(data.reviews)||!data.reviews.length)return unavailable();
  // Keep the entire Google-ordered set, including low ratings and star-only reviews.
  const items=data.reviews.map(reviewData);
  if(items.some(r=>!r)||items.length>5)return unavailable();
  return json({items});
 }catch{return unavailable()}
}
export const config={path:'/api/reviews',rateLimit:{windowLimit:8,windowSize:60,aggregateBy:['ip','domain']}};
