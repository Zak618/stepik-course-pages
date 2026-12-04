// Scoped local builder. Does not call Stepik or publish files.
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {intro, finale} from '../../courses/308151-vue-pro/content.mjs';
import {widgets} from '../../courses/308151-vue-pro/widgets/markup.mjs';
import {heightFor} from '../go-pro-max-introduction/config.mjs';
const root = 'courses/308151-vue-pro';
const privateDir = '.local-publication/vue-pro-draft-20261204';
const snapshot = JSON.parse(await readFile(privateDir + '/snapshot.json', 'utf8'));
assert.equal(snapshot.course.id, 308151);
assert.equal(snapshot.sections.length, 12);
const e = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const heights = {welcome:540,assembly:480, telegram:214, journey:390, api:180, map:840, recommendations:850};
const version = 'vue-pro-20261204-3';
let layout;
try {layout = JSON.parse(await readFile(privateDir + '/layout.json','utf8'));} catch (error) {if (error.code !== 'ENOENT') throw error;}
const prefix = 'https://zak618.github.io/stepik-course-pages/';
function text(block, base) {
  if (block.lead) return `<h2 style="font-size:28px;color:#254638;margin:0 0 22px;">${e(block.lead)}</h2>`;
  if (block.p) return `<p style="font-size:18px;color:#344c42;margin:0 0 22px;">${e(block.p)}</p>`;
  if (block.note) return `<div style="border:1px solid #d9ebe1;background-color:#f7fbf8;padding:17px 20px;margin:25px 0;"><p style="font-size:16px;color:#506b5c;margin:0;">${e(block.note)}</p></div>`;
  if (block.widget || block.recommendations) {
    const name = block.widget || 'recommendations';
    const samples = layout?.frames[name];
    const height = samples ? Math.max(...samples.map(s => s.height)) : heights[name];
    const dynamic = samples ? `height:${heightFor(samples)};` : '';
    return `<iframe title="${e({welcome:'Добро пожаловать на Vue (pro)',assembly:'Сборка Vue-приложения',telegram:'Telegram',journey:'Путь проекта',api:'Путь запроса',map:'Карта курсов',recommendations:'Курсы для продолжения'}[name])}" src="${base}${root}/widgets/${name}.html?v=${version}" width="100%" height="${height}" scrolling="no" style="width:100%;border:0;${dynamic}margin:0 0 22px;"></iframe>`;
  }
  if (block.link) return `<p style="font-size:17px;margin:0 0 25px;text-align:center;"><a href="${e(block.link.href)}" target="_blank" rel="noopener noreferrer" style="color:#257857;">${e(block.link.text)}</a></p>`;
  if (block.items) return block.items.map(([label, body], i) => `<table style="width:100%;border:0;margin:0 0 18px;"><tbody><tr><td style="width:36px;padding:0 12px 0 0;border:0;color:#4b9b73;font-size:15px;">${String(i + 1).padStart(2,'0')}</td><td style="border:0;padding:0;"><p style="font-size:18px;color:#294b3b;margin:0 0 7px;"><strong>${e(label)}</strong></p><p style="font-size:17px;color:#5b7065;margin:0 0 15px;">${e(body)}</p></td></tr></tbody></table>`).join('');
  if (block.code) return `<pre style="background-color:#f4f8f5;padding:17px;color:#28664c;border:1px solid #deebe2;margin:0 0 22px;"><code>${e(block.code)}</code></pre>`;
  if (block.downloads) return `<p style="font-size:17px;margin:0 0 18px;"><a href="https://vladdt1.github.io/stepik-course-pages/courses/308151-vue-pro/downloads/vue-only-vue-pro-main-starter.zip" style="color:#257857;">Скачать основной проект ↗</a></p><p style="font-size:17px;margin:0 0 26px;"><a href="https://vladdt1.github.io/stepik-course-pages/courses/308151-vue-pro/downloads/vue-only-vue-pro-workshop-starter.zip" style="color:#257857;">Скачать JavaScript-мастерскую ↗</a></p>`;
  if (block.detail) return `<details style="margin:22px 0;padding:15px;border:1px solid #e1eae4;"><summary style="font-size:16px;color:#41674e;">${e(block.detail.title)}</summary><p style="font-size:16px;color:#536c5c;margin:15px 0 0;">${e(block.detail.text)}</p></details>`;
  throw Error('Unknown block');
}
const links = {introduction:'Введение',finale:'Что дальше'};
const groups = [{id:'introduction',directory:'introduction',pages:intro},{id:'finale',directory:'modules/13-next',pages:finale}];
const manifest = {course:308151,title:snapshot.course.title,modules:snapshot.sections.map(section => ({position:section.position,title:section.title})),groups:[],stepikWrites:0};
const draft = {course:308151,readAccount:snapshot.account,owner:snapshot.course.owner,version,status:'approved-for-publication',stepikWrites:0,introduction:[],finalModule:{position:13,title:'Что дальше',lesson:'Подводим итоги',steps:[]}};
for (const group of groups) {
  await mkdir(root + '/' + group.directory, {recursive:true});
  const pages = [];
  for (const [index,page] of group.pages.entries()) {
    const url = '/' + root + '/' + group.directory + '/' + page.slug + '.html';
    pages.push({slug:page.slug,title:page.title,url,type:page.type || 'text'});
    const nav = groups.map(g => `<a href="/${root}/${g.directory}/${g.pages[0].slug}.html"${group.id === g.id ? ' aria-current="page"' : ''}>${links[g.id]}</a>`).join('');
    const tabs = group.pages.map((p,i) => `<a href="/${root}/${group.directory}/${p.slug}.html"${p === page ? ' aria-current="step"' : ''}><span>${i + 1}</span>${e(p.title)}</a>`).join('');
    const feedback = page.type === 'free-answer' ? '<div class="feedback"><label for="feedback">Ваш ответ</label><textarea id="feedback" rows="6" placeholder="Что понравилось? Что хотелось бы улучшить?"></textarea><small>Локальный макет поля Stepik. Ответ не отправляется.</small></div>' : '';
    const next = group.pages[index + 1];
    const sectionTitles = [...snapshot.sections.map(s => s.title), 'Что дальше'];
    const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="/${root}/preview.css"><script defer src="/${root}/preview.js"></script><title>${e(page.title)} · Vue (pro)</title></head><body><header class="author-bar"><a class="brand" href="/">Vue <span>(pro)</span></a><nav>${nav}</nav><span class="draft-badge">Локальный черновик</span></header><div class="preview-layout"><aside class="sidebar"><p class="sidebar-title">Программа курса</p>${sectionTitles.map((title,i) => `<div class="module${(group.id === 'introduction' && i === 0) || (group.id === 'finale' && i === 12) ? ' selected' : ''}"><span>${i + 1}</span><b>${e(title)}</b></div>`).join('')}<p class="sidebar-note">Основные уроки без изменений</p></aside><main class="preview-main"><div class="lesson-heading"><span>${group.id === 'introduction' ? '1.1 Как проходить курс' : '13.1 Подводим итоги'}</span><span>${index + 1} из ${group.pages.length}</span></div><nav class="step-tabs" aria-label="Шаги урока">${tabs}</nav><article class="native-content" data-step="${page.slug}">${page.blocks.map(b => text(b,'/')).join('')}${feedback}</article><footer class="step-footer">${index ? `<a href="/${root}/${group.directory}/${group.pages[index - 1].slug}.html">Назад</a>` : '<span></span>'}${next ? `<a class="next" href="/${root}/${group.directory}/${next.slug}.html">Следующий шаг <span aria-hidden="true">→</span></a>` : '<span class="last-step">Последний шаг раздела</span>'}</footer></main></div></body></html>`;
    await writeFile(root + '/' + group.directory + '/' + page.slug + '.html',html);
    const item = {position:index + 1,slug:page.slug,title:page.title,type:page.type || 'text',cost:0,text:page.blocks.map(b => text(b,prefix)).join('')};
    (group.id === 'introduction' ? draft.introduction : draft.finalModule.steps).push(item);
  }
  manifest.groups.push({id:group.id,title:links[group.id],pages});
}
for (const [name,body] of Object.entries(widgets)) await writeFile(root + '/widgets/' + name + '.html',`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="widgets.css?v=${version}"><script defer src="widgets.js?v=${version}"></script><title>${e(name)} · Vue (pro)</title></head><body>${body}</body></html>`);
let welcome = await readFile('shared/course-introductions/templates/welcome.html','utf8');
welcome = welcome.replace('<head>','<head><base href="../../../">')
  .replaceAll('assets/go-mini-embed.js','shared/course-introductions/embedded.js')
  .replaceAll('assets/go-mini-embed.css','shared/course-introductions/embedded.css')
  .replaceAll('Go-шечка (mini)','Vue (pro)')
  .replaceAll('На связи команда WEB HACKER.','')
  .replace(/<p class="byline">[\s\S]*?<\/p>/,'')
  .replace(/<p class="course-name">[\s\S]*?<\/p>/,'<p class="course-name">Vue <small>(pro)</small></p>')
  .replace(/<p class="course-copy">[\s\S]*?<\/p>/,'<p class="course-copy">Привет! На курсе изучим Vue 3, соберём приложение доставки и опубликуем его. Будем писать компоненты, работать с формами и запросами, проверять код тестами. Рады, что вы с нами!</p>');
// Preserve the common welcome, but let its intrinsic content determine frame height.
welcome = welcome.replace('</head>','<style>body{min-width:0!important}.embedded body:not([data-page])>.page{height:auto;min-height:0}.embedded .hero{height:auto;min-height:0;padding:32px 20px}.intro{animation-name:none!important;opacity:1!important}.embedded .intro h1{font-size:clamp(34px,6.4vw,70px)}.embedded .course-name{font-size:clamp(34px,6.4vw,70px)}</style></head>');
await writeFile(root + '/widgets/welcome.html',welcome.replace(/^[\t ]+$/gm,''));
const recommendations = [
  {id:305734,tag:'Серверная разработка',text:'Хотите написать не только интерфейс, но и сервер? В Go-шечке Pro MAX есть Go, PostgreSQL и работа над сервисом доставки целиком.',note:'Часть Vue, Git и Docker будет знакома. Сначала сравните программу с уже пройденными темами.'},
  {id:200517,tag:'Интерфейсы на React',text:'В React (pro) будете делать интерфейсы на React. Можно сравнить работу компонентов и состояния с тем, что вы изучили во Vue.',note:'Это отдельное направление, а не обязательное продолжение Vue. Перед покупкой посмотрите программу и требования.'},
];
const cards = recommendations.map(item => {
  const course = snapshot.recommendations.find(c => c.id === item.id);
  assert.ok(course?.is_public);
  return `<article class="recommendation"><div class="recommendation-top"><img src="../../../assets/course-covers/${item.id}.png" alt="" width="64" height="64"><div><small>${e(item.tag)}</small><h2>${e(course.title)}</h2></div></div><p>${e(item.text)}</p><p class="overlap">${e(item.note)}</p><a href="https://stepik.org/a/${item.id}" target="_blank" rel="noopener noreferrer">Посмотреть программу ↗</a></article>`;
}).join('');
await writeFile(root + '/widgets/recommendations.html',`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="recommendations.css?v=${version}"><link rel="icon" href="data:,"><title>Продолжение после Vue</title></head><body><main>${cards}</main></body></html>`);
let map = await readFile('shared/course-introductions/templates/map.html','utf8');
map = map.replace('<head>','<head><base href="../../../">');
map = map.replaceAll('assets/go-mini-intro.css','shared/course-introductions/base.css').replaceAll('assets/go-mini-embed.css','shared/course-introductions/embedded.css').replaceAll('assets/go-mini-embed.js','shared/course-introductions/embedded.js').replaceAll('assets/go-mini-intro.js','shared/course-introductions/interactions.js');
map = map.replace('<script defer src="shared/course-introductions/interactions.js', '<script defer src="courses/308151-vue-pro/widgets/map-extension.js"></script><script defer src="shared/course-introductions/interactions.js');
map = map.replace('</head>','<style>body{min-width:0!important}.embedded .page-head h1{font-size:30px}.roadmap-page h1{font-size:30px}.embedded .page{width:calc(100% - 20px);padding:12px 0}.embedded .page-head .lede{font-size:15px}.course-dialog h2{overflow-wrap:anywhere}</style></head>');
await writeFile(root + '/widgets/map.html',map);
await writeFile(root + '/widgets/map-extension.js',`// Local preview addition. The shared catalogue is not modified.\nwindow.COURSE_INTRO_CONFIG = {id:308151,title:'Vue (pro)'};\nconst catalog = window.INTRO_CATALOG;\nif (!catalog.courses.some(c => c.id === 308151)) {\n catalog.courses.push({id:308151,title:'Vue (pro)',track:'web',free:${!snapshot.course.is_paid},description:'Vue 3 на JavaScript. Компоненты, формы, Router, Pinia, HTTP API, тесты и публикация. Приложение доставки и самостоятельный проект записи на мероприятия.'});\n catalog.tracks.find(t => t.id === 'web').stages.splice(3,0,{title:'Vue',note:'После основ JavaScript',courses:[308151]});\n}\n`);
await writeFile(root + '/manifest.json',JSON.stringify(manifest,null,2));
await writeFile(privateDir + '/draft.json',JSON.stringify(draft,null,2),{mode:0o600});
for (const group of groups) for (const page of group.pages) for (const block of page.blocks) {
  for (const value of [block.p,block.lead,block.note,block.detail?.text,...(block.items?.flat() || [])].filter(Boolean)) assert.ok(!/[—–]/.test(value),'Long dash in new copy');
}
console.log(JSON.stringify({intro:intro.length,finale:finale.length,stepikWrites:0,url:'http://localhost:8848/'}));
