import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {examples,folder,base,version} from '../../courses/135466-html-css-js/examples/catalog/index.mjs';
import {heightFor} from '../go-pro-max-introduction/config.mjs';
import {dir} from './stepik.mjs';
import {corrections} from './corrections.mjs';
import {cleanCaptions,restoreCaptions} from './captions.mjs';
export const hash=text=>createHash('sha256').update(text).digest('hex');
export const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function oldRanges(text){
  const marker='<div style="margin:24px 0;padding:20px;border:1px solid #d2d2d7;background:#fbfbfd;">',ranges=[];
  for(let at=text.indexOf(marker);at>=0;at=text.indexOf(marker,ranges.at(-1).end)){
    const tags=/<\/?div\b[^>]*>/gi;tags.lastIndex=at;let depth=0,end;
    for(let tag;(tag=tags.exec(text));){depth+=tag[0].startsWith('</')?-1:1;if(depth===0){end=tags.lastIndex;break;}}
    assert.ok(end,'Unclosed old example');assert.match(text.slice(at,end),/<strong>Пример \d+ · /);ranges.push({start:at,end});
  }
  return ranges;
}
export function transform(text,step,iframe){
  const old=oldRanges(text),existing=[...text.matchAll(/<div style="margin:24px 0;">\s*<iframe\b[\s\S]*?<\/iframe>\s*<\/div>/g)].filter(m=>m[0].includes('/'+folder+'/pages/'+step+'.html'));
  assert.ok(existing.length<=1);assert.ok(!(old.length&&existing.length),'Mixed generations of examples '+step);
  const ranges=old.length?old:existing.map(m=>({start:m.index,end:m.index+m[0].length}));let result='',at=0;
  for(const [index,range] of ranges.entries()){result+=text.slice(at,range.start)+(index===0?iframe:'');at=range.end;}
  result+=text.slice(at);
  if(!ranges.length){const footer=result.lastIndexOf('<p style="text-align:right;">');result=footer<0?result+iframe:result.slice(0,footer)+iframe+result.slice(footer);}
  const applied=[];
  for(const [before,after] of corrections[step]||[]){if(!result.includes(before)){assert.ok(result.includes(after),'Missing correction '+step+' '+before);continue;}result=result.replace(before,after);applied.push({before,after});}
  const captions=cleanCaptions(result);
  // Reconstruct the original native material exactly, with only recorded corrections undone.
  let preserved=restoreCaptions(captions.text,captions.edits).replace(iframe,'');
  for(const {before,after} of [...applied].reverse())preserved=preserved.replace(after,before);
  const native=ranges.reduceRight((body,range)=>body.slice(0,range.start)+body.slice(range.end),text);
  assert.equal(preserved.trim(),native.trim(),'Native theory was changed outside approved corrections '+step);
  return {text:captions.text,oldExamples:old.length,corrections:applied,captions:captions.edits,nativeHash:hash(native)};
}
const snapshot=JSON.parse(await readFile(dir+'/release-before.json','utf8'));
assert.equal(new Set(examples.map(x=>x.step)).size,examples.length);
const previousLayout=await readFile(folder+'/layout.json','utf8').then(JSON.parse).catch(()=>({}));
const heights=await readFile(dir+'/heights.json','utf8').then(JSON.parse).catch(()=>previousLayout.heights||null);
const layout=await readFile(dir+'/layout.json','utf8').then(JSON.parse).catch(()=>previousLayout.previews||{});
const template=await readFile(folder+'/onclick/demo.html','utf8');
await mkdir(folder+'/pages',{recursive:true});await mkdir(folder+'/data',{recursive:true});await mkdir(dir+'/previews',{recursive:true,mode:0o700});
const plan=[],manifest=[];
for(const item of examples){
  const original=snapshot.sources.find(x=>x.id===item.step);assert.ok(original,'Unknown step '+item.step);assert.equal(original.block.name,'text');
  const lesson=snapshot.lessons.find(x=>x.id===original.lesson),unit=snapshot.units.find(x=>x.lesson===original.lesson),section=snapshot.sections.find(x=>x.units.includes(unit.id));
  const publicConfig={...item,...layout[item.step],variants:item.variants.map(({expectLogs,...v})=>v)};
  await writeFile(folder+'/data/'+item.step+'.js','window.INTERACTIVE_EXAMPLE='+JSON.stringify(publicConfig)+';\n');
  const html=template.replace('onclick · Интерактивный пример',escape(item.title)+' · Пример').replace('<h1>Обработчик <code>onclick</code></h1>','<h1>'+escape(item.title)+'</h1>').replace('01 / 03','01 / '+String(item.variants.length).padStart(2,'0')).replace('>Код запущен</span>','>Запускаем…</span>').replace('href="demo.css"','href="../runtime/playground.css?v='+version+'"').replace('src="example.js"','src="../data/'+item.step+'.js?v='+version+'"').replace('src="demo.js"','src="../runtime/playground.js?v='+version+'"').replace('aria-label="Примеры onclick"','aria-label="Варианты примера"');
  await writeFile(folder+'/pages/'+item.step+'.html',html);
  const samples=heights?.[item.step]||[{width:288,height:1050},{width:768,height:1050},{width:769,height:1050},{width:1366,height:600}];
  const src=base+folder+'/pages/'+item.step+'.html?v='+version;
  const iframe='<div style="margin:24px 0;"><iframe src="'+src.replaceAll('&','&amp;')+'" width="100%" height="'+Math.max(...samples.map(x=>x.height))+'" scrolling="no" style="border:0;width:100%;height:'+heightFor(samples)+';background:#fff;"></iframe></div>';
  const change=transform(original.block.text,item.step,iframe);
  plan.push({step:item.step,lesson:original.lesson,position:original.position,beforeHash:hash(original.block.text),...change});
  manifest.push({step:item.step,title:item.title,module:section.position,lesson:lesson.title,position:original.position,variants:item.variants.length,page:'pages/'+item.step+'.html'});
  const local=change.text.replaceAll(base,'/');
  await writeFile(dir+'/previews/'+item.step+'.html','<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>'+escape(item.title)+'</title><style>body{margin:0;font:18px/1.6 Arial,sans-serif;color:#30384b}main{max-width:1022px;margin:auto;padding:24px 16px}img{max-width:100%}pre{white-space:pre-wrap;overflow-wrap:anywhere}iframe{max-width:100%}</style><main>'+local+'</main><script>addEventListener("message",event=>{for(const frame of document.querySelectorAll("iframe"))if(event.source===frame.contentWindow&&event.data?.channel==="html-css-js-widget-height")frame.style.height=event.data.height+"px";});</script></html>',{mode:0o600});
}
for(const source of snapshot.sources)if(oldRanges(source.block.text||'').length)assert.ok(plan.some(x=>x.step===source.id),'Old example left out '+source.id);
await writeFile(folder+'/manifest.json',JSON.stringify({version,examples:manifest},null,2)+'\n');
if(heights)await writeFile(folder+'/layout.json',JSON.stringify({previews:layout,heights},null,2)+'\n');
await writeFile(dir+'/plan.json',JSON.stringify({version,steps:plan},null,2),{mode:0o600});
const links=manifest.map(x=>'<li><a href="/preview/'+x.step+'">'+x.module+'. '+escape(x.lesson)+' · '+escape(x.title)+'</a> <small>'+x.variants+'</small></li>').join('\n');
await writeFile(dir+'/previews/index.html','<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Примеры HTML CSS JS</title><style>body{font:16px/1.6 system-ui;max-width:960px;margin:32px auto;padding:0 20px;color:#30384b}a{color:#6855a4}li{margin:10px 0}small{color:#9299ab}</style><h1>Примеры курса</h1><p>'+manifest.length+' шагов, '+examples.reduce((n,x)=>n+x.variants.length,0)+' вариантов. Теория и задания сохранены.</p><ul>'+links+'</ul></html>',{mode:0o600});
console.log(JSON.stringify({steps:plan.length,variants:examples.reduce((n,x)=>n+x.variants.length,0),replacedBlocks:plan.reduce((n,x)=>n+x.oldExamples,0),nativePreserved:true,measured:!!heights}));
