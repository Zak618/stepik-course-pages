import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fields,sections,overlap,sceneHeights,version} from '../../courses/308151-vue-pro/promo/content.mjs';
import {scenes} from '../../courses/308151-vue-pro/promo/art.mjs';
export const folder='courses/308151-vue-pro/promo';
export const base='https://zak618.github.io/stepik-course-pages/';
export const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const p=text=>`<p style="margin:12px 0 18px;font-size:17px;color:#4f655d;">${escape(text)}</p>`;
const paragraphs=list=>list.map(p).join('\n');
const scene=(name,local=false)=>`<iframe src="${local?'./':base+folder+'/'}scenes/${name}.html?v=${version}" width="100%" height="${sceneHeights[name]}" style="width:100%;height:${sceneHeights[name]}px;border:0;" title="${escape(scenes[name].title)}" loading="lazy"></iframe>`;
export function description(local=false){return sections.map((section,i)=>`${section.label?`<p style="margin:12px 0;color:#278663;font-size:15px;">${escape(section.label)}</p>`:''}<h2 style="font-size:${i===0?32:25}px;color:#253d36;margin:${i===0?'12px 0 18px':'32px 0 16px'};">${escape(section.heading)}</h2>\n${section.scene?scene(section.scene,local):''}\n${paragraphs(section.paragraphs)}${section.note?p(section.note):''}`).join('\n')+p(overlap);}
export function courseFields(){return {...fields,target_audience:paragraphs(fields.target_audience),requirements:paragraphs(fields.requirements),learning_format:paragraphs(fields.learning_format),description:description()};}
export const publicFiles=['index.html','preview.css','course-fields.json','scenes.css','scenes.js',...Object.keys(scenes).map(n=>'scenes/'+n+'.html')];
if(process.argv[1]?.endsWith('/build.mjs')){
  assert.ok(fields.summary.length<=300);assert.equal(Object.keys(courseFields()).length,8);
  assert.ok(!/[—]|На связи|локалхост|спокойн/i.test(sections.map(s=>s.paragraphs.join(' ')).join(' ')));
  await mkdir(folder+'/scenes',{recursive:true});
  for(const [name,art] of Object.entries(scenes))await writeFile(folder+'/scenes/'+name+'.html',`<!doctype html><html lang="ru" data-paused><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(art.title)}</title><link rel="stylesheet" href="../scenes.css?v=${version}"><script src="../scenes.js?v=${version}" defer></script></head><body><main class="${name}" aria-label="${escape(art.title)}">${art.body}</main></body></html>\n`);
  await writeFile(folder+'/course-fields.json',JSON.stringify(courseFields(),null,2)+'\n');
  await writeFile(folder+'/index.html',`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vue (pro) · Описание курса</title><link rel="stylesheet" href="preview.css"></head><body><header><a href="https://stepik.org/course/308151/promo">Vue (pro)</a><span>Описание курса · локальный просмотр</span></header><div class="page"><main><section class="skills"><h2>Чему вы научитесь</h2><ul>${fields.acquired_skills.map(s=>`<li>${escape(s)}</li>`).join('')}</ul></section><article class="description"><div class="stepik-heading">О курсе</div>${description(true)}</article>${[['Для кого этот курс',fields.target_audience],['Начальные требования',fields.requirements],['Как проходит обучение',fields.learning_format],['Что вы получите',fields.acquired_assets]].map(([title,list])=>`<section class="native-field"><h2>${title}</h2>${paragraphs(list)}</section>`).join('')}</main><aside class="sidebar"><div class="sidebar-card"><h2>Vue (pro)</h2><p>${escape(fields.summary)}</p><div class="facts"><span>13 модулей</span><span>72 урока</span></div><p>${escape(fields.workload)}</p><a href="https://stepik.org/course/308151/syllabus">Программа курса ↗</a></div></aside></div></body></html>\n`);
  console.log(JSON.stringify({fields:8,scenes:4,buttons:0,version}));
}
