/* Homes per floor. Replace with your own inventory. */
const TYPES=[['2 bedrooms, 1,180 sq ft','A',118,'M2 2h82v56H2zM2 32h34M36 2v56M60 32v26M60 32h24'],['3 bedrooms, 1,640 sq ft','B',164,'M2 2h82v56H2zM2 24h28M30 2v56M30 36h30M60 2v56M60 30h24'],['Studio, 720 sq ft','C',72,'M2 2h82v56H2zM54 34h30M54 34v24'],['Penthouse, 3,200 sq ft','P',236,'M2 2h82v56H2zM28 2v34M2 36h40M58 2v56M58 26h26']];
const homes=f=>f>14?[[3,(f==16)]]:[[0,(f*3)%4==0],[1,(f*5)%3==0],[2,(f*7)%4<2]].map(([t,s])=>[t,s]);
let cur=9;const map=$('#map');
map.innerHTML=FLOORS.map((q,i)=>`<polygon points="${q.map(p=>p.join()).join(' ')}" data-f="${i+1}"/>`).join('');
const lakh=n=>n>=100?`₹${(n/100).toFixed(2)} crore`:`₹${n} lakh`,nth=n=>n+(['th','st','nd','rd'][n%100>10&&n%100<14?0:n%10]||'th');
function floor(f){cur=Math.max(1,Math.min(16,f));$$('polygon',map).forEach(p=>p.classList.toggle('on',p.dataset.f==cur));$('#fl').textContent=nth(cur)+' floor';$('#fx').value=nth(cur)+' floor';
 $('#units').innerHTML=homes(cur).map(([t,sold])=>{const[n,,p,d]=TYPES[t];return`<li class="${sold?'sold':''}"><svg viewBox="0 0 86 60" aria-hidden="true"><path d="${d}" fill="none" stroke="#ffb36b" stroke-width="2.500"/></svg><div><b>${n.split(', ')[0]}</b><span>${n.split(', ').slice(1).join(', ')}</span></div><em>${sold?'Sold':lakh(p+cur*(t==3?0:1))}</em></li>`}).join('')}
map.addEventListener('pointerover',e=>e.pointerType=='mouse'&&e.target.dataset.f&&floor(+e.target.dataset.f));map.addEventListener('click',e=>e.target.dataset.f&&floor(+e.target.dataset.f));
$('#up').onclick=()=>floor(cur+1);$('#down').onclick=()=>floor(cur-1);floor(9);
function calc(){const P=+$('#pr').value*1e5,d=+$('#dn').value,r=+$('#rt').value/1200,n=$('#yr').value*12,L=P*(1-d/100),e=L*r*(1+r)**n/((1+r)**n-1),I=e*n-L;$('#prO').textContent=lakh(P/1e5);$('#dnO').textContent=`${d}%, ${lakh(Math.round(P*d/1e7))}`;$('#rtO').textContent=(+$('#rt').value).toFixed(1)+'%';$('#yrO').textContent=$('#yr').value;$('#emi').textContent=rupee(e);const w=L/(L+I)*100;$('#split').innerHTML=`<div style="width:${w}%">Loan ${lakh(Math.round(L/1e5))}</div><div style="width:${100-w}%">Interest ${lakh(Math.round(I/1e5))}</div>`}
$('#calc').addEventListener('input',calc);calc();
const M=[['Metro station',6],['Government school',9],['24 hour hospital',11],['Vegetable market',4],['Tech park',22],['Airport',38]];$('#mins').innerHTML=M.sort((a,b)=>a[1]-b[1]).map(([n,m])=>`<li>${n}<div><i style="width:${m/38*78}%"></i>${m} min</div></li>`).join('');
$('#am').innerHTML=[['Pool, 18 metres','Ground'],['Work room with doors that shut','Ground'],['Gym','1st floor'],['Roof terrace','17th floor'],['Children\'s yard, fenced','Ground'],['Two car bays per large home','Basement']].map(([a,b])=>`<li>${a}<span>${b}</span></li>`).join('');
