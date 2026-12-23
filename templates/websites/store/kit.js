/* Shared behaviour: menu, dialogs, forms, toast. No libraries. */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const rupee=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const toastEl=Object.assign(document.createElement('div'),{className:'toast'});toastEl.setAttribute('role','status');document.body.append(toastEl);
let toastT;const toast=m=>{toastEl.textContent=m;toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),2600)};
/* menu */
const burger=$('.burger'),links=$('.links');
if(burger){const set=o=>{links.classList.toggle('open',o);burger.setAttribute('aria-expanded',o)};
  burger.addEventListener('click',()=>set(!links.classList.contains('open')));links.addEventListener('click',e=>e.target.closest('a')&&set(false))}
/* dialogs: data-open="id", data-close */
document.addEventListener('click',e=>{const o=e.target.closest('[data-open]');if(o)document.getElementById(o.dataset.open).showModal();if(e.target.closest('[data-close]'))e.target.closest('dialog').close()});
if(!('closedBy' in HTMLDialogElement.prototype))$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}));
/* forms: error text appears only after someone has used the field; screen readers hear it too */
let nErr=0;$$('form[data-done]').forEach(f=>{
  $$('[required]',f).forEach(i=>{const p=Object.assign(document.createElement('span'),{className:'err',id:'err'+ ++nErr,textContent:'Error: '+(i.dataset.msg||'please fill this in.')});i.parentElement.append(p);i.setAttribute('aria-invalid','false');
    const sync=()=>{const bad=i.matches(':user-invalid');i.setAttribute('aria-invalid',bad);bad?i.setAttribute('aria-describedby',p.id):i.removeAttribute('aria-describedby')};
    for(const ev of['blur','input','change','invalid'])i.addEventListener(ev,()=>setTimeout(sync))});
  /* Replace this handler with a fetch() to your own backend. */
  f.addEventListener('submit',e=>{e.preventDefault();toast(f.dataset.done);f.reset();$$('[aria-invalid]',f).forEach(i=>i.setAttribute('aria-invalid','false'))})});
/* radio-like button groups: <div data-pick> with buttons */
const pick=(box,fn)=>box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;$$('button',box).forEach(x=>x.setAttribute('aria-pressed',x===b));fn(b)});
