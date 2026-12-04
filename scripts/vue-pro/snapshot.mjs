// Read-only course inspection. No API mutation methods are available here.
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const session = JSON.parse(await readFile('.env.stepik-webhacker-session', 'utf8'));
async function api(path) {
  const response = await fetch('https://stepik.org/api/' + path, {
    headers: {Authorization: 'Bearer ' + session.access_token}, signal: AbortSignal.timeout(30000),
  });
  assert.ok(response.ok, path.split('?')[0] + ' HTTP ' + response.status);
  return response.json();
}
const account = (await api('stepics/1')).stepics[0].user;
assert.equal(account, 647088271);
const course = (await api('courses/308151')).courses[0];
assert.equal(course.id, 308151);
const sections = await Promise.all(course.sections.map(async id => (await api('sections/' + id)).sections[0]));
sections.sort((a, b) => a.position - b.position);
const units = [];
for (const section of sections) units.push(...await Promise.all(section.units.map(async id => (await api('units/' + id)).units[0])));
const lessons = [];
for (let i = 0; i < units.length; i += 12) lessons.push(...await Promise.all(units.slice(i, i + 12).map(async unit => (await api('lessons/' + unit.lesson)).lessons[0])));
const introduction = units.filter(unit => unit.section === sections[0].id).sort((a, b) => a.position - b.position);
const sources = [];
for (const unit of introduction) {
  for (let page = 1; page <= 20; page++) {
    const result = await api('step-sources?lesson=' + unit.lesson + '&page=' + page);
    sources.push(...result['step-sources']);
    if (!result.meta.has_next) break;
  }
}
const recommendations = await Promise.all([305734, 200517, 290426].map(async id => {
  const c = (await api('courses/' + id)).courses[0];
  return {id: c.id, title: c.title, is_paid: c.is_paid, is_public: c.is_public, summary: c.summary, cover: c.cover};
}));
const directory = '.local-publication/vue-pro-draft-20261204';
await mkdir(directory, {recursive: true, mode: 0o700});
await writeFile(directory + '/snapshot.json', JSON.stringify({at: new Date().toISOString(), account, course, sections, units, lessons, sources, recommendations, stepikWrites: 0}, null, 2), {mode: 0o600});
console.log(JSON.stringify({course: course.title, owner: course.owner, account, modules: sections.length, lessons: lessons.length, introSteps: sources.length, recommendations, stepikWrites: 0}, null, 2));
