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
/* Leaves from the banyan, a paper plane, and a sun that walks through the school day. */
const hero=$('.hero'),img=$('img',hero);
if(!calm){const s=sheet(hero,'air'),L=[];let due=0,fly=-.18;const G=['#1f7a3d','#4fae4a','#8ccf4d','#f2b632'];const at=(u,v)=>{const[x,y,k]=pin(img,u,v);return[x+img.offsetLeft,y+img.offsetTop,k]};
hero.addEventListener('click',e=>{if(!e.target.closest('a')&&fly>1)fly=0});
const path=f=>{const w=s.w,h=s.h;return[mix(-60,w+80,f),h*(.62-.42*Math.sin(f*2.6))+Math.sin(f*11)*h*.05]};
loop(hero,(t,dt)=>{const{x,w,h}=s;x.clearRect(0,0,w,h);if(!img.naturalWidth)return;due+=dt*2.6;if(due>1){due=0;const[a,b,k]=at(rand(.15,.42),rand(.3,.48));L.push({x:a,y:b,g:at(0,rand(.72,.86))[1],s:rand(13,24)*Math.max(.6,k*1.2),c:G[Math.random()*4|0],p:rand(0,6),a:0,v:rand(34,58)})}
 for(let i=L.length;i--;){const l=L[i];l.a+=dt;const down=l.y>=l.g;if(!down){l.y+=l.v*dt;l.x+=Math.sin(l.a*1.9+l.p)*38*dt+10*dt}else{l.d=(l.d||0)+dt;if(l.d>3){L.splice(i,1);continue}}x.save();x.globalAlpha=Math.min(1,l.a*3)*(down?1-clamp((l.d-2)):1);x.translate(l.x,l.y);x.rotate(Math.sin(l.a*1.9+l.p)*(down?0:.9)+l.p);x.scale(1,down?.5:Math.cos(l.a*2.6+l.p)*.7+.3);x.fillStyle=l.c;x.beginPath();x.moveTo(-l.s,0);x.quadraticCurveTo(0,-l.s*.8,l.s,0);x.quadraticCurveTo(0,l.s*.8,-l.s,0);x.fill();x.restore()}
 fly+=dt/6.5;if(fly>1.9)fly=0;if(fly>0&&fly<1){const[a,b]=path(fly),[c,d]=path(fly+.01);x.strokeStyle='#ffffffb8';x.lineWidth=2.5;x.setLineDash([3,11]);x.lineCap='round';x.beginPath();for(let q=Math.max(0,fly-.26);q<fly-.015;q+=.012){const[m,n]=path(q);x.lineTo(m,n)}x.stroke();x.setLineDash([]);const z=Math.min(1.25,w/900);x.save();x.translate(a,b);x.rotate(Math.atan2(d-b,c-a));x.scale(z,z);x.fillStyle='#fff';x.beginPath();x.moveTo(34,0);x.lineTo(-24,-20);x.lineTo(-13,0);x.fill();x.fillStyle='#d5e6f2';x.beginPath();x.moveTo(34,0);x.lineTo(-13,0);x.lineTo(-20,15);x.fill();x.fillStyle='#a9c4d6';x.beginPath();x.moveTo(34,0);x.lineTo(-13,0);x.lineTo(-12,9);x.fill();x.restore()}});
/* the day */
const day=$('.day .wrap'),sky=make('div','sky','<svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path d="M10 112Q500 -64 990 112" fill="none" stroke="#12304a" stroke-opacity=".35" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><i></i><b></b>');day.insertBefore(sky,$('#line'));sky.setAttribute('aria-hidden','true');const sun=$('i',sky),clk=$('b',sky);let i=0,last=0,over=false;$('#line').addEventListener('pointerenter',()=>over=true);$('#line').addEventListener('pointerleave',()=>over=false);
const step=()=>{const l=$$('#line li');l.forEach((x,j)=>x.classList.toggle('now',j==i));const f=(i+.5)/l.length,y=112-4*f*(1-f)*88;sun.style.left=1+f*98+'%';sun.style.top=y/1.2+'%';clk.style.left=1+f*98+'%';clk.style.top=y/1.2+'%';clk.textContent=$('b',l[i]).textContent};
$('#line').addEventListener('pointerover',e=>{const l=e.target.closest('li');if(l){i=$$('#line li').indexOf(l);step()}});new MutationObserver(()=>{i=0;last=performance.now()/1000;step()}).observe($('#line'),{childList:true});step();loop(sky,t=>{if(!over&&t-last>2){last=t;i=(i+1)%$$('#line li').length;step()}})}
roll($('#total'),600);
/* a pencil draws the line through the three weeks */
const st=$('#steps');st.append(make('li','pencil','<svg viewBox="0 0 70 18" aria-hidden="true"><path d="M0 9L16 2V16z" fill="#f5d6a8"/><path d="M0 9L6 6.400V11.600z" fill="#12304a"/><path d="M16 2H58V16H16z" fill="#d93a31"/><path d="M58 2h6a5 5 0 0 1 5 5v4a5 5 0 0 1-5 5h-6z" fill="#ffb8c6"/></svg>'));st.lastChild.setAttribute('aria-hidden','true');calm?st.lastChild.remove():seen(st,()=>st.classList.add('go'),.4);
})();
