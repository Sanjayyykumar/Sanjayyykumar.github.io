/* Tiny screen router. Each <section class="screen" data-s="name"> is one screen; #name in the address opens it. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const rupee=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const ICON={home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',cal:'M4 6h16v14H4zM4 11h16M8 3v5M16 3v5',pin:'M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',user:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7',bars:'M5 20V11M12 20V4M19 20v-6',list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',plus:'M12 5v14M5 12h14',bolt:'M13 3L5 14h6l-1 7 8-11h-6z',people:'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-4 3-6 6-6s6 2 6 6M16 11a3 3 0 0 0 0-6M17 14c3 0 4 3 4 6',back:'M15 5l-7 7 7 7'};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const app=$('.app'),hooks={};const hist=[];
const App={on(n,f){hooks[n]=f},go(n){if(location.hash.slice(1)==n)show();else location.hash=n},back(){hist.pop();const p=hist.pop()||START;location.hash=p},toast(m){t.textContent=m;t.classList.add('on');clearTimeout(App.t);App.t=setTimeout(()=>t.classList.remove('on'),2300)}};
const screens=$$('.screen'),START=screens[0].dataset.s;
const t=Object.assign(document.createElement('div'),{className:'toast'});t.setAttribute('role','status');app.append(t);
app.insertAdjacentHTML('afterbegin','<div class="sb" aria-hidden="true"><span>9:41</span><svg viewBox="0 0 26 13"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="currentColor"/><rect x="2.500" y="2.500" width="15" height="8" rx="1.500" fill="currentColor"/><path d="M24 4.500v4" stroke="currentColor" stroke-width="2"/></svg></div>');
$$('.tabs button').forEach(b=>{b.innerHTML=ic(b.dataset.i)+b.textContent;b.onclick=()=>App.go(b.dataset.go)});
$('.map').innerHTML=screens.map(s=>`<a href="#${s.dataset.s}">${s.dataset.t}</a>`).join('');
function show(){const n=screens.some(s=>s.dataset.s==location.hash.slice(1))?location.hash.slice(1):START;if(hist.at(-1)!=n)hist.push(n);
  hooks[n]?.();screens.forEach(s=>{const on=s.dataset.s==n;s.classList.toggle('on',on);s.inert=!on;if(on){s.scrollTop=0;app.classList.toggle('notab',s.classList.contains('bare'));app.style.setProperty('--sb',s.dataset.sb||'inherit')}});
  $$('.tabs button').forEach(b=>b.dataset.go==n?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));$$('.map a').forEach(a=>a.hash=='#'+n?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))}
addEventListener('hashchange',show);document.addEventListener('click',e=>{const g=e.target.closest('[data-go]:not(.tabs *)');if(g)App.go(g.dataset.go);if(e.target.closest('[data-back]'))App.back()});
const backBtn='<button class="backb" data-back aria-label="Back">'+ic('back')+'</button>';$$('[data-backbtn]').forEach(x=>x.outerHTML=backBtn);
addEventListener('DOMContentLoaded',show);
