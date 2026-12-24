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
/* Potter's wheel: the pot grows from a lump of clay to a glazed vase as the nine days scroll past. */
const made=$('.made'),two=$('.two',made),left=make('div','wheel'),h=$('h2',made);two.prepend(left);left.append(h);
const bench=make('div','bench');left.append(bench);const s=sheet(bench,'pot'),days=$$('#days li');
const LUMP=[.02,.55,.62,.6,.52,.4,.24,.02],CYL=[.4,.42,.42,.42,.43,.44,.45,.46],VASE=[.34,.5,.62,.6,.42,.2,.17,.26];
const at=(P,u)=>{const i=clamp(u,0,.999)*7,k=i|0,f=i-k;const a=P[Math.max(0,k-1)],b=P[k],c=P[k+1],d=P[Math.min(7,k+2)];return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))};
const CLAY=[168,84,52],DRY=[206,146,112],FIRED=[214,108,62],GLAZE=[31,63,174];const rgb=(c,k=1)=>`rgb(${c.map(v=>clamp(v*k,0,255)|0).join()})`,blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const strip=(c,gloss)=>{const g=s.x.createLinearGradient(-1,0,1,0);[[0,.42],[.12,.62],[.34,1.12],[.5,1],[.78,.66],[.94,.4],[1,.5]].forEach(([o,k])=>g.addColorStop(o,rgb(c,k)));return g};
let stage=0,spin=0;
const where=()=>{const y=innerHeight*.47;let p=0;days.forEach((d,i)=>{const r=d.getBoundingClientRect();p+=clamp((y-r.top)/r.height)});return p};
function pot(t,dt){const goal=calm?6:where();stage+=(goal-stage)*(calm?1:Math.min(1,dt*5));const p=stage,{x,w,h}=s;if(!w)return;x.clearRect(0,0,w,h);
  days.forEach((d,i)=>d.classList.toggle('now',!calm&&(goal|0)==i||goal>=6&&i==5));
  const a=soft(p,.1,.7),b=soft(p,.7,1.8),dry=soft(p,2,2.9),fire=soft(p,3,3.7),dip=soft(p,4.05,4.8),last=soft(p,5,5.6);
  const heat=Math.max(Math.sin(clamp((p-3)/.95)*Math.PI),Math.sin(clamp((p-5)/.85)*Math.PI));spin+=dt*mix(9,1.1,soft(p,1.8,2.4));
  const R=Math.min(w*.36,h*.34),cx=w/2,base=h*.83,H=h*mix(.3,mix(.56,.74,b),a);
  if(heat>.02){const g=x.createRadialGradient(cx,base-H*.45,10,cx,base-H*.45,Math.min(w,h)*.5);g.addColorStop(0,`rgba(255,110,20,${.75*heat})`);g.addColorStop(1,'rgba(255,120,20,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}
  x.fillStyle='#1b1420';x.beginPath();x.ellipse(cx,base+R*.1,R*1.32,R*.34,0,0,7);x.fill();x.fillStyle='#3a2b40';x.beginPath();x.ellipse(cx,base+R*.03,R*1.32,R*.34,0,0,7);x.fill();
  x.strokeStyle='#6d5a75';x.lineWidth=2;for(let i=0;i<9;i++){const q=spin+i*.698;x.beginPath();x.moveTo(cx+Math.cos(q)*R*.95,base+R*.03+Math.sin(q)*R*.245);x.lineTo(cx+Math.cos(q)*R*1.22,base+R*.03+Math.sin(q)*R*.315);x.stroke()}
  let clay=blend(blend(CLAY,DRY,dry),FIRED,fire);clay=blend(clay,[255,150,60],heat*.5);const gl=blend(GLAZE,[255,120,60],heat*.35);const cs=strip(clay),gs=strip(gl);
  const rad=u=>R*mix(mix(at(LUMP,u),at(CYL,u),a),at(VASE,u),b)*1.45,wet=1-soft(p,1.8,2.3),tip=[.12,.1];
  const n=Math.ceil(H/2);for(let i=0;i<=n;i++){const u=i/n,y=base-u*H,r=Math.max(1,rad(u)),wob=wet*Math.sin(spin*1.3+u*5)*R*.018*(1+u)+0;const under=u<dip*.86;x.save();x.translate(cx+wob,y);x.scale(r,1);x.fillStyle=under?gs:cs;x.beginPath();x.ellipse(0,0,1,r*.24,0,0,Math.PI);x.lineTo(-1,-2.5);x.lineTo(1,-2.5);x.fill();x.restore()}
  if(wet>.02){x.strokeStyle=`rgba(90,38,20,${.35*wet})`;x.lineWidth=1.6;for(let i=1;i<11;i++){const u=((i/11+spin*.012)%1),r=rad(u);x.beginPath();x.ellipse(cx+wet*Math.sin(spin*1.3+u*5)*R*.018*(1+u),base-u*H,r,r*.24,0,.25,2.9);x.stroke()}}
  const top=rad(1),ty=base-H,open=a;if(open>.05){const cx=w/2+wet*Math.sin(spin*1.3+5)*R*.036;x.fillStyle=rgb(dip>=1?gl:clay,.95);x.beginPath();x.ellipse(cx,ty,top,top*.26,0,0,7);x.fill();x.fillStyle=rgb(clay,.34);x.beginPath();x.ellipse(cx,ty,top*.8*open,top*.2*open,0,0,7);x.fill()}
  if(dip>.05){x.globalAlpha=.7*dip*(1-heat*.6)*mix(.4,1,last);x.strokeStyle='#cfe0ff';x.lineCap='round';x.lineWidth=R*.07;x.beginPath();for(let i=0;i<=20;i++){const u=mix(.22,Math.min(.62,dip*.8),i/20),q=rad(u);x.lineTo(cx-q*.52,base-u*H+q*.1)}x.stroke();x.globalAlpha=1}}
if(calm){s.fit=()=>pot(0,1)}else loop(bench,pot);
/* the lamp in the hero switches on; press it to turn it off */
const hero=$('.hero'),img=$('img',hero),lamp=make('button','lamp');lamp.setAttribute('aria-label','Switch the lamp');hero.append(lamp);lamp.setAttribute('aria-pressed','true');
const put=()=>{if(!img.naturalWidth)return;const[x,y,k]=pin(img,.74,.33);lamp.style.cssText=`left:${img.offsetLeft+x}px;top:${img.offsetTop+y}px;--s:${img.naturalWidth*k*.2}px`;lamp.hidden=x>img.clientWidth-20};img.complete?put():img.addEventListener('load',put);new ResizeObserver(put).observe(img);
lamp.onclick=()=>lamp.setAttribute('aria-pressed',lamp.getAttribute('aria-pressed')!='true');
})();
