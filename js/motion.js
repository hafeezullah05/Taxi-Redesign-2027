(() => {
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduced.matches, vehicle=0, elapsed=0, previous=0, lastSwitch=0, frame;
const toggle=document.getElementById('motionToggle'), canvas=document.getElementById('journeyCanvas'), ctx=canvas.getContext('2d');
const buttons=[...document.querySelectorAll('[data-vehicle]')],slides=[...document.querySelectorAll('.vehicle-slide')],steps=[...document.querySelectorAll('[data-step]')];
function select(i){vehicle=i;slides.forEach((s,j)=>{s.classList.toggle('active',i===j);s.setAttribute('aria-hidden',String(i!==j))});buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));document.getElementById('stageName').innerHTML=i?'Volkswagen<br>Touran':'Mercedes-Benz<br>E-Klasse';}
function updateToggle(){toggle.setAttribute('aria-pressed',String(paused));toggle.textContent=(paused?'▶ ':'Ⅱ ')+CTS.t(paused?'playMotion':'pauseMotion');toggle.setAttribute('aria-label',CTS.t(paused?'playMotion':'pauseMotion'))}
function setPaused(v){paused=v;updateToggle();previous=0;if(!v&&!frame)frame=requestAnimationFrame(loop)}
buttons.forEach((b,i)=>b.addEventListener('click',()=>{select(i);lastSwitch=elapsed;setPaused(true)}));
toggle.addEventListener('click',()=>setPaused(!paused));
document.getElementById('replayJourney').addEventListener('click',()=>{elapsed=0;lastSwitch=0;setPaused(false);draw(0)});
reduced.addEventListener('change',e=>setPaused(e.matches));document.addEventListener('city-language',updateToggle);
function rect(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function line(x1,y1,x2,y2,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()}
function ease(v){v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
function draw(ms){
 const t=(ms%11000)/1000;let phase=t<3.6?0:t<7.2?1:2;steps.forEach((s,i)=>s.classList.toggle('active',i===phase));
 const sky=ctx.createLinearGradient(0,0,0,360);sky.addColorStop(0,'#c7d9ca');sky.addColorStop(1,'#e6e9df');ctx.fillStyle=sky;ctx.fillRect(0,0,1000,360);
 circle(805,69,34,'#f8f3d9');
 // Original abstract city skyline, inspired by Saarbrücken's streets.
 [[0,120,105,116],[110,90,90,146],[205,130,68,106],[283,104,126,132],[428,118,90,118],[534,78,115,158],[663,126,80,110],[755,99,110,137],[876,143,124,93]].forEach(([x,y,w,h],j)=>{rect(x,y,w,h,4,j%2?'#aabfb0':'#b8cabc');for(let i=x+16;i<x+w-10;i+=24)for(let k=y+19;k<220;k+=25)rect(i,k,9,13,2,'#d7e1d3')});
 poly([[363,104],[394,44],[425,104]],'#759384');rect(386,76,15,160,1,'#759384');circle(394,43,3,'#759384');
 // pavement, road and markings
 rect(0,230,1000,32,0,'#dde0d6');rect(0,262,1000,98,0,'#40564d');rect(0,257,1000,6,0,'#f8f5de');
 for(let x=-15;x<1000;x+=130)rect(x,324,74,4,2,'#e8e9da');
 // stop marker and pavement
 line(663,135,663,239,'#506c5e',5);rect(641,121,44,43,9,'#d9f36e');ctx.fillStyle='#21392e';ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.fillText('TAXI',663,148);
 // waiting passenger walks toward rear door and boards
 if(t<6.35){const walk=ease((t-3.55)/2.5),x=592-68*walk,y=227;ctx.save();ctx.globalAlpha=t>5.85?Math.max(0,1-(t-5.85)/.5):1;circle(x,y-48,11,'#aa785c');rect(x-9,y-38,19,30,7,'#946d49');line(x-4,y-8,x-7+Math.sin(t*7)*4,y+12,'#273b34',6);line(x+5,y-8,x+9-Math.sin(t*7)*4,y+12,'#273b34',6);line(x+9,y-29,x+17,y-13,'#aa785c',5);rect(x+15,y-12,16,19,3,'#253d33');ctx.restore()}
 const carX=t<3.5?-260+ease(t/3.5)*640:t<7.2?380:380+ease((t-7.2)/3.3)*780;
 ctx.save();ctx.translate(carX,251);ctx.fillStyle='#152a2360';ctx.beginPath();ctx.ellipse(108,43,125,13,0,0,Math.PI*2);ctx.fill();
 // original side-profile illustration
 rect(0,-5,238,49,15,'#f4edcf');poly([[40,-5],[68,-41],[147,-41],[184,-5]],'#f4edcf');poly([[70,-34],[105,-34],[105,-7],[50,-7]],'#44685c');poly([[112,-34],[145,-34],[170,-7],[112,-7]],'#44685c');line(110,-34,110,38,'#b3b5a2',2);line(171,0,171,35,'#b3b5a2',1);rect(91,-52,39,14,4,'#d7f56c');ctx.fillStyle='#203a2e';ctx.font='bold 9px system-ui';ctx.fillText('TAXI',110,-42);rect(224,4,12,10,3,'#f9ffdc');rect(0,5,9,11,2,'#b95748');line(20,25,216,25,'#d5c8a9',2);
 if(t>4.65&&t<6.55){const opening=ease((t-4.65)/.35)*(1-ease((t-6.15)/.4));poly([[112,0],[112+39*opening,-9],[112+39*opening,30],[112,35]],'#d4c6a9');line(112,0,112,35,'#a09884',2)}
 [46,191].forEach(x=>{circle(x,41,20,'#20352d');circle(x,41,11,'#91a29a');let angle=t*5;line(x+Math.cos(angle)*8,41+Math.sin(angle)*8,x-Math.cos(angle)*8,41-Math.sin(angle)*8,'#d9e2d9',2)});
 ctx.restore();
}
function loop(ts){frame=0;if(paused)return;if(previous)elapsed+=Math.min(ts-previous,80);previous=ts;draw(elapsed);if(elapsed-lastSwitch>5500){select(1-vehicle);lastSwitch=elapsed}frame=requestAnimationFrame(loop)}
select(0);updateToggle();draw(4000);if(!paused)frame=requestAnimationFrame(loop);
})();
