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
/* The tool you tap grows into its page, then does its job. */
const box=$('#svc');box.addEventListener('click',e=>{const b=e.target.closest('[data-sv]');if(!b||calm||!document.startViewTransition)return;e.stopImmediatePropagation();const i=$('img',b);i.style.viewTransitionName='tool';
 document.startViewTransition(async()=>{i.style.viewTransitionName='';cur=b.dataset.sv;cart={};location.hash='jobs';await new Promise(r=>addEventListener('hashchange',()=>setTimeout(r),{once:true}));const n=$('#jobs .im');n.style.viewTransitionName='tool';setTimeout(()=>n.style.viewTransitionName='',700)})},true);
if(!calm){const c=make('canvas','fx');c.setAttribute('aria-hidden','true');const x=c.getContext('2d'),W=374,H=290;let P=[],due=0,kind='',t0=0;
const put=()=>{const h=$('#jobs .im');if(h&&c.parentNode!=h){h.append(c);const d=Math.min(2,devicePixelRatio||1);c.width=W*d;c.height=H*d;x.setTransform(d,0,0,d,0,0)}if(kind!=cur){kind=cur;P=[];t0=performance.now()/1000}h?.setAttribute('data-k',cur)};
new MutationObserver(put).observe($('#jobs'),{childList:true});
const jobsS=$('[data-s=jobs]');let run=false;const go=t=>{if(!jobsS.classList.contains('on')){run=false;t0=0;kind='';return}const s=t/1000,dt=1/60;x.clearRect(0,0,W,H);due+=dt;const age=s-t0;
 if(kind=='electric'){const f=age<.35?0:age<.5?.9:age<.62?.1:age<.72?.8:age<.8?.3:1,g=x.createRadialGradient(W/2,H*.38,8,W/2,H*.38,190+Math.sin(s*2)*8);g.addColorStop(0,`rgba(255,240,170,${.95*f})`);g.addColorStop(.3,`rgba(255,215,95,${.5*f})`);g.addColorStop(1,'rgba(255,200,60,0)');x.fillStyle=g;x.fillRect(0,0,W,H)}
 const every=(n,f)=>{if(due>n){due=0;P.push(f())}};
 if(kind=='plumb'){every(.75,()=>({x:W*.71,y:H*.5,v:0,r:7}));P=P.filter(p=>p.y<H+20);for(const p of P){if(p.hit){p.hit+=dt;x.strokeStyle=`rgba(42,75,215,${1-p.hit*1.6})`;x.lineWidth=2.5;x.beginPath();x.ellipse(p.x,H-20,p.hit*60,p.hit*15,0,0,7);x.stroke();if(p.hit>.62)p.y=H+99}else{p.v+=620*dt;p.y+=p.v*dt;x.fillStyle='#2a6bea';x.beginPath();x.moveTo(p.x,p.y-p.r*2);x.quadraticCurveTo(p.x+p.r*1.5,p.y+p.r,p.x,p.y+p.r);x.quadraticCurveTo(p.x-p.r*1.5,p.y+p.r,p.x,p.y-p.r*2);x.fill();if(p.y>H-20)p.hit=.01}}}
 if(kind=='clean'){every(.16,()=>({x:rand(W*.24,W*.76),y:H*.36,v:rand(26,60),r:rand(5,16),q:rand(0,6),a:0}));P=P.filter(p=>p.a<3.4);for(const p of P){p.a+=dt;p.y-=p.v*dt;x.globalAlpha=Math.min(1,(3.4-p.a)*2);x.fillStyle='#ffffff55';x.strokeStyle='#fff';x.lineWidth=1.5;x.beginPath();x.arc(p.x+Math.sin(s*1.6+p.q)*8,p.y,p.r,0,7);x.fill();x.stroke()}x.globalAlpha=1}
 if(kind=='ac'){x.lineCap='round';for(let i=0;i<7;i++){const f=(s*.42+i*.143)%1,bx=W*(.2+.1*i);x.strokeStyle=`rgba(255,255,255,${Math.sin(f*Math.PI)*.85})`;x.lineWidth=5;x.beginPath();for(let j=0;j<=12;j++){const y=H*.56+f*96+j*4.5;x.lineTo(bx+Math.sin(j*.45+s*2+i)*7,y)}x.stroke()}}
 if(kind=='paint'){const f=soft(age,.3,1.5);x.fillStyle='#ff6a3d';x.beginPath();x.roundRect(0,H-34,W*f,20,10);x.fill();for(let i=0;i<5;i++){const u=.12+i*.19;if(f>u){const l=26*soft(age-1.5*u,.3,2);x.beginPath();x.roundRect(W*u,H-24,8,10+l*(.5+i%2*.5),4);x.fill()}}}
 if(kind=='wood'){every(.05,()=>({x:W*.5+rand(-30,30),y:H*.62,vx:rand(-90,90),v:rand(-190,-70),r:rand(2,5)}));if(age%1.6>.28)due=-.02;P=P.filter(p=>p.y<H+9);for(const p of P){p.v+=430*dt;p.x+=p.vx*dt;p.y+=p.v*dt;x.fillStyle='#b5722a';x.fillRect(p.x,p.y,p.r*2,p.r)}}
 requestAnimationFrame(go)};
App.on('jobs',(f=>()=>{f();put();if(!run){run=true;t0=performance.now()/1000;requestAnimationFrame(go)}})(jobs));
/* the ride glides instead of jumping, and a bell rings at the door */
let was=null;const v=$('#visit');new MutationObserver(()=>{const p=$('#rp'),k=$('#mk'),h=p?.ownerSVGElement;if(!p||bk.d)return;const l=p.getTotalLength(),to=1-m/18,from=was??to;was=to;const T=performance.now();const f=t=>{if(!p.isConnected)return;const q=mix(from,to,clamp((t-T)/2900)),a=p.getPointAtLength(l*q);p.style.strokeDashoffset=l*(1-q);k.setAttribute('transform',`translate(${a.x} ${a.y})`);if(t-T<2900)requestAnimationFrame(f)};f(T);h.classList.toggle('there',m<=0);if(!$('.ring',h))p.insertAdjacentHTML('beforebegin','<circle class="ring" r="22" fill="none" stroke="#ffd23f" stroke-width="4"/>');const E=p.getPointAtLength(l);$('.ring',h).setAttribute('cx',E.x);$('.ring',h).setAttribute('cy',E.y)}).observe(v,{childList:true})}
})();
