const scene=new URLSearchParams(location.search).get('scene');
const picture=document.querySelector('#picture'),label=document.querySelector('#label'),note=document.querySelector('#note'),button=document.querySelector('button');
let state=0,playing=!matchMedia('(prefers-reduced-motion:reduce)').matches,visible=true;
const configs={
 'moving-average':{label:'Север · последние три записи',n:4,render:i=>{
  const values=[10,14,null,20],avg=[10,12,12,17],known=[1,2,2,2];
  const width=picture.clientWidth||280,xs=values.map((_,j)=>20+(width-40)*j/3),y=v=>125-v*4;
  return ['<svg class="plot" viewBox="0 0 '+width+' 150" aria-label="Значения 10, 14, NULL, 20 и скользящее среднее 10, 12, 12, 17"><path class="grid" d="M 10 125 H '+(width-10)+' M 10 85 H '+(width-10)+' M 10 45 H '+(width-10)+'"/><path d="M'+xs[0]+' '+y(10)+' L'+xs[1]+' '+y(14)+'"/><path class="avg" d="'+avg.map((v,j)=>(j?'L':'M')+xs[j]+' '+y(v)).join(' ')+'"/>'+avg.map((v,j)=>'<circle class="'+(j===i?'active':'')+'" cx="'+xs[j]+'" cy="'+y(v)+'" r="5"/><text x="'+xs[j]+'" y="148" text-anchor="middle">'+(values[j]??'NULL')+'</text>').join('')+'</svg>','id '+(i+1)+' · известных чисел '+known[i]+' · среднее '+avg[i]];
 }},
 sessions:{label:'Новая сессия · перерыв больше 30 минут',n:4,render:i=>{
  const times=['09:00','09:20','09:50','10:21'],gap=['начало','20 минут','30 минут','31 минута'],ids=[1,1,1,2];
  return ['<div class="timeline">'+times.map((t,j)=>'<div class="event '+(i===j?'active':'')+'">'+t+'<span>'+gap[j]+'</span><strong>'+ids[j]+'</strong></div>').join('')+'</div>',i===2?'Ровно 30 минут ещё не начинают новую сессию.':i===3?'31 минута · начинается сессия 2.':'Номер сессии растёт только на её начале.'];
 }},
 frames:{label:'Юг · два измерения с одним временем',n:2,render:i=>['<div class="cellpair"><div class="lane"><b>ROWS · после записи</b><span class="'+(!i?'hi':'')+'">25 → 55</span><br><span class="'+(i?'hi':'')+'">28 → 83</span></div><div class="lane"><b>RANGE · по конец времени</b><span class="'+(!i?'hi':'')+'">25 → 83</span><br><span class="'+(i?'hi':'')+'">28 → 83</span></div></div>','У RANGE обе записи входят в одну временную границу.']},
 'concurrent-writes':{label:'Последнее место · условие внутри UPDATE',n:4,render:i=>{
  const steps=['A и B прочитали seats = 1','A · seats = seats − 1','B · WHERE seats >= 1','Итог · одно успешное списание'];
  return ['<div class="trace">'+steps.map((s,j)=>'<p class="'+(j===i?'active ':'')+(j===2?'fail':'')+'">'+s+'</p>').join('')+'</div>',i===2?'У B условие уже не выполнится, остаток стал нулём.':'Приложение проверяет, удалось ли списание.'];
 }},
 isolation:{label:'Обычный SELECT · чужой COMMIT между чтениями',n:3,render:i=>['<div class="lanes"><div class="lane"><b>READ COMMITTED</b><span class="readout">'+(i===2?'1100':'1000')+'</span><small>Каждое чтение получает свежий снимок.</small></div><div class="lane"><b>REPEATABLE READ</b><span class="readout">1000</span><small>Продолжаем читать снимок первого SELECT.</small></div></div>',['A прочитало баланс 1000.','B изменило баланс на 1100 и сделало COMMIT.','A снова выполняет обычный SELECT.'][i]]},
 deadlocks:{label:'Два подключения · противоположный порядок',n:3,render:i=>['<div class="tree"><div class="lock"><strong>A<br>держит 1</strong><em>→</em><strong>B<br>держит 2</strong></div><div class="cycle">'+(i===0?'A ждёт счёт 2':i===1?'B ждёт счёт 1':'Цикл ожидания · откат одной транзакции')+'</div></div>','Кого откатит InnoDB, нельзя определить по букве A или B.']},
 measurements:{label:'Одинаковые условия · прогретые запуски',n:2,render:i=>['<div class="bench"><div class="bench-row"><span>До</span><div class="bench-track"><div class="bench-fill" style="width:'+(i?87.5:93.75)+'%"></div></div><strong>'+(i?'14':'15')+' мс</strong></div><div class="bench-row"><span>После</span><div class="bench-track"><div class="bench-fill" style="width:'+(i?37.5:25)+'%"></div></div><strong>'+(i?'6':'4')+' мс</strong></div><div class="bench-dots">Средние · 14,5 мс и 5 мс</div></div>','80 мс холодного запуска не сравниваем с 4 мс прогретого.']},
};
if(!configs[scene])throw Error('Unknown concept');
const cfg=configs[scene];label.textContent=cfg.label;
function render(){const [html,text]=cfg.render(state);picture.innerHTML=html;note.textContent=text;button.textContent=playing?'Пауза':'Продолжить';button.setAttribute('aria-label',playing?'Остановить смену подсветки':'Продолжить смену подсветки');document.documentElement.dataset.state=String(state)}
button.addEventListener('click',()=>{playing=!playing;render()});
new IntersectionObserver(([e])=>{visible=e.isIntersecting}).observe(document.querySelector('main'));
setInterval(()=>{if(!playing||!visible||document.hidden)return;state=(state+1)%cfg.n;render()},3200);
render();document.documentElement.dataset.ready='true';
addEventListener('resize',render);
