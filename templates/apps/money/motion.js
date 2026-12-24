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
/* A coin falls into the right category, the tile takes it, and the balance rolls down. */
roll($('#left'),750);let coin=null;
$('#add').addEventListener('click',e=>{if(e.target.id=='save')coin=kind;else if(e.target.dataset.n&&!calm){const a=$('#add .amt');a.classList.add('hit')}},true);
$('#add').addEventListener('click',e=>{if(calm)return;const n=e.target.dataset?.n;if(n!==undefined){const a=$('#add .amt'),k=$(`#add [data-n="${n}"]`);if(a){a.style.animation='type .16s ease-out'}if(k)k.style.animation='key .28s ease-out'}});
if(!calm){const home=$('[data-s=home]');new MutationObserver(()=>{if(coin===null||!home.classList.contains('on'))return;const tile=$(`#tree [data-k="${coin}"]`);coin=null;if(!tile)return;const a=app.getBoundingClientRect(),r=tile.getBoundingClientRect(),x=r.left-a.left+r.width/2,y=r.top-a.top+r.height/2;const c=make('div','coin','<i>₹</i>');app.append(c);
  c.animate([{left:x+'px',top:'-40px',transform:'rotateY(0)'},{left:x+'px',top:y+'px',transform:'rotateY(900deg)'}],{duration:720,easing:'cubic-bezier(.5,0,.9,.6)'}).onfinish=()=>{c.remove();tile.animate([{scale:1},{scale:1.07},{scale:.98},{scale:1}],{duration:420,easing:'ease-out'});const w=make('span','drop');tile.append(w);setTimeout(()=>w.remove(),700)}}).observe(home,{attributes:true,attributeFilter:['class']});
 $('#split').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b&&F[b.dataset.f][2]<0){const i=+b.dataset.f;setTimeout(()=>{const li=$$('#split li')[i];li?.append(make('span','stamp','Settled'));setTimeout(()=>$('.stamp',li)?.remove(),1700)})}},true);
 let first=true;new MutationObserver(()=>{const s=$('[data-s=budget]');if(first&&s){first=false;$('#bud').classList.add('pour');setTimeout(()=>$('#bud').classList.remove('pour'),1300)}}).observe($('#bud'),{childList:true});addEventListener('hashchange',()=>{if(location.hash!='#budget')first=true})}
})();
