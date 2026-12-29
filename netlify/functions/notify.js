// Sends a short WhatsApp reminder to the business owner via CallMeBot whenever a
// booking comes in — a nudge to go check email, not the booking record itself
// (that's the FormSubmit email, sent separately from the browser). Failure here
// should never block or alarm the customer, since their booking already succeeded
// by the time this is called — always resolves with a plain success flag.

export default async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 900) : '';
  if (!message) {
    return new Response(JSON.stringify({ error: 'Message is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const phone = (process.env.CALLMEBOT_PHONE || '').trim();
  const apiKey = (process.env.CALLMEBOT_APIKEY || '').trim();

  if (!phone || !apiKey) {
    console.error('CallMeBot credentials are not configured (CALLMEBOT_PHONE / CALLMEBOT_APIKEY)');
    return new Response(JSON.stringify({ success: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(url);
    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '(no body)');
      console.error('CallMeBot error', upstream.status, errText);
    }
    return new Response(JSON.stringify({ success: upstream.ok }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    console.error('Notify function error', err);
    return new Response(JSON.stringify({ success: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const config = {
  path: '/api/notify'
};

