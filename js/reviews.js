(()=>{
 'use strict';
 const get=id=>document.getElementById(id);
 const board=get('reviews'),map=get('reviewMap'),panel=get('reviewPanel'),body=get('reviewContent');
 const controls=get('reviewControls'),button=get('reviewLoad'),status=get('reviewStatus');
 const t=key=>window.CTS.t(key);
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){
    board.classList.add('in-view');observer.disconnect();
   }
  },{threshold:0.1});
  observer.observe(board);
 }
 // The local preview and unconfigured sites always offer the two original Google links.
 if(!window.CTS.live||window.CT_CONFIG?.reviews!==true)return;
 get('reviewOptIn').hidden=false;
 let entries=[],index=0,request;
 function node(tag,text){
  const el=document.createElement(tag);el.textContent=text;return el;
 }
 function link(href,text){
  const a=node('a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;
 }
 function render(){
  const item=entries[index],card=document.createElement('article');
  const author=link(item.profile,item.name);author.className='review-author';author.dir='auto';
  if(item.photo){
   const image=document.createElement('img');image.width=image.height=42;image.alt='';
   image.referrerPolicy='no-referrer';image.addEventListener('error',()=>image.remove());image.src=item.photo;author.prepend(image);
  }
  const score=node('span','★'.repeat(item.rating)+'☆'.repeat(5-item.rating));
  score.className='review-score';score.dir='ltr';score.setAttribute('role','img');
  score.setAttribute('aria-label',item.rating+'/5 '+t('reviewsRating'));
  const time=node('time',new Intl.DateTimeFormat(window.CTS.lang,{dateStyle:'medium',timeZone:'Europe/Berlin'}).format(new Date(item.date)));
  time.dateTime=item.date;
  card.append(author,score,time);
  if(item.text){
   const quote=node('blockquote',item.text);quote.lang=item.language;quote.dir='auto';card.append(quote);
  }
  card.append(link(item.source,t('reviewsOriginal')));
  body.replaceChildren(card);get('reviewPage').textContent=(index+1)+' / '+entries.length;
  controls.hidden=entries.length===1;
 }
 function change(step){
  if(entries.length){index=(index+step+entries.length)%entries.length;render()}
 }
 get('reviewPrevious').onclick=()=>change(-1);
 get('reviewNext').onclick=()=>change(1);
 controls.addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();change((e.key==='ArrowRight'?1:-1)*(document.documentElement.dir==='rtl'?-1:1));
 });
 function reset(){
  request?.abort();request=null;index=0;entries=[];body.replaceChildren();
  status.textContent='';button.textContent=t('reviewsLoad');button.setAttribute('aria-expanded','false');
  panel.hidden=true;map.hidden=false;
 }
 button.onclick=async()=>{
  if(request||entries.length){reset();return}
  const controller=request=new AbortController();
  const timer=setTimeout(()=>controller.abort(),9000);
  status.textContent=t('reviewsWait');button.textContent=t('reviewsHide');
  try{
   const res=await fetch('/api/reviews',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({lang:window.CTS.lang}),signal:controller.signal,cache:'no-store'});
   if(!res.ok)throw Error();
   const data=await res.json();
   if(request!==controller)return;
   if(!Array.isArray(data.items)||!data.items.length)throw Error();
   entries=data.items;render();map.hidden=true;panel.hidden=false;
   button.setAttribute('aria-expanded','true');status.textContent='';
  }catch{
   if(request===controller){reset();status.textContent=t('reviewsUnavailable')}
  }finally{clearTimeout(timer);if(request===controller)request=null}
 };
 document.addEventListener('city-language',reset);
 window.addEventListener('pagehide',reset);
})();
