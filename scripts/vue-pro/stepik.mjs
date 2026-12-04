import {readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
export const dir = '.local-publication/vue-pro-draft-20261204';
export const courseId = 308151;
export const introLesson = 2745495;
export async function createApi({allowWrite=()=>false}={}) {
  const session = JSON.parse(await readFile('.env.stepik-webhacker-session','utf8'));
  async function api(path,method='GET',body) {
    assert.ok(!path.startsWith('/') && !path.includes('://'));
    assert.ok(method === 'GET' || allowWrite(path,method,body),'Write outside Vue course scope');
    if (method === 'GET') {
      const response = await fetch('https://stepik.org/api/' + path,{headers:{Authorization:'Bearer ' + session.access_token},signal:AbortSignal.timeout(30000)});
      assert.ok(response.ok,method + ' ' + path.split('?')[0] + ' HTTP ' + response.status);
      return response.json();
    }
    const config = ['url = ' + JSON.stringify('https://stepik.org/api/' + path),'request = ' + JSON.stringify(method),'header = ' + JSON.stringify('Authorization: Bearer ' + session.access_token),'header = "Content-Type: application/json"','data-binary = ' + JSON.stringify(JSON.stringify(body))].join('\n') + '\n';
    const child = spawn('curl',['--config','-','--silent','--show-error','--connect-timeout','10','--max-time','45','--write-out','\n%{http_code}'],{stdio:['pipe','pipe','pipe']});
    let output = '';
    child.stdout.on('data',data => output += data);
    child.stderr.resume();
    const finished = new Promise((resolve,reject) => {child.on('error',() => reject(Error('Cannot start transport')));child.on('close',code => code === 0 ? resolve() : reject(Error(method + ' uncertain. Reconcile before retrying.')));});
    child.stdin.on('error',()=>{}); child.stdin.end(config); await finished;
    const split = output.lastIndexOf('\n'), status = Number(output.slice(split+1));
    assert.ok(status >= 200 && status < 300,method + ' ' + path + ' HTTP ' + status);
    return JSON.parse(output.slice(0,split));
  }
  assert.equal((await api('stepics/1')).stepics[0].user,647088271,'Wrong account');
  const course = (await api('courses/' + courseId)).courses[0];
  assert.equal(course.owner,360771622);
  assert.ok(course.actions.edit_syllabus);
  return api;
}
export async function batch(api,type,ids) {
  const items = [];
  for (let i=0;i<ids.length;i+=16) items.push(...(await api(type+'?'+ids.slice(i,i+16).map(id=>'ids[]='+id).join('&')))[type]);
  assert.equal(items.length,ids.length);
  return items;
}
export const pick = (o,keys) => Object.fromEntries(keys.map(k => [k,o[k]]));
export const courseKeys = ['id','title','owner','description','summary','requirements','target_audience','acquired_skills','is_public','is_enabled','is_paid','price','currency_code','certificate_regular_threshold','certificate_distinction_threshold','authors'];
export async function sources(api,lesson) {
  const result = [];
  for (let page=1;page<=20;page++) {
    const data = await api('step-sources?lesson=' + lesson + '&page=' + page);
    result.push(...data['step-sources']);
    if (!data.meta.has_next) return result.sort((a,b)=>a.position-b.position);
  }
  throw Error('Pagination limit');
}
export async function capture(api) {
  const course = (await api('courses/' + courseId)).courses[0];
  const sections = await batch(api,'sections',course.sections);
  const units = await batch(api,'units',sections.flatMap(s=>s.units));
  const lessons = await batch(api,'lessons',[...new Set(units.map(u=>u.lesson))]);
  const allSources = [];
  for (let i=0;i<lessons.length;i+=6) allSources.push(...(await Promise.all(lessons.slice(i,i+6).map(l=>sources(api,l.id)))).flat());
  return {course,sections,units,lessons,sources:allSources};
}
