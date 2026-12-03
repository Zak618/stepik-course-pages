const node=document.querySelector('#scene');
const kind=new URLSearchParams(location.search).get('scene')||'group';
const esc=value=>String(value===null?'NULL':value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const objects=table=>table.rows.map(row=>Object.fromEntries(table.columns.map((key,i)=>[key,row[i]])));
const wrap=(html,query,result,label)=>`<p class="expression">${esc(query)}</p>${html}<div class="result"><span>${esc(label)}</span><strong data-result>${esc(result)}</strong></div>`;
try{
 const path=kind==='filter'?'../../curriculum/visuals/examples.json':'../../curriculum/part2/visuals/examples.json';
 const response=await fetch(new URL(path,import.meta.url));if(!response.ok)throw Error('Example data unavailable');
 const all=await response.json();let html;
 if(kind==='filter'){
  const example=all.and,rows=objects(example.source);
  html=wrap('<div class="rows">'+rows.map((r,i)=>`<div class="row ${Number(r.price)<=8000&&r.stock>0?'':'muted'}" style="--i:${i}"><span>${esc(r.name)}</span><span class="mark"><span class="${Number(r.price)<=8000?'yes':'no'}">${Number(r.price)}${Number(r.price)<=8000?'✓':'×'}</span> <span class="${r.stock>0?'yes':'no'}">${r.stock}${r.stock>0?'✓':'×'}</span></span></div>`).join('')+'</div>', 'price ≤ 8000 AND stock > 0',example.variants[1].result.rows.length,'Прошли обе проверки');
 }else if(kind==='like'){
  const example=all.like,rows=objects(example.source.subscribers);
  html=wrap('<div class="rows">'+rows.map((r,i)=>`<div class="row ${r.code.startsWith('AB')?'':'muted'}" style="--i:${i}"><strong>${r.code.startsWith('AB')?'<span class="yes">AB</span>'+esc(r.code.slice(2)):esc(r.code)}</strong><span class="mark">${r.code.startsWith('AB')?'✓':'·'}</span></div>`).join('')+'</div>',"code LIKE 'AB%'",example.variants[0].result.rows.length,'Начинаются с AB');
 }else if(kind==='count'||kind==='sum'){
  const example=all[kind],rows=objects(example.source.sales);
  const values=rows.map((r,i)=>`<span class="tile ${kind==='sum'&&r.amount===null?'null':''} ${kind==='sum'&&Number(r.amount)<0?'refund':''}" style="--i:${i}">${esc(kind==='count'?r.id:r.amount)}</span>`).join('');
  html=wrap(`<div class="label">${kind==='count'?'id каждой продажи':'amount каждой продажи'}</div><div class="tiles">${values}</div>`,kind==='count'?'COUNT(*)':'SUM(amount)',example.variants[0].result.rows[0][0],kind==='count'?'Посчитали строки':'Сложили известные суммы');
 }else if(kind==='group'){
  const example=all.group,rows=objects(example.source.sales);let index=0;
  const groups=example.variants[0].result.rows.map(([city,count])=>`<div class="bucket"><div class="bucket-top"><span>${esc(city)}</span><strong>${count}</strong></div><div class="beads">${rows.filter(r=>r.city===city).map(r=>`<span class="bead" style="--i:${index++}">${r.id}</span>`).join('')}</div></div>`).join('');
  html=`<p class="expression">GROUP BY city</p><div class="label">Номера продаж внутри групп</div><div class="buckets">${groups}</div>`;
 }else if(kind==='inner'){
  const example=all.inner,customers=objects(example.source.customers),orders=objects(example.source.orders);
  html=wrap('<div class="label">Заказ → покупатель · только paid</div><div class="rows join">'+orders.map((r,i)=>{const c=customers.find(c=>c.id===r.customer_id);return `<div class="row ${c&&r.status==='paid'?'':'muted'}" style="--i:${i}"><span>#${r.id}</span><span class="arrow">→</span><strong>${c?esc(c.name)+' #'+c.id:'нет пары'}</strong><small>${esc(r.status)}</small></div>`;}).join('')+'</div>','INNER JOIN + WHERE',example.variants[0].result.rows.length,'Совпали и оплачены');
 }else if(kind==='timezones'){
  const row=all.timezones.variants[0].result.rows.find(r=>r[0]===5);
  const date=s=>s.slice(8,10)+'.'+s.slice(5,7),time=s=>s.slice(11,16);
  html=`<p class="expression">CONVERT_TZ · +00:00 → +03:00</p><div class="label">Репетиция · событие #5</div><div class="date-card"><span>UTC<br>${date(row[1])}</span><strong>${time(row[1])}</strong></div><div class="clock-line"></div><p class="zone-shift">+3 часа</p><div class="date-card local"><span>+03:00<br>${date(row[2])}</span><strong>${time(row[2])}</strong></div>`;
 }else throw Error('Unknown example');
 node.innerHTML=html;document.documentElement.dataset.ready='true';
 const observer=new IntersectionObserver(entries=>{document.documentElement.toggleAttribute('data-paused',!entries[0].isIntersecting);});observer.observe(node);
 document.addEventListener('visibilitychange',()=>document.documentElement.toggleAttribute('data-paused',document.hidden));
}catch(error){node.textContent='Пример не загрузился. Обновите страницу.';document.documentElement.dataset.error='true';console.error(error);}
