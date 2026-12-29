/* Saarland regulated tariff effective 2027-01-01. Distance estimate, not a quotation. */
globalThis.CityTariff = Object.freeze({
  estimate(km, period='day', large=false, waitMinutes=0) {
    if(!Number.isFinite(km)||km<0||!Number.isFinite(waitMinutes)||waitMinutes<0) throw new RangeError('Invalid distance or waiting time');
    return 5.30 + Math.min(km,3)*3.40 + (period==='day' ? Math.min(Math.max(km-3,0),7)*3.10+Math.max(km-10,0)*2.80 : Math.max(km-3,0)*3.20) + (large?11:0) + waitMinutes*45/60;
  }
});
