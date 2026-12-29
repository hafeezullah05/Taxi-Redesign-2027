// Saarland, 1 Jan 2027. The estimate and the published table share these rates.
(() => {
  const rates=Object.freeze({base:5.30,first:3.40,middle:3.10,long:2.80,night:3.20,wait:45,extra:11});
  function breakdown(km,period='day',large=false,waitMinutes=0){
    if(!Number.isFinite(km)||km<0||!Number.isFinite(waitMinutes)||waitMinutes<0||!['day','night'].includes(period))throw new RangeError('Invalid fare input');
    const parts={base:rates.base,first:Math.min(km,3)*rates.first};
    if(period==='day'){
      parts.middle=Math.min(Math.max(km-3,0),7)*rates.middle;
      parts.long=Math.max(km-10,0)*rates.long;
    }else parts.night=Math.max(km-3,0)*rates.night;
    parts.wait=waitMinutes*(rates.wait/60);
    parts.extra=large?rates.extra:0;
    return parts;
  }
  function estimate(...args){return Object.values(breakdown(...args)).reduce((sum,cost)=>sum+cost,0)}
  function format(amount,lang){return new Intl.NumberFormat(lang==='en'?'en-IE':lang,{style:'currency',currency:'EUR'}).format(amount)}
  globalThis.CityTariff=Object.freeze({rates,breakdown,estimate,format});
})();
