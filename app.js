'use strict';
const el=id=>document.getElementById(id);
const groups=[
 ['Младшая: новички, 2015 г.р. и младше',{Пн:'16:00–17:00',Чт:'18:00–19:15',Пт:'16:00–17:00',Сб:'16:00–17:30',Вс:'16:00–17:15'},''],
 ['Средняя: 2011–2015 г.р.',{Пн:'17:00–18:30',Вт:'19:00–20:30',Чт:'18:00–19:30',Пт:'17:00–18:30',Сб:'16:00–17:30',Вс:'17:00–18:30'},''],
 ['Старшая: 2011 г.р. и старше',{Пн:'18:30–20:30',Вт:'19:00–21:00',Чт:'19:00–21:00',Пт:'18:30–20:30',Вс:'14:00–16:00'},''],
 ['Взрослые: начинающие спортсмены',{Сб:'17:30–19:00'},'Индивидуальные занятия по договорённости.']], dayNames={Пн:'Понедельник',Вт:'Вторник',Ср:'Среда',Чт:'Четверг',Пт:'Пятница',Сб:'Суббота',Вс:'Воскресенье'};
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';let group=0,chosen=0,selectedPlan=null;
function showGroup(i){group=i;[...el('tabs').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));el('gName').textContent=groups[i][0];el('days').replaceChildren();for(const [d,t] of Object.entries(groups[i][1])){const li=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span');b.textContent=dayNames[d]||d;s.textContent=t;li.append(b,s);el('days').append(li)}el('gNote').textContent=groups[i][2];if(!reduced.matches){const q=el('days');q.classList.remove('table-in');void q.offsetWidth;q.classList.add('table-in')}}
groups.forEach((g,i)=>{const b=document.createElement('button');b.type='button';b.textContent=g[0].split(':')[0];b.onclick=()=>showGroup(i);el('tabs').append(b)});showGroup(0);
for(let y=2019;y>=2009;y--)el('year').add(new Option(String(y),String(y)));el('year').add(new Option('2008 и раньше','2008'));el('year').value='2017';
function pick(){const y=Number(el('year').value);chosen=y>=2015?0:y>=2011?1:y>=2009?2:3;el('pick').textContent=groups[chosen][0]+(y===2015?'. Возможна и средняя группа, решит тренер.':y===2011?'. Возможна и старшая группа, решит тренер.':y===2008?'. С опытом фехтования возможна старшая.':'.')}
el('year').onchange=pick;pick();el('toSchedule').onclick=()=>{showGroup(chosen);animateScroll(Math.max(0,window.scrollY+el('timetable').getBoundingClientRect().top-document.querySelector('.mast').offsetHeight-5));el('tabs').children[chosen].focus({preventScroll:true})};
const plans=[[4,5000],[8,7000],[12,9000]];for(const [n,c] of plans){const a=document.createElement('article');a.className='plan'+(n===8?' pop':'');a.innerHTML='<p class="label">'+(n===8?'Популярный выбор':'Абонемент')+'</p><h3>'+n+(n===4?' тренировки':' тренировок')+' в месяц</h3><p class="amount">'+money(c)+'</p><p class="unit">'+money(c/n)+' за тренировку</p><button class="btn '+(n===8?'red':'dark')+'" type="button" data-open data-plan="'+n+'">Записаться</button>';el('plans').append(a)}
function calc(){const v=Number(el('visits').value),[n,c]=plans.find(p=>p[0]>=v),single=v*1500;el('vOut').textContent=v;el('calc').textContent=single<c?'Взрослому выгоднее разовые занятия: '+money(single)+'.':'Абонемент на '+n+': '+money(c)+'. Разовые занятия для взрослого: '+money(single)+'.'+(single>c?' Экономия: '+money(single-c)+'.':'')}
el('visits').oninput=calc;calc();
const modal=el('modal'),viewer=el('viewer');document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{selectedPlan=b.dataset.plan||null;el('fGroup').selectedIndex=b.hasAttribute('data-group')?group+1:0;el('priceChoice').textContent=selectedPlan?'Выбран абонемент: '+selectedPlan+' занятий в месяц.':'';el('done').textContent='';modal.showModal()});
el('close').onclick=()=>modal.close();el('viewerClose').onclick=()=>viewer.close();
function phoneValid(){const s=el('fPhone').value;el('fPhone').setCustomValidity(!s||(/^[\d\s+()\-]+$/.test(s)&&s.replace(/\D/g,'').length>=10&&s.replace(/\D/g,'').length<=15)?'':'Введите от 10 до 15 цифр номера телефона.')}
el('fPhone').oninput=phoneValid;
function draftMail(f){let body='Имя: '+f.get('n')+'\nТелефон: '+f.get('p')+'\nВозраст ученика: '+f.get('a')+'\nГруппа: '+f.get('g');if(selectedPlan)body+='\nАбонемент: '+selectedPlan+' занятий в месяц';return 'mailto:fk.ataka@mosfencing.ru?subject='+encodeURIComponent('Запись на тренировку')+'&body='+encodeURIComponent(body)}
el('form').onsubmit=e=>{e.preventDefault();phoneValid();if(!e.target.reportValidity())return;el('done').textContent='Отправьте письмо в почтовой программе. Если она не открылась, позвоните: +7 (925) 502-66-67.';location.href=draftMail(new FormData(e.target))};
for(const b of document.querySelectorAll('.zoom'))b.onclick=()=>{const image=b.querySelector('img');el('big').src=image.currentSrc||image.src;el('big').alt=image.alt;el('caption').textContent=b.closest('figure').querySelector('figcaption').innerText;viewer.showModal()};
for(const d of [modal,viewer])d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()});
function menuOn(v){el('nav').classList.toggle('open',v);el('menu').setAttribute('aria-expanded',String(v));el('menu').setAttribute('aria-label',v?'Закрыть меню':'Открыть меню')}
el('menu').onclick=()=>menuOn(!el('nav').classList.contains('open'));el('nav').onclick=()=>menuOn(false);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&el('nav').classList.contains('open')){menuOn(false);el('menu').focus()}});matchMedia('(min-width:881px)').addEventListener('change',()=>menuOn(false));
if('IntersectionObserver' in window){
const anim=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');anim.unobserve(x.target)}}),{threshold:.035});if(!reduced.matches)document.querySelectorAll('.enter').forEach(x=>{x.classList.add('will-enter');anim.observe(x)});
const targets=[...document.querySelectorAll('#nav a')];const sectionIO=new IntersectionObserver(es=>{for(const x of es)if(x.isIntersecting){targets.forEach(a=>{if(a.hash==='#'+x.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}},{rootMargin:'-10% 0px -63% 0px',threshold:0});for(const a of targets){const t=document.querySelector(a.hash);if(t)sectionIO.observe(t)}
}
const steps=document.querySelector('.steps'),items=[...steps.children];let activeStep=-1;function trace(){if(reduced.matches)return;const box=steps.getBoundingClientRect();const value=Math.max(0,Math.min(1,(innerHeight*.62-box.top)/box.height));steps.style.setProperty('--trace',value.toFixed(3));const n=value<=0||value>=1?-1:Math.min(items.length-1,Math.floor(value*items.length));if(n!==activeStep){items.forEach((v,i)=>v.classList.toggle('current',i===n));activeStep=n}}let raf=0;const progress=document.querySelector('.progress');function sync(){if(raf)return;raf=requestAnimationFrame(()=>{const h=document.documentElement.scrollHeight-innerHeight;progress.style.transform='scaleX('+Math.min(1,Math.max(0,h?scrollY/h:0))+')';trace();if(!reduced.matches&&innerWidth>680){document.querySelectorAll('.feature figure,.gallery .zoom').forEach(n=>{const r=n.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0){const t=Math.max(-7,Math.min(7,(innerHeight*.5-r.top-r.height*.5)/innerHeight*14));n.style.setProperty('--photo-shift',t.toFixed(2)+'px')}})}raf=0})}addEventListener('scroll',sync,{passive:true});addEventListener('resize',sync);sync();


let navFrame=0,navSerial=0;
function stopNavigation(){navSerial++;cancelAnimationFrame(navFrame);if(window.clubNavMoving){window.clubNavMoving=false;dispatchEvent(new Event('club-nav-end'))}}
function animateScroll(y){
 stopNavigation();
 const initial=window.scrollY,diff=y-initial,serial=navSerial;
 if(reduced.matches||Math.abs(diff)<8){window.scrollTo({top:y,behavior:'instant'});return}
 // Time-based, interruptible smooth scroll. Temporarily avoid expensive 3D draws while
 // jumping across the pinned hero; plain manual scrolling always scrubs the real clip.
 window.clubNavMoving=true;
 const start=performance.now(),duration=Math.max(480,Math.min(890,450+Math.abs(diff)*.085));
 const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
 function step(now){if(serial!==navSerial)return;const u=Math.max(0,Math.min(1,(now-start)/duration));window.scrollTo({top:initial+diff*ease(u),behavior:'instant'});if(u<1)navFrame=requestAnimationFrame(step);else{window.clubNavMoving=false;dispatchEvent(new Event('club-nav-end'))}}
 navFrame=requestAnimationFrame(step);
}
for(const event of ['wheel','touchstart'])addEventListener(event,stopNavigation,{passive:true});
document.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))stopNavigation()});
for(const a of document.querySelectorAll('a[href^="#"]'))a.addEventListener('click',e=>{
 const id=a.getAttribute('href').slice(1),target=document.getElementById(id);if(!target)return;e.preventDefault();menuOn(false);
 const y=id==='top'?0:Math.max(0,window.scrollY+target.getBoundingClientRect().top-document.querySelector('.mast').offsetHeight-5);
 animateScroll(y);try{history.replaceState(null,'','#'+id)}catch(_){}
});
