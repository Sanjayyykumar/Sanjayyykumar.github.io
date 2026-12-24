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
/* Steam off the plate, the sea on the sand, and fish that leap into today's catch. */
const hero=$('.hero'),img=$('img',hero),wrap=make('div','plate');hero.prepend(wrap);wrap.append(img);steam(wrap,img,[[.46,.6,1.5],[.7,.52],[.62,.74],[.5,.27,1.3]]);
const menu=$('.menu'),s=sheet(menu,'tide');menu.prepend(s.c);let push=0,px=.5;
$('.catch').addEventListener('pointermove',e=>{px=e.clientX/innerWidth;push=Math.min(1,push+.05)});
const crest=(t,i,x,w)=>Math.sin(x/w*7+t*.7+i*1.7)*9+Math.sin(x/w*15-t*1.05+i)*5+Math.sin(x/w*29+t*1.6+i*3)*2;
function sea(t,dt){const{x,w,h}=s;if(!w)return;push*=1-dt*.8;x.clearRect(0,0,w,h);const wash=calm?.6:.5+.5*Math.sin(t*.55),lift=y=>h-28-y;
  const edge=(i,hgt)=>{x.beginPath();x.moveTo(0,h+2);for(let q=0;q<=w+8;q+=8){const d=(q/w-px)*5;x.lineTo(q,lift(hgt+crest(t,i,q,w)+push*26*Math.exp(-d*d)))}x.lineTo(w+9,h+2);x.closePath()};
  x.fillStyle='#e0a017';edge(3,58);x.fill();x.fillStyle='#d9f0ea';edge(0,22+wash*36);x.fill();x.fillStyle='#2f8f8c';edge(0,16+wash*34);x.fill();x.fillStyle='#d9f0ea';edge(1,2+wash*22);x.fill();x.fillStyle='#0f6066';edge(1,-3+wash*21);x.fill();x.fillStyle='#07474d';edge(2,-16+wash*9);x.fill()}
calm?s.fit=()=>sea(1,0):loop(s.c,sea);
$$('#fish li').forEach((l,i)=>l.style.setProperty('--n',i));seen($('#fish'),e=>e.classList.add('leap'),.3);
$('#fish').addEventListener('click',e=>{const g=e.target.closest('li:not(.out) svg');if(g&&!calm){g.style.animation='none';g.getBoundingClientRect();g.style.animation='leap .9s cubic-bezier(.3,.7,.3,1)';g.addEventListener('animationend',()=>g.style.animation='',{once:true})}});
})();
