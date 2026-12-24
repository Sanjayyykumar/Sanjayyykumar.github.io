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
/* Steam on the lunch, a smooth rider, and a steel tiffin that packs itself when you add a dish. */
const hb=$('.hero'),img=$('img',hb),box=make('div','lunch');hb.prepend(box);box.append(img);steam(box,img,[[.39,.62,.9],[.61,.42,.8],[.86,.5,.7]]);
$('#dish').addEventListener('click',e=>{if(!e.target.closest('#add')||calm)return;const d=D[cur],old=$('.pack');old?.remove();
 const tier=(y,c,cls)=>`<g class="${cls}"><path d="M40 ${y}h180v40a16 16 0 0 1-16 16H56a16 16 0 0 1-16-16z" fill="url(#st)"/><ellipse cx="130" cy="${y}" rx="90" ry="17" fill="#c9ced4"/><ellipse cx="130" cy="${y}" rx="82" ry="13.500" fill="${c}"/><path d="M34 ${y+10}h192v8H34z" fill="#fff" opacity=".55"/></g>`;
 const p=make('div','pack',`<svg viewBox="0 0 260 330"><defs><linearGradient id="st"><stop offset="0" stop-color="#8b929b"/><stop offset=".22" stop-color="#fff"/><stop offset=".5" stop-color="#b9c0c8"/><stop offset=".78" stop-color="#f4f6f8"/><stop offset="1" stop-color="#7d848d"/></linearGradient></defs>${tier(236,'#f3efe2','t1')}${tier(184,'#8fcf6b','t2')}${tier(132,d.c,'t3')}<g class="lid"><path d="M36 132q0-34 94-34t94 34z" fill="url(#st)"/><rect x="36" y="128" width="188" height="13" rx="5" fill="url(#st)"/><circle cx="130" cy="96" r="9" fill="#d2331a"/></g><g class="grip" fill="none" stroke="#8b929b" stroke-width="10" stroke-linecap="round"><path d="M30 262V112Q30 34 130 34T230 112V262"/></g><g class="clasp" fill="#d2331a"><rect x="21" y="196" width="18" height="34" rx="6"/><rect x="221" y="196" width="18" height="34" rx="6"/></g></svg><b>Packed for tomorrow</b>`);
 p.setAttribute('aria-hidden','true');app.append(p);setTimeout(()=>p.classList.add('bye'),1950);setTimeout(()=>p.remove(),2350)});
/* a skipped day pays you back */
$('#wk').addEventListener('click',e=>{if(calm||!e.target.dataset?.w)return;const i=+e.target.dataset.w;const li=$$('#wk>div')[i];if(li&&!WEEK[i].on)li.append(make('span','back','+₹140'))});
new MutationObserver(()=>{const c=$('.sumc .t');if(c&&!calm){c.style.animation='none';c.offsetWidth;c.style.animation='bump .3s'}}).observe($('#planb'),{childList:true});
})();
