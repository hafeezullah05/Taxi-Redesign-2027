(() => {
  const root=document.getElementById('quickContact'),toggle=document.getElementById('quickContactToggle'),menu=document.getElementById('quickContactMenu'),top=document.getElementById('backToTop');
  if(!root||!toggle||!menu||!top)return;
  const nova=document.getElementById('novaPanel'),novaClose=document.getElementById('novaClose');
  function setOpen(open,focus=false){
    menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
    if(focus)toggle.focus({preventScroll:true});
  }
  toggle.addEventListener('click',()=>{
    const opening=menu.hidden;
    if(opening&&nova&&!nova.hidden){novaClose?.click();toggle.focus({preventScroll:true});}
    setOpen(opening);
  });
  document.addEventListener('click',e=>{if(!menu.hidden&&!root.contains(e.target))setOpen(false);});
  menu.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>setOpen(false,true)));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){e.preventDefault();setOpen(false,true);}});
  const footer=document.getElementById('contact'),dock=document.getElementById('footerDock');
  let docked=false;
  const refresh=()=>{
    top.hidden=window.scrollY<Math.min(480,window.innerHeight*.65);
    const next=Boolean(footer?.getBoundingClientRect&&footer.getBoundingClientRect().top<window.innerHeight+110);
    if(next!==docked){docked=next;dock?.classList?.toggle('is-docked',docked);if(!menu.hidden)setOpen(false);}
  };
  window.addEventListener('scroll',refresh,{passive:true});
  window.addEventListener('resize',refresh,{passive:true});
  top.addEventListener('click',()=>{
    setOpen(false);
    document.querySelector('.site-header .brand')?.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  refresh();
})();
