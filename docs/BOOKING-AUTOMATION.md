# Booking notifications and acknowledgements

Everything is off in this review build. Do not put keys in frontend files, the repository or Google Form questions. No mailbox permissions are needed.

## Website and Nova

The primary email to citytaxisaarbruecken@gmail.com uses FormSubmit, as in the original website. Both flows require a deliberate Send. The server validates the request and waits for FormSubmit acceptance. It then tries two independent deliveries in parallel with a shared CT reference. The trigger is acceptance by the provider, which can precede inbox arrival. A failed primary send triggers neither delivery.

- The internal WhatsApp template goes only to +49 155 607 770 77. A short template includes the reference, Berlin pickup time, passenger count and vehicle choice. Dispatch uses the reference to find the full details in email.
- A rider who provides an email can receive a plain-text acknowledgement in German, English, French, Turkish or Arabic. It contains the reference and contact details, without addresses, caller name, free-text notes or marketing. A driver or dispatcher still has to confirm the trip. Reply-To goes to the existing company mailbox.
- A failed receipt is shown as a separate warning. A notification failure is logged by reference and channel only. Do not resend an accepted ride. The code checks provider acceptance. Monitor WhatsApp delivery statuses and email bounces in the provider dashboards. There is no persistent retry queue. Review failed or ambiguous deliveries manually against the primary inbox.

## Configuration after approval

1. Confirm recipients, provider terms, privacy notices, processing agreements, retention, lawful basis, international transfers and operating procedures. Confirm sender authentication and anti-spam controls. Verify the canonical Netlify site and scope all live settings to production only. Use separate test recipients and a controlled environment for any authorized end-to-end trials. Local tests replace all provider requests.
2. Keep the existing FormSubmit destination active. The build requires the production context, the exact canonical URL and CTS_LIVE_ENABLED=true. Functions also check the request URL and the main site URL. Use Netlify environment settings for Functions and, for the public boolean flags only, Builds. Indexing has its own switch.
3. For email use Resend with a verified citytaxisaarbrucken.de sending domain, a sending-only RESEND_API_KEY and CTS_RECEIPT_FROM set to an approved mailbox on that domain. Set CTS_RECEIPTS_ENABLED=true for builds and functions and rebuild. Without this flag the production UI hides the optional field. The sandbox shows the field so it can be reviewed. Reference the [email API](https://resend.com/docs/api-reference/emails/send-email).
4. For WhatsApp use an approved Meta Cloud API sender distinct from the receiving dispatch number. Confirm the recipient opted in. Configure WA_PHONE_NUMBER_ID, WA_ACCESS_TOKEN, WA_GRAPH_VERSION (a supported vNN.0), WA_TEMPLATE and CTS_NOTIFY_ENABLED=true for functions only. Obtain approval for a German positional template with the exact field order below. Use only one template at a time. See [Meta's template API example](https://www.postman.com/meta/whatsapp-business-platform/request/o65u5m5/send-message-template-text).
5. Start with the short template. The extended template needs a separate review of passenger data sharing with Meta and access controls on the dispatch handset. Only enable CTS_WA_TRIP_DETAILS=true together with its matching approved template. Omit health data and free-text notes in both cases. Retain the full original message in the normal dispatch inbox under the approved retention policy.

### Suggested German template

    Neue Fahrtanfrage {{1}}. Abholung am {{2}} Uhr (Ortszeit Saarbrücken).
    Fahrgäste {{3}}. Fahrzeugwunsch {{4}}.
    Bitte E-Mail prüfen und die Fahrt persönlich bestätigen.

The extended template adds the following line before the last sentence.

    Kontakt {{5}} · {{6}}. Strecke von {{7}} nach {{8}}.

## Separate Google Forms intake

Only use this for a separate, verified Google Form that already notifies the team. Do not install it for a copy of the website's submissions. It does not read Gmail, backfill responses, create another owner email or send a response to the Google notification sender.

1. In the actual form's bound Apps Script project, use [integrations/google-forms.gs](../integrations/google-forms.gs). Match the unique question titles in the questions object. Require name, phone, pickup, destination, pickup time as a short answer YYYY-MM-DD HH:mm in Saarbrücken time, and passenger count 1–8. Leave vehicle blank or use VW Touran or Mercedes-Benz E-Klasse 200. Language is optional and accepts de, en or fr. Do not collect sensitive notes.
2. Keep the primary Google Forms email notification enabled. If receipts are wanted, collect verified respondent email addresses and disable any duplicate automatic receipts. Update the form privacy notice first. Set the script property SEND_RECEIPTS to true only after enabling the email provider.
3. Configure a new random CTS_NOTIFY_TOKEN of at least 32 characters in both restricted Script Properties and Netlify Functions. Keep the pool of script editors small. Set CTS_GOOGLE_FORM_ENABLED=true in the production functions only after the above checks. The website itself never calls this endpoint.
4. Install exactly one trigger for onCityTaxiSubmit with the source From form and event On form submit. Use a form-bound trigger, not a spreadsheet trigger. Set the script property ENABLED to true last. Duplicate responses among the last 30 IDs are ignored. Inspect failed Apps Script executions and follow up manually on any reported reference. Remove the trigger or turn ENABLED off to stop processing.
5. Check the [event schema](https://developers.google.com/apps-script/guides/triggers/events#google_forms_events) and [FormResponse methods](https://developers.google.com/apps-script/reference/forms/form-response). Use a dedicated test form and fictional data for acceptance testing once authorized.
