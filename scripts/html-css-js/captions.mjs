// Remove redundant caption rows, not occurrences of «пример» in explanations or code.
// Semantic headings keep their topic; only the label and its decorative Test icon go away.
export const captionRelease='html-captions-20261207-1';
const plain=html=>html.replace(/<[^>]*>/g,' ').replace(/&nbsp;|\s+/g,' ').trim();
const titles=new Map([
  ['Примеры атрибутов','Атрибуты'],
  ['Пример CSS:','CSS'],
  ['Пример HTML:','HTML'],
  ['Пример работы с DOM','Работа с DOM'],
  ['Примеры использования объектов BOM','Объекты BOM'],
  ['Пример использования атрибута onclick','Атрибут <code>onclick</code>'],
  ['Примеры использования this в обработчике события','<code>this</code> в обработчике события'],
  ["Пример реализации Drag'n'Drop",'Перетаскивание элемента'],
  ["Пример Drag'n'Drop №2",'Изменение порядка задач'],
  ["Пример Drag'n'Drop №3",'Перенос между списками'],
  ['Пример: Форма редактирования профиля с фокусировкой и потерей фокуса','Редактирование профиля'],
  ['Пример использования события submit','Отправка формы'],
  ['Примеры явного преобразования типов данных:','Явное преобразование типов данных'],
  ['Примеры неявного преобразования типов данных:','Неявное преобразование типов данных'],
  ['Пример использования (В массиве нужно оставить только чётные числа):','Оставим в массиве только чётные числа.'],
  ['Пример 1: Получение типа события, на котором оно произошло','Тип события'],
  ['Пример 2: Получение типа элемента, на которым произошло событие','Целевой элемент'],
]);
const generic=new Set(['ПРИМЕР КОДА','Пример','Пример использования','Рассмотрим пример:','Разберем на примере :','Разберём на примере :','Давайте разберём пример :','Давайте разберем пример :']);
const icon=/<img\b[^>]*>/gi;
const isCaptionIcon=tag=>/8e0ef66b-5f45-49a0-affa-86a7d26e9e71|name="Test\.png"/.test(tag);
function trim(html){return html.replace(/<strong>(?:\s|&nbsp;)*<\/strong>/g,'').replace(/^(?:\s|&nbsp;)+|(?:\s|&nbsp;)+$/g,'');}
export function cleanCaptions(text){
  const edits=[];let delta=0;
  const result=text.replace(/<(p|h[1-6])\b([^>]*)>([\s\S]*?)<\/\1>/g,(before,tag,attrs,inner,offset)=>{
    const label=plain(inner);
    if(!/^(?:Пример(?:ы)?(?:\s|:|$)|В этом примере\s*:|Визуальные примеры|Разбер[её]м на примере|Давайте разбер[её]м пример|Рассмотрим пример\s*:|Код примера|Яркий пример)/i.test(label))return before;
    // A caption cannot own an image other than its known, redundant checklist icon.
    if([...inner.matchAll(icon)].some(m=>!isCaptionIcon(m[0]))||/<(?:a|pre|iframe|table|video)\b/i.test(inner))return before;
    let replacement;
    if(titles.has(label))replacement='<'+tag+attrs+'>'+titles.get(label)+'</'+tag+'>';
    else if(/^Пример\s+\d+\s*:/i.test(label)){
      const topic=trim(inner.replace(icon,'').replace(/Пример(?:\s|&nbsp;)+\d+(?:\s|&nbsp;)*:/i,''));
      replacement=plain(topic)?'<'+tag+attrs+'>'+(tag==='p'&&!/^<strong>[\s\S]*<\/strong>$/.test(topic)?'<strong>'+topic+'</strong>':topic)+'</'+tag+'>':'';
    }else if(generic.has(label)||/^В этом примере\s*:$/i.test(label)||(/^p$/.test(tag)&&label.length<220&&/:$/.test(label)))replacement='';
    else return before;
    if(replacement!==before){edits.push({before,after:replacement,label,afterStart:offset+delta});delta+=replacement.length-before.length;}
    return replacement;
  });
  return {text:result,edits};
}
export function restoreCaptions(text,edits){
  let result=text;
  for(const edit of [...edits].reverse()){
    if(result.slice(edit.afterStart,edit.afterStart+edit.after.length)!==edit.after)throw Error('Caption restoration mismatch');
    result=result.slice(0,edit.afterStart)+edit.before+result.slice(edit.afterStart+edit.after.length);
  }
  return result;
}
