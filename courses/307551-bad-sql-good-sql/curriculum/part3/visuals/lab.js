const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
try{
 const key=new URLSearchParams(location.search).get('lesson');
 const data=await fetch('examples.json?v=sql15-v1').then(r=>{if(!r.ok)throw Error('examples');return r.json();});
 const model=data[key];if(!model)throw Error('lesson');
 const query=document.querySelector('#query'),dataset=document.querySelector('#dataset');
 query.innerHTML=model.examples.map((x,i)=>'<option value="'+i+'">'+esc(model.labels?.[i]||'Вариант '+(i+1))+'</option>').join('');
 dataset.options[2].textContent=model.emptyLabel||'Проверка границ';
 const render=()=>{
  const example=model.examples[Number(query.value)],result=example.results[Number(dataset.value)];
  document.querySelector('#sql').textContent=example.query;
  document.querySelector('#result').innerHTML='<table><thead><tr>'+result.columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+result.rows.map((r,i)=>'<tr style="--i:'+i+'">'+r.map(v=>'<td'+(v===null?' class="null"':'')+'>'+esc(v===null?'NULL':v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(!result.rows.length?'<div class="empty">Нет строк</div>':'');
  document.querySelector('#rows').textContent='Строк в результате '+result.rows.length;
  document.documentElement.dataset.ready='true';
 };
 query.addEventListener('change',render);dataset.addEventListener('change',render);render();
 let visible=true;const pause=()=>document.documentElement.toggleAttribute('data-paused',!visible||document.hidden);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;pause();}).observe(document.body);document.addEventListener('visibilitychange',pause);
}catch(error){document.querySelector('.error').hidden=false;document.documentElement.dataset.error='true';console.error(error);}
