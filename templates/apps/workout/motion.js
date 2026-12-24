/* Motion layer. Everything here is decoration: delete motion.js and motion.css and the page still works.
   People who ask their device for less motion get the still version. */
(()=>{
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const root=document.documentElement;if(!calm)root.classList.add('mo');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,soft=(t,a=0,b=1)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)},rand=(a,b)=>a+Math.random()*(b-a);
const make=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
/* run once, when it scrolls into view */
const seen=(el,fn,at=.35)=>{if(!el)return;new IntersectionObserver((x,o)=>x.forEach(i=>{if(i.isIntersecting){o.disconnect();fn(el)}}),{threshold:at}).observe(el)};
/* frame loop that sleeps while the element is off screen */
const loop=(el,fn)=>{let on=false,last=0;const step=t=>{if(!on||!el.isConnected){on=false;return}const dt=Math.min(.05,(t-last)/1000||0);last=t;fn(t/1000,dt);requestAnimationFrame(step)};
  new IntersectionObserver(([i])=>{const v=i.isIntersecting;if(v&&!on){on=true;last=performance.now();requestAnimationFrame(step)}else if(!v)on=false}).observe(el)};
/* canvas that fills its parent and stays sharp */
const sheet=(parent,cls)=>{const c=make('canvas',cls);c.setAttribute('aria-hidden','true');parent.append(c);const x=c.getContext('2d'),s={c,x,w:0,h:0};
  const fit=()=>{const d=Math.min(2,devicePixelRatio||1);s.w=c.clientWidth;s.h=c.clientHeight;c.width=s.w*d;c.height=s.h*d;x.setTransform(d,0,0,d,0,0);s.fit?.()};new ResizeObserver(fit).observe(c);return s};
/* where a point of the picture lands on screen, with object-fit: cover */
const pin=(img,u,v)=>{const W=img.clientWidth,H=img.clientHeight,k=Math.max(W/img.naturalWidth,H/img.naturalHeight),[a,b]=getComputedStyle(img).objectPosition.split(' ').map(n=>parseFloat(n)/100);return[(W-img.naturalWidth*k)*a+img.naturalWidth*k*u,(H-img.naturalHeight*k)*b+img.naturalHeight*k*v,k]};
/* numbers roll to their new value whenever the page changes them */
const roll=(el,ms=500)=>{if(!el||calm)return;let was=null,raf;const read=s=>+s.replace(/[^\d.-]/g,'');const o=new MutationObserver(run);const watch=()=>o.observe(el,{childList:true,characterData:true,subtree:true});
  function run(){const text=el.textContent,to=read(text);if(was===null||to===was||isNaN(to)){was=to;return}const from=was,t0=performance.now(),pre=text.match(/^[^\d-]*/)[0],post=text.match(/[^\d]*$/)[0],dec=/\.\d/.test(text)?1:0;was=to;cancelAnimationFrame(raf);
    const f=t=>{const p=soft((t-t0)/ms);o.disconnect();el.textContent=p<1?pre+(+mix(from,to,p).toFixed(dec)).toLocaleString('en-IN')+post:text;watch();o.takeRecords();if(p<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
  was=read(el.textContent);watch()};
const steam=(host,img,spots,col='255,255,255')=>{if(calm)return;const s=sheet(host,'steam'),P=[];let due=0;loop(host,(t,dt)=>{if(!img.naturalWidth)return;due+=dt*spots.length*3.4;while(due>1){due--;const[u,v,z=1]=spots[Math.random()*spots.length|0],[x,y,k]=pin(img,u,v),q=img.naturalWidth*k/900;P.push({x:x+rand(-26,26)*q*z,y,a:0,l:rand(2.6,4.2),q:q*z,s:rand(0,6)})}
  s.x.clearRect(0,0,s.w,s.h);for(let i=P.length;i--;){const p=P[i];p.a+=dt;const f=p.a/p.l;if(f>1){P.splice(i,1);continue}const x=p.x+Math.sin(p.a*1.5+p.s)*14*p.q*(1+f),y=p.y-p.a*46*p.q,r=(16+f*52)*p.q,g=s.x.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${.36*Math.min(1,p.a*2)*(1-f)})`);g.addColorStop(1,`rgba(${col},0)`);s.x.fillStyle=g;s.x.beginPath();s.x.arc(x,y,r,0,7);s.x.fill()}})};
/* A real bar: plates slide on as the weight changes, and the bar goes up when a set is logged. */
const PL=[[20,'#2456d6',46],[15,'#ffc21f',41],[10,'#1f9d55',35],[5,'#f3f4ee',26],[2.5,'#ff4b2b',20],[1.25,'#b9bdc7',15]];
const S=360,bar=make('div','rack',`<svg viewBox="0 0 ${S} 112" aria-hidden="true"><ellipse class="flo" cx="180" cy="105" rx="150" ry="5" fill="#000" opacity=".45"/><g class="lift"><path class="rod" d="M14 54Q180 54 346 54" stroke="#c9ced6" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M128 54h104" stroke="#8b919c" stroke-width="7" stroke-dasharray="2 3"/><g class="pl"></g><g fill="#e4e7ec"><rect x="108" y="46" width="7" height="16" rx="2"/><rect x="245" y="46" width="7" height="16" rx="2"/></g></g></svg>`);
const g=$('.pl',bar);let on=[],lifting=false;const free=()=>/dumbbell|fly/i.test(L[k].n);
const need=w=>{let s=free()||w<20?w/2:(w-20)/2;const o=[];for(const[p]of PL)while(s>=p-.01&&o.length<7){o.push(p);s-=p}return o};
function plates(){const o=need(w);let x=0;const old=on.slice();on=o;let same=0;while(same<old.length&&old[same]==o[same])same++;g.innerHTML=o.map((p,i)=>{const[,c,h]=PL.find(q=>q[0]==p),t=p>=10?11:8;const a=x;x+=t+1.5;return[-1,1].map(d=>`<rect class="${i>=same?'new':''}" style="--d:${d};--n:${i-same}" x="${d<0?106-a-t:254+a}" y="${54-h}" width="${t}" height="${h*2}" rx="3.500" fill="${c}"/>`).join('')}).join('')}
const setS=$('#set');function put(){const h=$('h2',setS);if(!h||bar.parentNode&&bar.previousElementSibling==$('.pips',setS))return;$('.pips',setS).after(bar);bar.classList.toggle('rest0',!!rest);plates()}
let wLast;new MutationObserver(()=>{put();if(wLast!==w){wLast=w;plates()}}).observe(setS,{childList:true});
setS.addEventListener('click',e=>{if(calm||e.target.closest('#log')==null)return;bar.classList.remove('up');bar.offsetWidth;bar.classList.add('up');dust();setTimeout(()=>bar.classList.remove('up'),1150)},true);
function dust(){setTimeout(()=>{if(!bar.isConnected)return;for(let i=0;i<16;i++){const p=make('i','dust');bar.append(p);const a=rand(-1,1);p.animate([{left:50+a*32+'%',top:'92%',opacity:.8,scale:1},{left:50+a*52+'%',top:rand(55,85)+'%',opacity:0,scale:rand(2,4)}],{duration:rand(400,800),easing:'ease-out'}).onfinish=()=>p.remove()}setS.animate([{translate:'0 0'},{translate:'0 5px'},{translate:'0 -3px'},{translate:'0 0'}],{duration:200})},820)}
/* totals count up at the end; the graph climbs */
const count=(e,ms=1100)=>{const n=+e.textContent.replace(/\D/g,''),t0=performance.now();const f=t=>{const p=soft((t-t0)/ms);e.textContent=Math.round(n*p).toLocaleString('en-IN');if(p<1&&e.isConnected)requestAnimationFrame(f)};f(t0)};
if(!calm){new MutationObserver(()=>$$('#done .st .num').forEach(e=>count(e))).observe($('#done'),{childList:true});
const pr=$('#prog'),climb=()=>pr.classList.remove('climb')||pr.offsetWidth&&pr.classList.add('climb');new MutationObserver(climb).observe(pr,{childList:true});addEventListener('hashchange',()=>location.hash=='#progress'&&climb())}
})();
