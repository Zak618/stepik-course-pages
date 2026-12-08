const esc=x=>String(x??'NULL').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const params=new URLSearchParams(location.search),key=params.get('lesson'),view=params.get('view')==='lab'?'lab':'picture';
document.documentElement.dataset.view=view;
const row=(label,value,i=0,cls='')=>`<div class="row ${cls}" style="--i:${i}"><span>${label}</span><strong>${value}</strong></div>`;
const tile=(value,i=0,cls='',label='')=>`<div class="tile ${cls}" style="--i:${i}">${esc(value)}${label?'<small>'+esc(label)+'</small>':''}</div>`;
const tiles=values=>'<div class="tiles">'+values.map((v,i)=>tile(v,i)).join('')+'</div>';
const flow=values=>'<div class="flow">'+values.map((v,i)=>tile(v,i)+(i<values.length-1?'<span class="arrow packet">→</span>':'')).join('')+'</div>';
const lanes=(a,b)=>`<div class="lanes"><div class="lane">${a}</div><div class="lane">${b}</div></div>`;
const cycle=values=>'<div class="number-cycle"><div>'+values.map(v=>'<b>'+esc(v)+'</b>').join('')+'</div></div>';
const dots=range=>'<div class="dot-grid">'+Array.from({length:48},(_,i)=>`<i class="dot ${range&&i>=16&&i<20?'hit':''}" style="--i:${i}"></i>`).join('')+'</div>';
const bars=values=>'<div class="bars">'+values.map((v,i)=>`<i class="bar ${i>1?'good':''}" style="--h:${Math.max(7,v/20*100)}%;--i:${i}" data-value="${v}"><small>${i<2?'до':'после'}</small></i>`).join('')+'</div>';
const cases={
 neighbours:()=>['LAG / LEAD',row('id 1 · 10','NULL',0,'sweep')+row('id 2 · 14','10',1,'sweep')+row('id 3 · NULL','14',2,'sweep')+row('id 4 · 20','NULL',3,'sweep'),'Предыдущее событие своей станции.'],
 frames:()=>['ROWS / RANGE',lanes('<div class="lane-label">после строки</div>'+row('25','55',0,'sweep')+row('28','83',1,'sweep'),'<div class="lane-label">по конец времени</div>'+row('25','83',0,'mint')+row('28','83',1,'mint')),'Одно время, два разных правила рамки.'],
 'running-ledger':()=>['Дневной итог → накопление',row('01.12 · 24','24',0,'sweep')+row('02.12 · NULL','24',1,'sweep')+row('04.12 · 20','44',2,'sweep')+'<div class="stepbar"><i style="--width:100%"></i></div>','Неизвестный день не становится нулём.'],
 'moving-average':()=>['AVG / COUNT(value)',tiles([10,14,'NULL'])+'<span class="arrow">↓</span>'+row('известных чисел','2',0,'mint')+row('среднее','12',1,'sweep'),'Три строки, но только два известных числа.'],
 'window-edges':()=>['FIRST_VALUE / LAST_VALUE',flow([10,14,'NULL',20])+row('полная рамка','10 → 20',0,'mint')+row('рамка до id 2','10 → 14',1,'sweep'),'Правая граница меняет последнее значение.'],
 sessions:()=>['Перерыв > 30 минут',flow(['09:00','09:20','09:50'])+row('одна сессия','1',0,'mint')+row('10:21 · перерыв 31 мин','2',1,'sweep'),'Ровно полчаса ещё не разрыв.'],
 'own-environment':()=>['Клиент → сервер → база',flow(['клиент','MySQL'])+'<span class="arrow packet">↓</span>'+tiles(['cinema_lab'])+row('выбранная база','DATABASE()',0,'sweep'),'Редактор отправляет команды серверу.'],
 'create-types':()=>['У каждого значения свой тип',row('00127','VARCHAR',0,'sweep')+row('400.50','DECIMAL',1,'sweep')+row('2026-12-20','DATE',2,'sweep')+row('целый номер','INT',3,'sweep'),'Код с нулями не превращаем в число.'],
 'primary-keys':()=>['PRIMARY KEY',flow([7,11,14])+row('новая запись · 11','×',0,'danger blink')+row('новая запись · 20','✓',1,'mint'),'Номер записи известен и не повторяется.'],
 'unique-values':()=>['UNIQUE / NOT NULL',row('код A10','✓',0,'mint')+row('ещё один A10','×',1,'danger blink')+row('NULL и NULL','✓',2,'sweep'),'Неизвестные коды не равны известному повтору.'],
 'foreign-keys':()=>['FOREIGN KEY',tiles(['показ 1','показ 2'])+'<span class="arrow packet">↑</span>'+row('бронь → показ 1','✓',0,'mint')+row('бронь → показ 900','×',1,'danger blink'),'Ссылка ведёт к существующей записи.'],
 'required-checks':()=>['NOT NULL + CHECK',row('price = 0','✓',0,'mint')+row('price = −5','×',1,'danger blink')+row('qty = 0','×',2,'danger')+row('price = NULL','×',3,'dashed'),'Правило цены и правило количества отдельные.'],
 'alter-table':()=>['ALTER TABLE',row('id · title','1 · Комета',0,'sweep')+row('новый столбец','age_limit',1,'reveal')+row('у прежней строки','NULL',2,'mint'),'Старые данные остаются на месте.'],
 'schema-design':()=>['Один факт в своём месте',flow(['гость','бронь','показ'])+row('имя','у гостя',0,'sweep')+row('количество','у брони',1,'sweep')+row('цена покупки','у билета',2,'mint'),'Текущая цена и цена покупки не одно и то же.'],
 'insert-rows':()=>['INSERT INTO',tiles([1,2,3])+row('новый показ','90',0,'mint packet')+row('прежние строки','сохранены',1,'sweep'),'Список полей задаёт порядок значений.'],
 rollback:()=>['START → UPDATE → ROLLBACK',cycle([20,18,20])+row('места до и после','20 → 20',0,'mint')+'<div class="stepbar"><i></i></div>','Откат возвращает незавершённое изменение.'],
 'update-safely':()=>['UPDATE ... WHERE id = 1',row('показ 1','20 → 25',0,'mint sweep')+row('показ 2','0',1,'dim')+row('показ 3','8',2,'dim'),'Меняется выбранная запись.'],
 'delete-safely':()=>['DELETE / status = cancelled',row('бронь 10 · new','✓',0,'mint')+row('бронь 11 · paid','✓',1,'mint')+row('бронь 12 · cancelled','×',2,'danger blink'),'Сохраняем тех, кто не входит в отбор.'],
 'change-audit':()=>['До → изменение → после',row('нужные ключи','проверены',0,'sweep')+row('оплаченные брони','сохранены',1,'mint')+row('количество и состав','сверены',2,'sweep'),'Один COUNT не доказывает сохранность.'],
 upsert:()=>['Состояние или изменение',lanes('<div class="lane-label">balance = incoming</div>'+cycle([1000,100,100]),'<div class="lane-label">balance + incoming</div>'+cycle([1000,1100,1200])),'Повтор доставки даёт разный результат.'],
 'csv-import':()=>['Сырой файл → проверка',row('500.00','✓',0,'mint')+row('oops','×',1,'danger blink')+row('название с пробелами','TRIM',2,'sweep')+row('исходная строка','сохранена',3,'mint'),'Не превращаем ошибку цены в бесплатный билет.'],
 'application-transaction':()=>['Два изменения вместе',lanes('<div class="lane-label">счёт 1</div>'+cycle([1000,900,900]),'<div class="lane-label">счёт 2</div>'+cycle([200,300,300]))+row('сумма','1200',0,'mint'),'Оба изменения получают общий результат.'],
 'transaction-errors':()=>['Ошибка команды ≠ полный откат',row('первый UPDATE','900 · ещё не COMMIT',0,'sweep')+row('повторный ключ','ошибка',1,'danger blink')+row('ROLLBACK всей операции','1000',2,'mint'),'Ошибка INSERT не отменяет всё сама.'],
 'concurrent-writes':()=>['Одно место · два покупателя',lanes('<div class="lane-label">A</div>'+tile('1 → 0',0,'good'),'<div class="lane-label">B</div>'+tile('0 → стоп',1,'bad'))+row('условие изменения','seats ≥ 1',0,'sweep'),'Проверка остатка входит в UPDATE.'],
 isolation:()=>['Чужой COMMIT между чтениями',lanes('<div class="lane-label">READ COMMITTED</div>'+cycle([1000,1000,1100]),'<div class="lane-label">REPEATABLE READ</div>'+cycle([1000,1000,1000])),'Здесь сравниваются обычные SELECT.'],
 'row-locks':()=>['SELECT ... FOR UPDATE',row('A заняло запись','●',0,'sweep')+row('UPDATE из B','ожидает',1,'dashed blink')+row('COMMIT из A','продолжение B',2,'mint'),'Обычное версионное чтение не обязано ждать.'],
 deadlocks:()=>['A ждёт B · B ждёт A','<div class="ring"></div>'+row('InnoDB разрывает цикл','откат жертвы',0,'danger'),'Повторяют целую операцию, не хвост запроса.'],
 'explain-first':()=>['EXPLAIN',flow(['доступ','отбор','вывод'])+row('key','выбранный путь',0,'sweep')+row('rows','оценка строк',1,'sweep'),'Обычный план ещё не секундомер.'],
 'access-paths':()=>['Полный проход / диапазон',dots(false)+row('ALL или index','не одна строка',0,'sweep'),'Слово index не гарантирует маленькую работу.'],
 'first-index':()=>['Индекс → подходящие записи',dots(true)+row('дополнительный путь','CREATE INDEX',0,'mint'),'Запись тоже обслуживает этот индекс.'],
 'composite-index':()=>['status → starts_at','<div class="tree">'+tiles(['open','closed'])+row('внутри open','10.12 · 11.12',0,'sweep')+row('внутри closed','01.11',1,'dim')+'</div>','Первое поле задаёт организацию ключа.'],
 'index-limits':()=>['Начало включено · конец исключён',flow(['10.12 00:00','11.12 00:00'])+row('нижняя граница','≥',0,'mint')+row('верхняя граница','<',1,'sweep'),'Следующая полночь не входит в день.'],
 'optimizer-statistics':()=>['Ожидание / наблюдение',row('оценка строк','10',0,'sweep')+row('наблюдалось','4000',1,'danger')+row('отношение','400',2,'sweep'),'Проверяем причину расхождения.'],
 'explain-analyze':()=>['EXPLAIN ANALYZE',tiles(['3 строки','100 проходов'])+'<span class="arrow">↓</span>'+'<div class="big">≈ 300</div>'+row('операция','выполняется',0,'mint'),'Маленький шаг может повторяться много раз.'],
 measurements:()=>['Одинаковые условия запуска',bars([15,14,4,6]),'Прогретые запуски до и после, не один рекорд.']
};
try{
 const response=await fetch('models.json?v='+encodeURIComponent(params.get('v')||'sql20-v1'));if(!response.ok)throw Error('models');const models=await response.json(),model=models[key];if(!model||!cases[key])throw Error('lesson');document.title=model.title;
 const [expression,picture,caption]=cases[key]();document.querySelector('#expression').textContent=expression;document.querySelector('#picture').innerHTML=picture;document.querySelector('#caption').textContent=caption;
 if(view==='lab'){
  document.querySelector('.lab').hidden=false;const select=document.querySelector('#query'),dataset=document.querySelector('#dataset');select.innerHTML=model.examples.map((x,i)=>'<option value="'+i+'">'+(model.labels?.[i]||'Запрос '+(i+1))+'</option>').join('');
  const render=()=>{const example=model.examples[Number(select.value)],i=Math.min(Number(dataset.value),example.results.length-1),result=example.results[i];document.querySelector('#sql').textContent=example.query;document.querySelector('#result').innerHTML=[result,...result.following||[]].map(result=>'<table><thead><tr>'+result.columns.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+result.rows.map((r,i)=>'<tr style="--i:'+i+'">'+r.map(v=>'<td'+(v===null?' class="null"':'')+'>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(!result.rows.length?'<div class="empty">Нет строк</div>':'')).join('');dataset.closest('label').hidden=example.results.length<2||example.results.every(x=>JSON.stringify(x)===JSON.stringify(example.results[0]));};
  select.addEventListener('change',render);dataset.addEventListener('change',render);render();
 }
 let visible=true;const pause=()=>document.documentElement.toggleAttribute('data-paused',!visible||document.hidden);new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;pause();}).observe(document.body);document.addEventListener('visibilitychange',pause);document.documentElement.dataset.ready='true';
}catch(e){document.querySelector('.error').hidden=false;document.documentElement.dataset.error='true';console.error(e);}
