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
/* Brush the tooth: it foams, then it shines. */
const img=$('.pic'),box=make('div','brush');img.replaceWith(box);box.append(img);
if(!calm){const s=sheet(box,'foam'),B=[],tip=make('p','tip','Brush the tooth');box.append(tip);let clean=0,shine=0,due=0,lx=0,ly=0;
const add=(x,y,r,l,up)=>B.push({x,y,r,l,a:0,up,p:rand(0,6)});
box.addEventListener('pointermove',e=>{const b=box.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,d=Math.hypot(x-lx,y-ly);lx=x;ly=y;const[tx,ty,k]=pin(img,.5,.48),R=img.naturalWidth*k*.16;if(Math.hypot(x-tx,(y-ty)*.8)<R&&shine<=0){for(let i=0;i<Math.min(5,d/5);i++)add(x+rand(-20,20),y+rand(-16,16),rand(4,15),rand(1.6,3.4),6);clean+=d;if(clean>1500){clean=0;shine=1.6;B.forEach(q=>q.a=Math.max(q.a,q.l-rand(.1,.7)));tip.textContent='That is a clean tooth';setTimeout(()=>tip.textContent='Brush the tooth',3200)}}});
loop(box,(t,dt)=>{const{x,w,h}=s;x.clearRect(0,0,w,h);if(!img.naturalWidth)return;due+=dt*1.5;if(due>1){due=0;const[a,b,k]=pin(img,rand(.22,.8),.8);add(a,b,rand(5,17)*k*1.4,rand(5,8),rand(28,52))}
 for(let i=B.length;i--;){const p=B[i];p.a+=dt;p.y-=p.up*dt;const f=p.a/p.l;if(f>1){B.splice(i,1);continue}const r=p.r*Math.min(1,p.a*6)*(f>.94?1+(f-.94)*6:1),al=f>.94?(1-f)/.06:1,q=p.x+Math.sin(t*1.3+p.p)*5;x.globalAlpha=al;x.fillStyle=p.up<10?'rgba(255,255,255,.72)':'rgba(255,255,255,.16)';x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=1.4;x.beginPath();x.arc(q,p.y,r,0,7);x.fill();x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(q-r*.35,p.y-r*.35,r*.18,0,7);x.fill()}
 x.globalAlpha=1;if(shine>0){shine-=dt;const f=1-shine/1.6;[[.44,.4,1],[.57,.36,.7],[.53,.57,.55]].forEach(([u,v,z],i)=>{const a=Math.sin(clamp(f*1.4-i*.18)*Math.PI),[cx,cy,k]=pin(img,u,v),r=120*k*z*a;x.fillStyle='#fff';x.beginPath();for(let j=0;j<8;j++){const g=j*Math.PI/4+f,m=j%2?r*.16:r;x.lineTo(cx+Math.cos(g)*m,cy+Math.sin(g)*m)}x.fill()})}})}
/* a dial fills through the 40 minute visit */
const two=$('.visit .two'),col=make('div','vcol');two.prepend(col);col.append($('h2',two));const C=2*Math.PI*88,parts=[5,15,10,10];let off=0;
col.append(make('div','dialv',`<svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="88" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="20"/>${parts.map((m,i)=>{const a=off/40*C,l=m/40*C-5;off+=m;return`<circle data-a="${i}" cx="110" cy="110" r="88" fill="none" stroke="${['#0f2470','#1f4fd8','#0f2470','#1f4fd8'][i]}" stroke-width="20" stroke-dasharray="${l} ${C}" stroke-dashoffset="${-a}" transform="rotate(-90 110 110)"/>`}).join('')}<text x="110" y="122" text-anchor="middle" font-size="58" font-weight="700" font-family="Gabarito" fill="#0f1b3d">40</text><text x="110" y="146" text-anchor="middle" font-size="16" font-weight="600" fill="#0f1b3d">minutes</text></svg>`));
if(!calm){const arcs=$$('[data-a]',col),num=$('text',col),li=$$('#steps li');let m=0;loop(two,(t,dt)=>{const y=innerHeight*.62;let g=0;li.forEach((l,i)=>{const r=l.getBoundingClientRect();g+=parts[i]*clamp((y-r.top)/r.height)});m+=(g-m)*Math.min(1,dt*6);let o=0;arcs.forEach((a,i)=>{const f=clamp((m-o)/parts[i]);a.style.strokeDasharray=`${f*(parts[i]/40*C-5)} ${C}`;a.style.opacity=f?1:0;li[i].classList.toggle('now',m>o&&m<=o+parts[i]+.01&&f<1||i==3&&m>39.5);o+=parts[i]});num.textContent=Math.round(m)})}
/* the chair is held: a ticket drops onto the form */
$('#book').addEventListener('submit',()=>{const f=$('#book');$('.held',f)?.remove();const k=make('div','held',`<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="27"/><path d="M17 31l9 9 18-20"/></svg><b>Your chair is held</b><span>${$('#sum').textContent}</span>`);k.setAttribute('aria-hidden','true');f.append(k);setTimeout(()=>k.classList.add('bye'),3600);setTimeout(()=>k.remove(),4100)});
})();
