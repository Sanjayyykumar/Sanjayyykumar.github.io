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
/* The counter runs itself until someone takes over: sell, print a slip, restock. */
const app=$('.app'),total=$('#tot');roll(total,420);
if(!calm){const hand=make('div','hand','<svg viewBox="0 0 24 24"><path d="M4 2l15 9-6.500 1.600L9.800 19z" fill="#fff" stroke="#0b0f0d" stroke-width="1.800" stroke-linejoin="round"/></svg>');app.append(hand);
const box=e=>{const a=app.getBoundingClientRect(),r=e.getBoundingClientRect();return[r.left-a.left+r.width/2,r.top-a.top+r.height/2]};
rows.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!b.dataset.s&&!b.dataset.a)return;const row=b.closest('.row'),n=$('em',row);n.style.animation='none';n.offsetWidth;n.style.animation='tick .3s';
 if(b.dataset.s){const[x,y]=box(b),[tx,ty]=box(total),k=make('span','slip','+'+rupee(I[b.dataset.s].p));app.append(k);k.animate([{left:x+'px',top:y+'px',scale:.5,opacity:0},{left:x+(tx-x)*.3+'px',top:Math.min(y,ty)-34+'px',scale:1.1,opacity:1,offset:.4},{left:tx+'px',top:ty+'px',scale:.6,opacity:.2}],{duration:720,easing:'cubic-bezier(.4,0,.3,1)'}).onfinish=()=>k.remove()}});
let mine=false,n=0,last=-9;app.addEventListener('pointerdown',e=>{if(e.isTrusted){mine=true;hand.classList.remove('on')}},true);app.addEventListener('focusin',()=>mine=true);
const PLAN=['s3','s0','s2','a3','s1','s4','s0','s4','s2','a4','s1','a1','s3','a0'];
loop(app,t=>{if(mine||t-last<1.5)return;last=t;const p=PLAN[n++%PLAN.length],b=$(`[data-${p[0]}="${p[1]}"]`,rows);if(b.disabled)return;const[x,y]=box(b);hand.classList.add('on');hand.style.left=x+'px';hand.style.top=y+'px';setTimeout(()=>{if(mine)return;hand.classList.add('press');b.click();setTimeout(()=>hand.classList.remove('press'),160)},620)})}
$$('.does .fig').forEach((f,i)=>{f.classList.add('f'+i);seen(f,()=>f.classList.add('go'),.5)});
if(!calm){const c=$('.f0 text');c.textContent='+0';seen($('.f0'),()=>{const t0=performance.now()+500;const f=t=>{const p=soft((t-t0)/1500);c.textContent='+'+Math.round(24*p);if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)},.5)}
})();
