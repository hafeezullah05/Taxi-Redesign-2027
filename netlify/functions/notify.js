// Optional owner nudge: never accepts personal data or arbitrary message text.
export default async (req) => {
 const reply = (success,status=200) => Response.json({success},{status});
 if(req.method!=='POST') return reply(false,405);
 if(process.env.CTS_LIVE_ENABLED!=='true'||process.env.CTS_NOTIFY_ENABLED!=='true') return reply(false,503);
 // Require a shared server-side authorization token; client never receives it.
 if(!process.env.CTS_NOTIFY_TOKEN || req.headers.get('authorization') !== 'Bearer '+process.env.CTS_NOTIFY_TOKEN) return reply(false,401);
 const phone=process.env.CALLMEBOT_PHONE, key=process.env.CALLMEBOT_APIKEY;
 if(!phone||!key)return reply(false,503);
 try{const url=new URL('https://api.callmebot.com/whatsapp.php');url.searchParams.set('phone',phone);url.searchParams.set('apikey',key);url.searchParams.set('text','New booking request. Check email.');const result=await fetch(url,{signal:AbortSignal.timeout(8000)});return reply(result.ok)}catch{return reply(false,502)}
};
export const config={path:'/api/notify'};
