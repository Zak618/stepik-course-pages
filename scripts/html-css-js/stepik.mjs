import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {batch,sources} from '../vue-pro/stepik.mjs';
export const courseId=135466;
export const dir='.local-publication/html-css-js-examples-20261207';
export async function createApi({allowWrite=()=>false}={}){
  const session=JSON.parse(await readFile('.env.stepik-webhacker-session','utf8'));
  async function api(path,method='GET',body){
    assert.ok(!path.startsWith('/')&&!path.includes('://'));
    assert.ok(method==='GET'||allowWrite(path,method,body),'Write outside approved example steps');
    if(method==='GET'){
      const response=await fetch('https://stepik.org/api/'+path,{headers:{Authorization:'Bearer '+session.access_token},signal:AbortSignal.timeout(30000)});
      assert.ok(response.ok,method+' '+path.split('?')[0]+' HTTP '+response.status);return response.json();
    }
    const config=['url = '+JSON.stringify('https://stepik.org/api/'+path),'request = '+JSON.stringify(method),'header = '+JSON.stringify('Authorization: Bearer '+session.access_token),'header = "Content-Type: application/json"','data-binary = '+JSON.stringify(JSON.stringify(body))].join('\n')+'\n';
    const child=spawn('curl',['--config','-','--silent','--show-error','--connect-timeout','10','--max-time','45','--write-out','\n%{http_code}'],{stdio:['pipe','pipe','pipe']});
    let output='';child.stdout.on('data',x=>output+=x);child.stderr.resume();child.stdin.on('error',()=>{});
    const done=new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',code=>code===0?resolve():reject(Error('Uncertain write. Reconcile before retrying.')));});child.stdin.end(config);await done;
    const split=output.lastIndexOf('\n'),status=Number(output.slice(split+1));assert.ok(status>=200&&status<300,method+' '+path+' HTTP '+status);return JSON.parse(output.slice(0,split));
  }
  assert.equal((await api('stepics/1')).stepics[0].user,647088271);
  const course=(await api('courses/'+courseId)).courses[0];assert.equal(course.owner,647088271);assert.ok(course.actions.edit_syllabus);
  return api;
}
export async function capture(api){
  const course=(await api('courses/'+courseId)).courses[0];
  const sections=(await batch(api,'sections',course.sections)).sort((a,b)=>a.position-b.position);
  const units=await batch(api,'units',sections.flatMap(x=>x.units));
  const lessons=await batch(api,'lessons',[...new Set(units.map(x=>x.lesson))]);
  const all=[];for(let i=0;i<lessons.length;i+=6)all.push(...(await Promise.all(lessons.slice(i,i+6).map(l=>sources(api,l.id)))).flat());
  return {course,sections,units,lessons,sources:all};
}
