import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {cleanCaptions,restoreCaptions,captionRelease} from './captions.mjs';
export const captionDir='.local-publication/html-css-js-captions-20261207';
const snapshot=JSON.parse(await readFile(captionDir+'/before.json','utf8'));
const plan=[];
const elements=(text,pattern)=>[...text.matchAll(pattern)].map(m=>m[0]);
for(const source of snapshot.sources){
  if(source.block.name!=='text')continue;
  const change=cleanCaptions(source.block.text);
  assert.equal(restoreCaptions(change.text,change.edits),source.block.text,'Other material changed '+source.id);
  assert.equal(cleanCaptions(change.text).text,change.text,'Cleanup is not idempotent '+source.id);
  for(const pattern of [/<pre\b[\s\S]*?<\/pre>/gi,/<iframe\b[\s\S]*?<\/iframe>/gi,/<a\b[\s\S]*?<\/a>/gi,/<table\b[\s\S]*?<\/table>/gi,/<video\b[\s\S]*?<\/video>/gi])assert.deepEqual(elements(change.text,pattern),elements(source.block.text,pattern),'Code or media changed '+source.id);
  if(change.edits.length)plan.push({step:source.id,lesson:source.lesson,position:source.position,...change});
}
// Explanations, visible examples in prose and assets unrelated to captions must stay.
for(const html of ['<p>Например, измените цвет.</p>','<p>В этом примере кнопка меняет цвет.</p>','<h2>01. Сначала разберите пример</h2>','<pre><code>const example = "Пример:";</code></pre>','<p>Пример: <img src="important.png"></p>','<p>Примеры блочных элементов: div и p.</p>'])assert.equal(cleanCaptions(html).text,html);
assert.equal(cleanCaptions('<p><strong>Пример:</strong></p>').text,'');
assert.equal(cleanCaptions('<p>В этом <strong>примере</strong>:</p>').text,'');
assert.equal(cleanCaptions('<h3>Пример 2: Поле ввода</h3>').text,'<h3>Поле ввода</h3>');
const screenshotStep=plan.find(x=>x.step===3800939);assert.equal(screenshotStep.edits.length,5);
assert.ok(!/Пример создания якоря|Пример ссылки на скачивание|В этом <strong>примере<\/strong>:/.test(screenshotStep.text));
await mkdir(captionDir,{recursive:true,mode:0o700});
await writeFile(captionDir+'/plan.json',JSON.stringify({version:captionRelease,steps:plan},null,2),{mode:0o600});
const report={course:135466,reviewedSteps:snapshot.sources.length,changedSteps:plan.length,removed:plan.flatMap(x=>x.edits).filter(x=>!x.after).length,renamed:plan.flatMap(x=>x.edits).filter(x=>x.after).length,otherMaterialPreserved:true,stepikWrites:0};
await writeFile(captionDir+'/checks.json',JSON.stringify(report,null,2),{mode:0o600});console.log(JSON.stringify(report));
