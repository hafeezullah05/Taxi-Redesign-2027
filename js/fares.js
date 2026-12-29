(() => {
  const tabs=[document.getElementById('estimateTab'),document.getElementById('ratesTab')];
  function select(index,focus=true){
    tabs.forEach((tab,i)=>{
      tab.setAttribute('aria-selected',String(index===i));
      tab.tabIndex=index===i?0:-1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden=index!==i;
    });
    if(focus)tabs[index].focus({preventScroll:true});
  }
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>select(i));
    tab.addEventListener('keydown',event=>{
      const move={ArrowRight:1-i,ArrowLeft:1-i,Home:0,End:1};
      if(!Object.hasOwn(move,event.key))return;
      event.preventDefault();
      select(move[event.key]);
    });
  });
  const showLinkedRates=()=>{if(location.hash==='#rates')select(1,false)};
  window.addEventListener('hashchange',showLinkedRates);
  showLinkedRates();
  document.querySelectorAll('a[href="#fares"]').forEach(link=>link.addEventListener('click',()=>{
    if(link.dataset.i==='faqFareLink')select(0);
  }));
})();
