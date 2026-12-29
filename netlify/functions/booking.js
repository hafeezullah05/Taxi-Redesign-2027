import {randomUUID} from 'node:crypto';
import {dispatch,production} from '../lib/dispatch.js';
import {json,sameOrigin,boundedJson} from '../lib/security.js';
import '../../js/booking-rules.js';

// Both the manual form and the confirmed Nova draft use this boundary.
export default async function booking(req){
  if(req.method!=='POST')return json({success:false},405,{Allow:'POST'});
  if(process.env.CTS_LIVE_ENABLED!=='true'||!production(process.env,req))return json({success:false},503);
  if(!sameOrigin(req))return json({success:false},403);
  const {data,error}=await boundedJson(req,8192);
  if(error)return error;
  if(!CityBooking.validated(data))return json({success:false},400);
  const ref='CT-'+randomUUID().slice(0,8).toUpperCase();
  const message=[
    'Reference: '+ref,
    'Pickup: '+data.pickup,'Destination: '+data.dropoff,
    'Date & time (Europe/Berlin): '+data.datetime,'Passengers: '+data.passengers,
    'Vehicle: '+(data.vehicle||'No preference'),data.notes?'Notes: '+data.notes:''
  ].filter(Boolean).join('\n');
  let accepted=false;
  try{
    const response=await fetch('https://formsubmit.co/ajax/citytaxisaarbruecken@gmail.com',{
      method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({Name:data.name,Phone:data.phone,Message:message,_subject:'New City Taxi booking request · '+ref,_captcha:'false'}),
      redirect:'error',signal:AbortSignal.timeout(12000)
    });
    const answer=await response.json();
    accepted=response.ok&&(answer?.success===true||answer?.success==='true');
  }catch{/* No ride details or provider response in logs. */}
  if(!accepted)return json({success:false},502);
  const outcomes=await dispatch(data,ref);
  return json({success:true,reference:ref,receipt:data.email?outcomes.receipt===true:undefined});
}
export const config={path:'/api/booking',rateLimit:{windowLimit:5,windowSize:60,aggregateBy:['ip','domain']}};
