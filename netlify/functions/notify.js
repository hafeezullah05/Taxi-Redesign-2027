import {timingSafeEqual} from 'node:crypto';
import {json,boundedJson} from '../lib/security.js';
import {dispatch,production} from '../lib/dispatch.js';
import '../../js/booking-rules.js';

// Optional, authenticated Google Form submission. Never re-send the primary booking.
export default async function notify(req){
 const fail=status=>json({success:false},status);
 if(req.method!=='POST')return fail(405);
 const env=process.env;
 if(!production(env,req)||env.CTS_LIVE_ENABLED!=='true'||env.CTS_GOOGLE_FORM_ENABLED!=='true')return fail(503);
 const secret=env.CTS_NOTIFY_TOKEN||'', auth=Buffer.from(req.headers.get('authorization')||'');
 const expected=Buffer.from('Bearer '+secret);
 if(secret.length<32||auth.length!==expected.length||!timingSafeEqual(auth,expected))return fail(401);
 const {data,error}=await boundedJson(req,8192);
 if(error)return error;
 if(!CityBooking.validated(data)||!/^GF-[A-F0-9]{16}$/.test(data.reference||''))return fail(400);
 const outcomes=await dispatch(data,data.reference);
 const success=!!Object.keys(outcomes).length&&Object.values(outcomes).every(Boolean);
 return json({success,outcomes},success?200:502);
}
export const config={path:'/api/notify',rateLimit:{windowLimit:10,windowSize:60,aggregateBy:['ip','domain']}};
