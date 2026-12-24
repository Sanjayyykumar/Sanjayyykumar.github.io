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
/* Drag the evening: the sun goes down, the sky darkens and homes light up floor by floor. */
const fit=$('.fit'),img=$('img',fit),svg=$('#map');const day=make('div','day'),sun=make('div','sun'),night=make('div','night');[day,sun,night].forEach(e=>fit.insertBefore(e,svg));
const s=sheet(fit,'homes');fit.insertBefore(s.c,svg);
const order=FLOORS.map((_,i)=>[i,(i*7+3)%16/16]);
const bar=make('div','eve','<label for="eve">Drag the evening <output></output></label><input id="eve" type="range" min="0" max="100" value="58">');$('.tower').append(bar);const inp=$('input',bar),out=$('output',bar);
let shown=-1;
function paint(t){const m=Math.round(t*36)*5;out.textContent=`${5+(m/60|0)}.${String(m%60).padStart(2,0)} pm`;
  day.style.opacity=(1-soft(t,0,.55))*.85;night.style.opacity=soft(t,.5,1)*.8;const y=soft(t,-.1,.62);sun.style.top=mix(8,63,y)+'%';sun.style.opacity=1-soft(t,.5,.64);sun.style.setProperty('--h',mix(48,14,y));
  const key=t*400|0;if(key==shown||!s.w||!img.naturalWidth)return;shown=key;const{x,w,h}=s;x.clearRect(0,0,w,h);
  order.forEach(([i,o])=>{const a=soft(t,.5+o*.36,.55+o*.36);if(a<.01)return;const q=FLOORS[i];x.save();x.beginPath();q.forEach(p=>x.lineTo(p[0]/100*w,p[1]/100*h));x.closePath();x.clip();x.globalAlpha=a;x.filter='brightness(1.18) saturate(1.2)';x.drawImage(img,0,0,w,h);x.restore()});}
s.fit=()=>{shown=-1;paint(inp.value/100)};img.complete||img.addEventListener('load',s.fit);
let mine=calm;inp.addEventListener('input',()=>{mine=true;paint(inp.value/100)});paint(.58);
if(!calm)seen($('.tower'),()=>{const t0=performance.now();const f=t=>{if(mine)return;const p=(t-t0)/5200;inp.value=100*soft(p)*.86;paint(inp.value/100);if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)},.3);
/* evening light crosses the living room with the scroll */
const room=$('.room'),pic=make('div','rpic');room.prepend(pic);pic.append($('img',room));const beam=make('div','beam'),dusk=make('div','dusk');pic.append(beam,dusk);
if(!calm)loop(pic,()=>{const r=pic.getBoundingClientRect(),p=clamp((innerHeight-r.top)/(innerHeight+r.height));pic.style.setProperty('--p',p.toFixed(3))});
roll($('#emi'),350);seen($('#mins'),e=>e.classList.add('go'),.25);
})();
