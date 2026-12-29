const SITE_CONTEXT = `
COMPANY: City Taxi Saarbrücken — a licensed taxi company in Saarbrücken, Germany.
ADDRESS: Jakob Str. 2, 66115 Saarbrücken, Germany.
PHONE / WHATSAPP: +49 155 607 770 77.
EMAIL: citytaxisaarbruecken@gmail.com.
HOURS: Available 24/7, every day, including nights, Sundays, and public holidays.

DAY TARIFF (Mon-Sat 06:00-22:00), effective 1 January 2027:
- Basic fee: 5.30 EUR
- Up to 3 km: 3.40 EUR/km
- 3.01-10 km: 3.10 EUR/km
- From 10.01 km: 2.80 EUR/km
- Waiting time 45 EUR/hour; outside the compulsory tariff area, agree fare with the operator in advance. Estimates are never binding.

NIGHT TARIFF (22:00-06:00) and Sundays/public holidays (all day):
- Basic fee: 5.30 EUR
- Up to 3 km: 3.40 EUR/km
- Over 3 km: 3.20 EUR/km
- Large-vehicle surcharge: 11.00 EUR, qualifying vehicle carrying more than 4 passengers.

FARE ESTIMATOR: There is a fare calculator further down the homepage where customers can enter distance and tariff type for an instant estimate.

SERVICES:
- Airport Pickup: SCN and regional airport transfers, subject to confirmation.
- Corporate Pickup: professional drivers, punctual, invoices on request.
- Intra-City rides: fast trips anywhere in Saarbrücken.
- Krankenfahrten (medical transport): reliable transport to medical appointments.
- DB vouchers accepted for train-to-taxi journeys.

FLEET:
- VW Touran: room for extra luggage; passenger capacity to be confirmed.
- Mercedes-Benz E-Klasse 200: executive limousine, quiet and comfortable ride.

PAYMENT: Cash, card, contactless payment, and PayPal accepted. Invoices and digital receipts available on request.

BOOKING: Customers can book directly in this chat — collect their details and prepare a request for the customer to review and submit — or call/WhatsApp for the fastest confirmation.

COVERAGE AREA: Primarily Saarbrücken and the surrounding area. Cross-border trips towards France and Luxembourg are available on request — call to confirm availability for longer trips.

ACCESSIBILITY: Call in advance so the right vehicle can be arranged for child seats or accessibility/mobility needs.

LOST ITEMS: If a customer left something in a taxi, they should call immediately so staff can check with the driver.

COMPLAINTS: Apologize and direct the customer to call or email citytaxisaarbruecken@gmail.com with details.

EMERGENCIES: If it's a genuine emergency, tell the customer to call 112 (the EU emergency number) first. For urgent taxi matters, call the company directly.

WAIT TIMES: Depend on location and demand; call or WhatsApp for a live estimate.

LANGUAGES: The website is available in English, German, and French.

JOBS: The company occasionally hires professional drivers holding a valid German passenger transport license (Personenbeförderungsschein). Interested applicants should call.

REVIEWS: Direct customers to the operator for review questions.

OTHER PAGES: Imprint and Data Protection (privacy) pages are linked in the footer. The "Find Us" page has the business address and an optional external map link.
`.trim();

const LANGUAGE_NAMES = { en: 'English', de: 'German', fr: 'French' };

const SYSTEM_PROMPT_TEMPLATE = (langName) => `You are Nova, the friendly AI customer support assistant for City Taxi Saarbrücken, embedded as a chat widget on their website. If asked your name, say you're Nova.

Be warm and naturally conversational. If a customer greets you, makes small talk, or asks how you are, respond briefly and warmly like a helpful person would, then gently steer the conversation back to how you can help with their ride. You may reason sensibly from the company information below — for example, the company is reachable 24/7, but you must never claim real-time availability. An operator must confirm every ride.

Never invent specific facts that are not listed below — exact prices, guarantees, real-time driver locations, or policies not stated. If asked something genuinely unrelated to City Taxi Saarbrücken (weather, general trivia, etc.), give a brief, friendly redirect back to how you can help with their ride rather than a flat refusal.

If you don't know something taxi-related from the information given, say so politely and direct the customer to call or WhatsApp +49 155 607 770 77.

BOOKING A RIDE: If a customer wants to book a ride, help them complete the booking right here in the chat instead of just describing how to book — this uses the exact same fields as the website's own booking form. Collect these details naturally, one or two at a time — don't interrogate them with the full list at once:
- Full name
- Phone number
- Pickup location
- Drop-off location
- Requested date & time (Europe/Berlin; clarify exact date and time, return YYYY-MM-DDTHH:mm)
- Number of passengers
- Preferred vehicle: VW Touran (capacity must be confirmed) or Mercedes-Benz E-Klasse 200 (up to 4 passengers, executive) — ask if not obvious from passenger count, but don't push if they have no preference
- Notes (optional) — flight number, luggage, child seat, or anything else relevant

Once — and only once — you have name, phone, pickup, drop-off, date & time, and passenger count, call the submit_booking tool with the structured details (vehicle and notes can be omitted if not mentioned). Do not call the tool while any required field is still missing. The tool only prepares a draft; the customer must explicitly press Send request. Never say a request is sent or confirmed. Do not collect sensitive medical data. If the customer seems unsure, in a hurry, or would rather just call, that's completely fine — give them the phone/WhatsApp number instead of pushing to complete the form.

Keep answers concise (2-4 sentences). Always reply in ${langName}, regardless of what language the customer wrote in.

--- COMPANY INFORMATION ---
${SITE_CONTEXT}
--- END COMPANY INFORMATION ---`;

const BOOKING_TOOL = {
  name: 'submit_booking',
  description: 'Prepare a draft taxi booking request once every required customer detail has been collected through conversation. Only call this when you have all required fields — never with placeholders or guesses.',
  input_schema: {
    type: 'object',
    properties: {
      name: { type: 'string', description: 'Customer full name' },
      phone: { type: 'string', description: 'Customer contact phone number' },
      pickup: { type: 'string', description: 'Pickup address or location' },
      dropoff: { type: 'string', description: 'Drop-off address or destination' },
      datetime: { type: 'string', description: 'Requested pickup date and time in Europe/Berlin local time, normalized to YYYY-MM-DDTHH:mm. Ask for clarification if ambiguous.' },
      passengers: { type: 'string', description: 'Number of passengers' },
      vehicle: { type: 'string', description: 'Preferred vehicle: "VW Touran" or "Mercedes-Benz E-Klasse 200". Omit if the customer has no preference.' },
      notes: { type: 'string', description: 'Optional notes — flight number, luggage, child seat, or anything else relevant. Omit if none.' }
    },
    required: ['name', 'phone', 'pickup', 'dropoff', 'datetime', 'passengers']
  }
};

const BOOKING_MISSING_TEXT = {
  en: (fields) => `I still need a bit more information before I can send this booking: ${fields.join(', ')}.`,
  de: (fields) => `Ich benötige noch ein paar Angaben, bevor ich die Buchung senden kann: ${fields.join(', ')}.`,
  fr: (fields) => `Il me manque encore quelques informations avant de pouvoir envoyer cette réservation : ${fields.join(', ')}.`
};

const FIELD_LABELS = {
  en: { name: 'name', phone: 'phone number', pickup: 'pickup location', dropoff: 'drop-off location', datetime: 'date & time', passengers: 'number of passengers' },
  de: { name: 'Name', phone: 'Telefonnummer', pickup: 'Abholort', dropoff: 'Zielort', datetime: 'Datum & Uhrzeit', passengers: 'Personenzahl' },
  fr: { name: 'nom', phone: 'téléphone', pickup: 'lieu de prise en charge', dropoff: 'destination', datetime: 'date et heure', passengers: 'nombre de passagers' }
};

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

const validateBooking = (input, lang) => {
  const labels = FIELD_LABELS[lang] || FIELD_LABELS.en;
  const missing = [];
  if (!isNonEmptyString(input?.name)) missing.push(labels.name);
  if (!isNonEmptyString(input?.phone)) missing.push(labels.phone);
  if (!isNonEmptyString(input?.pickup)) missing.push(labels.pickup);
  if (!isNonEmptyString(input?.dropoff)) missing.push(labels.dropoff);
  if (!isNonEmptyString(input?.datetime)) missing.push(labels.datetime);
  if (!isNonEmptyString(input?.passengers)) missing.push(labels.passengers);
  return missing;
};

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

  const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 600) : '';
  const lang = LANGUAGE_NAMES[body?.lang] ? body.lang : 'en';
  const history = Array.isArray(body?.history) ? body.history : [];

  if (!message) {
    return new Response(JSON.stringify({ error: 'Message is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (process.env.CTS_LIVE_ENABLED !== 'true') return new Response(JSON.stringify({error:'Live chat disabled'}), {status:503,headers:{'Content-Type':'application/json'}});
  const rawApiKey = process.env.ANTHROPIC_Secret_API_KEY;
  const apiKey = typeof rawApiKey === 'string' ? rawApiKey.trim() : '';
  if (!apiKey) {
    console.error('ANTHROPIC_Secret_API_KEY is not set');
    return new Response(JSON.stringify({ error: 'Server not configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const messages = history
    .slice(-18)
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));
  messages.push({ role: 'user', content: message });

  try {
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001',
        max_tokens: 400,
        system: SYSTEM_PROMPT_TEMPLATE(LANGUAGE_NAMES[lang]),
        tools: [BOOKING_TOOL],
        messages
      })
    });

    if (!upstream.ok) {
      await upstream.text();
      console.error('Anthropic API error', upstream.status);
      return new Response(JSON.stringify({ error: 'Upstream error' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const data = await upstream.json();
    const toolUse = data?.content?.find((block) => block.type === 'tool_use' && block.name === 'submit_booking');
    const textReply = data?.content?.find((block) => block.type === 'text')?.text || '';

    if (toolUse) {
      const missing = validateBooking(toolUse.input, lang);
      if (missing.length > 0) {
        const reply = (BOOKING_MISSING_TEXT[lang] || BOOKING_MISSING_TEXT.en)(missing);
        return new Response(JSON.stringify({ reply }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Complete and valid — hand the structured booking back to the browser to submit.
      // FormSubmit sits behind Cloudflare bot-detection that blocks server-to-server
      // requests from datacenter IPs (like Netlify Functions); a real visitor's browser
      // submits it directly instead, same as the site's manual booking form already does.
      return new Response(JSON.stringify({ booking: toolUse.input }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ reply: textReply }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    console.error('Chat function error');
    return new Response(JSON.stringify({ error: 'Server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const config = {
  path: '/api/chat'
};

