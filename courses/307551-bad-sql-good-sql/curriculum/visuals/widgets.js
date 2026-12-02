const root=document.querySelector('[data-scene]');
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cell=v=>v===null?'<span class="null">NULL</span>':v===''?'<span class="empty-string">\'\'</span>':esc(v);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function animate(el,keyframes,options){if(!reduced.matches && !document.hidden)el.animate(keyframes,options);}
try{
 const dataUrl=new URL('./examples.json',import.meta.url);dataUrl.search=new URL(import.meta.url).search;
 const response=await fetch(dataUrl);
 if(!response.ok)throw Error('Examples unavailable');
 const scenes=await response.json(),scene=scenes[root.dataset.scene];
 if(!scene)throw Error('Unknown example');
 root.dataset.style=scene.style;
 root.innerHTML='<div class="control"><label for="variant">'+esc(scene.control)+'</label><select id="variant" aria-label="'+esc(scene.control)+'">'+scene.variants.map((v,i)=>'<option value="'+i+'">'+esc(v.label)+'</option>').join('')+'</select></div><div class="visual"></div><pre class="query"><code></code></pre><div class="result-label"><span>Результат</span><span class="count"></span></div><div class="table-shell"><table aria-label="Результат запроса"><thead></thead><tbody></tbody></table></div><p class="note" role="status" aria-live="polite"></p>';
 const select=root.querySelector('select'),visual=root.querySelector('.visual'),tbody=root.querySelector('tbody');
 let focus;
 if(scene.style==='pick'){
  const rowControl=document.createElement('div');rowControl.className='control';rowControl.innerHTML='<label for="focus-row">Клиент</label><select id="focus-row" aria-label="Клиент">'+scene.source.rows.map((row,i)=>'<option value="'+i+'">'+esc(row[1])+'</option>').join('')+'</select>';visual.before(rowControl);focus=rowControl.querySelector('select');
 }
 const shortName=row=>String(row[scene.source.columns.indexOf('name')>=0?scene.source.columns.indexOf('name'):scene.source.columns.indexOf('station')>=0?scene.source.columns.indexOf('station'):scene.source.columns.indexOf('film')>=0?scene.source.columns.indexOf('film'):scene.source.columns.indexOf('event')>=0?scene.source.columns.indexOf('event'):1]);
 function render(){
  for(const node of tbody.children)for(const animation of node.getAnimations())animation.cancel();
  const v=scene.variants[Number(select.value)],old=new Map([...tbody.children].map(node=>[node.dataset.key,{node,y:node.getBoundingClientRect().top}]));
  if(v.formula){
   visual.innerHTML='<div class="formula" aria-label="Ход расчёта">'+v.formula.map(x=>'<div class="number">'+esc(x)+'</div>').join('')+'</div>';
   for(const node of visual.querySelectorAll('.number'))animate(node,[{opacity:.7,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:550,easing:'ease-out'});
  }else if(v.rail){
   const selected=new Set(v.result.rows.map(row=>String(row[0]))),indexes=v.rail.rows.map((r,i)=>selected.has(String(r[0]))?i:-1).filter(i=>i>=0);
   visual.innerHTML='<div class="window-rail" aria-label="Упорядоченный список и выбранная страница" style="--count:'+v.rail.rows.length+';--start:'+(indexes[0]||0)+';--span:'+indexes.length+'">'+v.rail.rows.map(row=>'<div class="rail-item" data-selected="'+selected.has(String(row[0]))+'"><span>#'+esc(row[0])+'</span><small>'+esc(row[2])+'</small></div>').join('')+'<span class="window-border" aria-hidden="true"></span></div><div class="trail" aria-hidden="true"></div>';
  }else if(scene.style==='pick'){
   const row=scene.source.rows[Number(focus.value)],idx=Number(select.value),get=c=>row[scene.source.columns.indexOf(c)];
   let args=idx===2&&root.dataset.scene==='coalesce'?[['discount',get('discount')],['Запасное',0]]:[['email',get('email')],['backup_email',get('backup_email')],['Запасное','Нет адреса']];
   if(root.dataset.scene==='coalesce'&&idx===1)args=[args[1],args[0],args[2]];
   if(root.dataset.scene==='nullif'&&idx===1)args=args.map(([label,value])=>[label,value===''?null:value]);
   const chosen=args.findIndex(([,value])=>value!==null);
   visual.innerHTML='<div class="arguments" style="--args:'+args.length+'" aria-label="Аргументы по порядку">'+args.map(([label,value],i)=>'<div class="argument" data-chosen="'+(chosen===i)+'"><code>'+esc(label)+'</code><strong>'+cell(value)+'</strong><small>'+(chosen===i?'Выбран':value===null?'Пропуск':'')+'</small></div>').join('')+'</div>';
   const active=visual.querySelector('[data-chosen=true]');if(active)animate(active,[{boxShadow:'0 0 0 0 #c1a1e433'},{boxShadow:'0 0 0 7px #c1a1e400'}],{duration:650});
  }else{
   const verdict=new Map((v.verdict?.rows||[]).map(r=>[String(r[0]),r[1]])),ids=new Set(v.result.columns[0]==='id'?v.result.rows.map(r=>String(r[0])):[]);
   visual.innerHTML='<div class="source" aria-label="Исходные строки">'+scene.source.rows.map(row=>{
    const id=String(row[0]),value=verdict.get(id),state=v.verdict?(value===null?'unknown':Number(value)?'pass':'fail'):(ids.size?ids.has(id)?'pass':'fail':'source');
    const truth=scene.style==='truth',merge=scene.style==='merge';
    const projected=merge?v.result.columns.map(c=>row[scene.source.columns.indexOf(c)]):null;
    const group=merge?v.result.rows.findIndex(r=>JSON.stringify(r)===JSON.stringify(projected)):-1;
    const label=merge?projected.join(' · '):shortName(row);
    return '<div class="source-card" data-state="'+state+'"'+(merge?' style="--group:'+group+'"':'')+'><span class="name">'+esc(label)+'</span><span class="badge" aria-label="'+(merge?'Группа совпадающих строк':state==='unknown'?'Результат неизвестен':state==='pass'?(truth?'Истина':'Проходит'):state==='fail'?(truth?'Ложь':'Не проходит'):'Номер строки')+'">'+(merge?String(group+1):state==='unknown'?'?':state==='pass'?(truth?'1':'✓'):state==='fail'?(truth?'0':'·'):esc(id))+'</span></div>';
   }).join('')+'</div><div class="trail" aria-hidden="true"></div>';
  }
  const query=v.displayQuery||v.query;
  root.querySelector('.query code').textContent=query.replace(/\s+(FROM|WHERE|ORDER BY|LIMIT)\b/g,'\n$1');
  root.querySelector('thead').innerHTML='<tr>'+v.result.columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr>';
  const fragment=document.createDocumentFragment();
  for(const row of v.result.rows){
   const key=v.result.columns[0]==='id'?String(row[0]):JSON.stringify(row);
   const node=old.get(key)?.node||document.createElement('tr');node.dataset.key=key;
   node.dataset.focused=String(Boolean(focus)&&key===String(scene.source.rows[Number(focus?.value||0)][0]));
   node.innerHTML=row.map(x=>'<td>'+cell(x)+'</td>').join('');fragment.append(node);
  }
  if(!v.result.rows.length){const tr=document.createElement('tr');tr.innerHTML='<td colspan="'+v.result.columns.length+'">Нет подходящих строк</td>';fragment.append(tr);}
  tbody.replaceChildren(fragment);
  root.querySelector('.count').textContent=v.result.rows.length+' из '+scene.source.rows.length;
  root.querySelector('.note').textContent=v.note;
  for(const node of tbody.children){
   const prev=old.get(node.dataset.key);
   if(prev){const diff=prev.y-node.getBoundingClientRect().top;if(diff)animate(node,[{transform:'translateY('+diff+'px)',backgroundColor:'#e7daf9'},{transform:'none',backgroundColor:'transparent'}],{duration:650,easing:'cubic-bezier(.2,.8,.2,1)'});}
   else animate(node,[{opacity:.7,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:500,easing:'ease-out'});
  }
  document.documentElement.dataset.ready='true';
 }
 select.addEventListener('change',render);render();
 if(focus)focus.addEventListener('change',render);
 document.addEventListener('visibilitychange',()=>root.classList.toggle('paused',document.hidden));
 new IntersectionObserver(entries=>root.classList.toggle('paused',document.hidden||!entries[0].isIntersecting)).observe(root);
}catch(error){root.innerHTML='<p class="error">Не удалось загрузить пример. Обновите страницу. Запрос и его разбор остаются в тексте урока.</p>';document.documentElement.dataset.error='true';}
