const key=new URLSearchParams(location.search).get('lesson');
const models=await fetch('examples.json?v=sql15-v1').then(r=>{if(!r.ok)throw Error('examples');return r.json();});
const model=models[key];if(!model)throw Error('Unknown lesson');
const esc=x=>String(x??'NULL').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4});const f=x=>x===null?'NULL':typeof x==='number'?nf.format(x):esc(x);
const picture=document.querySelector('#picture');
const row=(left,right,i=0,cls='')=>`<div class="row ${cls}" style="--i:${i}"><span>${left}</span><strong>${right}</strong></div>`;
const tile=(x,i=0,cls='')=>`<span class="tile ${cls}" style="--i:${i}">${esc(x)}</span>`;
const source=name=>{const t=model.tables[name];return t.rows.map(r=>Object.fromEntries(t.columns.map((c,i)=>[c,r[i]])));};
const examples=model.examples;
function caption(text){document.querySelector('#caption').textContent=text;}
function expression(text){document.querySelector('#expression').textContent=text;}
const pills=(xs)=>'<div class="tiles">'+xs.map((x,i)=>tile(x,i,x===null?'null':'')).join('')+'</div>';
function step(label,value,i){return `<div class="step" style="--i:${i}"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`;}
const shops=()=>source('sales').filter(r=>r.shop==='Казань');
const windowRow=(id,left,right,i,cls='')=>`<div class="window-row ${cls}" style="--i:${i}"><em>${esc(id)}</em><span>${left}</span><strong>${right}</strong></div>`;
switch(key){
 case 'fanout':{
  expression('orders × совпадения items');const items=source('items').filter(r=>r.order_id===101);
  picture.innerHTML=step('orders.id',101,0)+'<div class="bridge">↓</div>'+items.map((r,i)=>row('101 <span class="arrow">→</span> '+esc(r.product),'100',i)).join('');caption('Один заказ повторился возле каждой позиции.');break;}
 case 'three-joins':{
  expression('customers → orders → items');const order=source('orders').find(r=>r.id===101),c=source('customers').find(r=>r.id===order.customer_id),items=source('items').filter(r=>r.order_id===order.id);
  picture.innerHTML=step(c.name,'id '+c.id,0)+'<div class="bridge">↓</div>'+step('order_id',order.id,1)+'<div class="bridge">↓</div>'+'<div class="tiles">'+items.map((x,i)=>tile(x.product,i)).join('')+'</div>';caption('Связи проходят по номерам, не по именам.');break;}
 case 'missing-rows':{
  expression('LEFT JOIN / IS NULL');const orders=source('orders');picture.innerHTML=source('customers').slice(0,4).map((c,i)=>{const n=orders.filter(o=>o.customer_id===c.id).length;return row(esc(c.name)+' <span class="tiny">'+c.id+'</span>',n?'есть заказ':'NULL',i,n?'':'dashed');}).join('');caption('Нет совпадения, но покупатель сохранён.');break;}
 case 'on-where':{
  expression('ON status = \'paid\'');const orders=source('orders');picture.innerHTML=source('customers').slice(0,4).map((c,i)=>row(esc(c.name)+' <span class="tiny">'+c.id+'</span>',orders.some(o=>o.customer_id===c.id&&o.status==='paid')?'paid':'NULL',i,orders.some(o=>o.customer_id===c.id&&o.status==='paid')?'':'dashed')).join('');caption('Условие выбирает совпадения, не удаляет клиента.');break;}
 case 'inflated-sum':{
  expression('SUM на уровне заказа');const orders=source('orders').filter(o=>o.customer_id===7),items=source('items');const repeated=orders.flatMap(o=>items.filter(i=>i.order_id===o.id).map(()=>o.total));
  picture.innerHTML='<div class="diagram-label">После JOIN с позициями</div>'+pills(repeated)+'<div class="equation">'+repeated.join(' + ')+' = '+repeated.reduce((a,b)=>a+b,0)+'</div>'+row('Без повторного подсчёта',orders.reduce((a,o)=>a+o.total,0),0,'mint');caption('Два разных заказа по 100 дают 200, не 300.');break;}
 case 'distinct-trap':{
  expression('DISTINCT total ≠ разные заказы');const orders=source('orders').filter(o=>o.customer_id===7);picture.innerHTML=orders.map((o,i)=>row('Заказ '+o.id,o.total,i)).join('')+'<div class="bridge">↓ DISTINCT total</div>'+pills([...new Set(orders.map(o=>o.total))]);caption('Одинаковая сумма не делает два заказа одним.');break;}
 case 'subquery-in': case 'exists': case 'not-exists':{
  const orders=source('orders'),paid=key!=='not-exists';expression(key==='subquery-in'?'id IN (подзапрос)':key==='exists'?'EXISTS (подходящая строка)':'NOT EXISTS (заказ)');
  picture.innerHTML=source('customers').slice(0,4).map((c,i)=>{const found=orders.some(o=>o.customer_id===c.id&&(!paid||o.status==='paid'));const pass=key==='not-exists'?!found:found;return row(esc(c.name)+' <span class="tiny">'+c.id+'</span>',pass?'✓':'×',i,pass?'mint':'muted');}).join('');caption(key==='not-exists'?'Оставляем покупателей без единого заказа.':'Каждый покупатель проверяется отдельно.');break;}
 case 'derived':{
  expression('GROUP BY до JOIN');const ps=source('payments').filter(p=>p.order_id===101);picture.innerHTML=pills(ps.map(p=>p.amount))+'<div class="bridge">↓ SUM</div>'+step('order_id 101',ps.reduce((a,p)=>a+p.amount,0),1)+'<div class="bridge">↓ JOIN</div>'+step('Один заказ','одна строка',2);caption('Сначала итог платежей, затем соединение.');break;}
 case 'scalar':{
  expression('total > AVG(total)');const orders=source('orders'),mean=orders.reduce((a,o)=>a+o.total,0)/orders.length;picture.innerHTML=step('Средняя сумма',nf.format(mean),0)+orders.slice(0,3).map((o,i)=>row('Заказ '+o.id+' · '+o.total,o.total>mean?'✓':'ниже',i,o.total>mean?'mint':'muted')).join('');caption('Один вычисленный порог для сравнения.');break;}
 case 'not-in-null':{
  expression('20 NOT IN (7, 11, NULL)');picture.innerHTML=pills([7,11,null])+'<div class="equation">20 ≠ 7 · 20 ≠ 11 · 20 ≠ NULL</div>'+'<div class="big">NULL</div>';caption('Неизвестное сравнение не превращается в истину.');break;}
 case 'union-all':case 'union-distinct':{
  expression(key==='union-all'?'UNION ALL':'UNION');const a=source('online').map(r=>r.customer_id),b=source('offline').map(r=>r.customer_id);const result=key==='union-all'?[...a,...b]:[...new Set([...a,...b])];picture.innerHTML=pills(a)+'<div class="bridge">＋</div>'+pills(b)+'<div class="equation">'+(key==='union-all'?'Все строки':'Разные номера')+'</div>'+row('В результате',result.length+' строк',0,'mint');caption(key==='union-all'?'Каждая исходная строка остаётся.':'Повторы номера свернулись, NULL тоже.');break;}
 case 'intersection':case 'difference':{
  expression(key==='intersection'?'EXISTS во второй выгрузке':'NOT EXISTS во второй выгрузке');const ids=[...new Set(source('online').map(r=>r.customer_id))].filter(x=>x!==null),other=new Set(source('offline').map(r=>r.customer_id));picture.innerHTML=ids.map((id,i)=>{const found=other.has(id),pass=key==='intersection'?found:!found;return row('customer_id '+id,pass?'✓':'×',i,pass?'mint':'muted');}).join('');caption(key==='intersection'?'Общая часть по известным номерам покупателей.':'Разность здесь направлена от online к offline.');break;}
 case 'full-join':{
  expression('LEFT JOIN + только правая часть');const a=source('local_stock'),b=source('remote_stock'),ids=[...new Set([...a,...b].map(r=>r.id))].sort((x,y)=>x-y);picture.innerHTML=ids.map((id,i)=>row('Товар '+id,(a.some(r=>r.id===id)?'●':'○')+' <span class="arrow">↔</span> '+(b.some(r=>r.id===id)?'●':'○'),i)).join('');caption('● запись найдена · ○ записи нет');break;}
 case 'with-first':case 'with-stages':case 'with-checkpoints':{
  expression('WITH → проверяемые этапы');const orders=source('orders'),paid=orders.filter(o=>o.status==='paid'),groups=new Set(paid.map(o=>o.customer_id));
  picture.innerHTML=step('Все заказы',orders.length+' строк',0)+'<div class="bridge">↓ WHERE</div>'+step('Оплаченные',paid.length+' строк',1)+'<div class="bridge">↓ GROUP BY</div>'+step('Итоги customer_id',groups.size+' групп',2);caption('У каждого этапа свой состав строк и свой смысл.');break;}
 case 'recursive-first':{
  expression('n → n + 1, пока n < 5');picture.innerHTML='<div class="path">'+[1,2,3,4,5].map((n,i)=>`<span class="node" style="--i:${i}">${n}</span>`).join('')+'</div>'+row('Следующий переход','стоп',0,'dashed');caption('Старт 1 входит в ответ, последняя строка 5.');break;}
 case 'tree-walk':{
  expression('n.parent_id = branch.id');const nodes=source('nodes'),out=[];let wave=[{id:1,depth:0}];while(wave.length){const next=[];for(const x of wave){const n=nodes.find(n=>n.id===x.id);if(n)out.push({...n,depth:x.depth});next.push(...nodes.filter(n=>n.parent_id===x.id).map(n=>({id:n.id,depth:x.depth+1})));}wave=next;}
  picture.innerHTML=out.map((x,i)=>`<div class="branch" style="--depth:${x.depth};--i:${i}">${esc(x.label)} <strong>${x.depth}</strong></div>`).join('');caption('Число справа показывает глубину от узла 1.');break;}
 case 'recursion-stop':{
  expression('Не повторять номер в своём пути');picture.innerHTML='<div class="path"><span class="node">7</span><span class="arrow">→</span><span class="node" style="--i:1">8</span><span class="arrow">→</span><span class="node seen">7</span></div><div class="big">стоп</div>';caption('Номер 7 уже есть в пути ,7,8,');break;}
 case 'over':{
  expression('SUM(amount) OVER ()');const rows=source('sales'),sum=rows.filter(r=>r.amount!==null).reduce((a,r)=>a+r.amount,0);picture.innerHTML='<div class="window-head"><span>id</span><span>amount</span><span>all_total</span></div>'+rows.slice(0,4).map((r,i)=>windowRow(r.id,f(r.amount),f(sum),i,'sweep')).join('');caption('Общий итог рядом с каждой исходной продажей.');break;}
 case 'partition':{
  expression('PARTITION BY shop');const rows=source('sales');picture.innerHTML=['Казань','Пермь'].map(name=>{const group=rows.filter(r=>r.shop===name),sum=group.reduce((a,r)=>a+(r.amount||0),0);return '<div class="partition"><div class="diagram-label">'+name+' · итог '+sum+'</div>'+group.slice(0,2).map((r,i)=>row(f(r.amount),sum,i)).join('')+'</div>';}).join('');caption('Каждый магазин считает по своим строкам.');break;}
 case 'window-order':{
  expression('ROWS до текущей строки');let sum=0;const rows=shops();picture.innerHTML='<div class="window-head"><span>id</span><span>amount</span><span>накоплено</span></div>'+rows.map((r,i)=>{sum+=r.amount||0;return windowRow(r.id,f(r.amount),sum,i,'bar').replace('style="--i:'+i+'"','style="--i:'+i+';--width:'+((i+1)/rows.length*100)+'%"');}).join('')+row('Порядок','sold_on, id',0,'dashed');caption('Рамка растёт на одну строку за шаг.');break;}
 case 'row-number':case 'ranks':{
  expression(key==='row-number'?'ROW_NUMBER':'RANK / DENSE_RANK');const rows=source('sales').filter(r=>r.shop==='Пермь'&&r.amount!==null).sort((a,b)=>b.amount-a.amount||a.id-b.id);let dense=0,last;picture.innerHTML=rows.map((r,i)=>{const first=rows.findIndex(x=>x.amount===r.amount)+1;if(r.amount!==last)dense++;last=r.amount;return row('id '+r.id+' · '+r.amount,key==='row-number'?String(i+1):`${first} <span class="tiny">/ ${dense}</span>`,i);}).join('');caption(key==='row-number'?'Равные суммы получают разные номера строк.':'Слева ранг с пропусками, справа плотный ранг.');break;}
 case 'top-per-group':{
  expression('Сумма до отбора лучших');const rows=shops().sort((a,b)=>b.amount-a.amount||a.id-b.id),sum=rows.reduce((a,r)=>a+(r.amount||0),0);picture.innerHTML=rows.map((r,i)=>row('Продажа '+r.id+' · '+r.amount,(r.amount/sum*100)+'%',i,i<2?'mint':'muted')).join('')+row('Полный итог',sum,0,'dashed');caption('Третья продажа не показана в топе, но входит в итог.');break;}
 default:throw Error('Unrendered lesson '+key);
}
let visible=true;
const pause=()=>document.documentElement.toggleAttribute('data-paused',!visible||document.hidden);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;pause();}).observe(document.body);
document.addEventListener('visibilitychange',pause);
