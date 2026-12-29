// Optional script bound to an independent City Taxi Google Form.
// Configure one installable "From form / On form submit" trigger. See docs.
const questions = {
  name: 'Name', phone: 'Phone', pickup: 'Pickup address', dropoff: 'Destination',
  datetime: 'Pickup time', passengers: 'Passengers', vehicle: 'Vehicle', lang: 'Language'
};

function onCityTaxiSubmit(e) {
  const settings = PropertiesService.getScriptProperties();
  if (settings.getProperty('ENABLED') !== 'true') return;
  const token = settings.getProperty('CTS_NOTIFY_TOKEN');
  if (!token || token.length < 32 || !e || !e.response || !e.response.getId()) {
    throw new Error('Review the form trigger and configuration');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const id = e.response.getId();
    // Bound the de-duplication ledger. No rider details or answers are stored here.
    const recent = JSON.parse(settings.getProperty('RECENT_REQUESTS') || '[]');
    if (recent.some(row => row[0] === id)) return;
    const values = Object.create(null);
    e.response.getItemResponses().forEach(item => {
      values[item.getItem().getTitle()] = String(item.getResponse()).trim();
    });
    const data = {};
    Object.keys(questions).forEach(key => { data[key] = values[questions[key]] || ''; });
    data.datetime = data.datetime.replace(' ', 'T');
    data.lang = data.lang || 'de';
    data.email = settings.getProperty('SEND_RECEIPTS') === 'true'
      ? (e.response.getRespondentEmail() || '') : '';
    data.reference = 'GF-' + Utilities.getUuid().replace(/-/g, '').slice(0,16).toUpperCase();
    // Record before dispatch. Ambiguous failures require manual follow-up, not a second alert.
    settings.setProperty('RECENT_REQUESTS',JSON.stringify([[id,data.reference]].concat(recent.slice(0,29))));
    const res = UrlFetchApp.fetch('https://citytaxisaarbrucken.de/api/notify', {
      method:'post',contentType:'application/json',headers:{Authorization:'Bearer '+token},
      payload:JSON.stringify(data),muteHttpExceptions:true,followRedirects:false
    });
    if (res.getResponseCode() !== 200 || JSON.parse(res.getContentText()).success !== true) {
      throw new Error('Review dispatch manually for '+data.reference);
    }
  } finally {
    lock.releaseLock();
  }
}
