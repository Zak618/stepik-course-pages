// Explicitly scoped publication of the approved Vue introduction and finale.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';
import {createApi,capture,sources,pick,courseKeys,dir,courseId,introLesson} from './stepik.mjs';
import {canonical} from './html.mjs';
const apply = process.argv.includes('--apply'), verify = process.argv.includes('--verify');
assert.ok(!(apply && verify));
const plan = JSON.parse(await readFile(dir + '/draft.json','utf8'));
assert.equal(plan.course,courseId); assert.equal(plan.readAccount,647088271); assert.equal(plan.owner,360771622);
assert.equal(plan.status,'approved-for-publication'); assert.equal(plan.introduction.length,8); assert.equal(plan.finalModule.steps.length,5);
assert.deepEqual(plan.introduction.map(p=>p.slug),['01-welcome','02-project','03-telegram','04-rules','05-map','06-practice','07-materials','08-api']);
assert.equal(plan.finalModule.steps[1].type,'free-answer');
const digest = data => createHash('sha256').update(data).digest('hex');
const planHash = digest(JSON.stringify(plan));
let before, journal;
try {before = JSON.parse(await readFile(dir + '/before.json','utf8'));} catch(e) {if(e.code !== 'ENOENT')throw e;}
try {journal = JSON.parse(await readFile(dir + '/upload.json','utf8'));} catch(e) {if(e.code !== 'ENOENT')throw e;}
if(journal) assert.equal(journal.planHash,planHash,'Plan changed after publication started');
const initialIds = [12601780,12601781,12601782,12601783];
const mutable = new Set(initialIds);
const api = await createApi({allowWrite:(path,method,body) => {
  if(!apply) return false;
  if(method === 'PUT' && /^step-sources\/\d+$/.test(path)) return mutable.has(Number(path.split('/')[1])) && body.stepSource?.lesson === introLesson;
  if(method !== 'POST') return false;
  if(path === 'sections') return body.section?.course === courseId && body.section?.position === 13;
  if(path === 'lessons') return body.lesson?.owner === 647088271 && body.lesson?.title === 'Подводим итоги';
  if(path === 'units') return body.unit?.section === journal?.operations.section?.id && body.unit?.lesson === journal?.operations.lesson?.id;
  if(path === 'step-sources') return [introLesson,journal?.operations.lesson?.id].includes(body.stepSource?.lesson) && !!body.stepSource?.lesson && body.stepSource?.cost === 0;
  return false;
}});
if(!before) {
  assert.ok(!verify);
  before = await capture(api);
  assert.equal(before.sections.length,12); assert.equal(before.lessons.length,71);
  assert.deepEqual(before.lessons.find(l=>l.id===introLesson).steps,initialIds);
  assert.ok(before.sources.filter(s=>s.lesson===introLesson).every(s=>s.cost===0 && s.block.name==='text'));
  const approvedSnapshot = JSON.parse(await readFile(dir + '/snapshot.json','utf8'));
  for(const source of approvedSnapshot.sources) assert.deepEqual(before.sources.find(s=>s.id===source.id).block,source.block,'Concurrent introduction edit');
  await writeFile(dir + '/before.json',JSON.stringify(before,null,2),{mode:0o600,flag:'wx'});
}
console.log(JSON.stringify({mode:apply?'apply':verify?'verify':'preflight',course:courseId,account:647088271,introduction:8,finale:5,protectedLessons:70,protectedSteps:before.sources.filter(s=>s.lesson!==introLesson).length}));
if(!apply && !verify) process.exit(0);
const run = promisify(execFile);
const folder = 'courses/308151-vue-pro';
const assets = [...['welcome.html','assembly.html','telegram.html','journey.html','api.html','map.html','recommendations.html','widgets.css','widgets.js','recommendations.css','map-extension.js'].map(f=>folder+'/widgets/'+f),...['base.css','embedded.css','embedded.js','interactions.js'].map(f=>'shared/course-introductions/'+f),'assets/go-mini-course-catalog.js',...['308151','305734','200517'].map(id=>'assets/course-covers/'+id+'.png')];
for(let i=0;i<assets.length;i+=4) await Promise.all(assets.slice(i,i+4).map(async file=> {
  const local = await readFile(file);
  const {stdout} = await run('curl',['--fail','--silent','--show-error','--connect-timeout','10','--max-time','30','https://zak618.github.io/stepik-course-pages/'+file+'?v='+plan.version],{encoding:'buffer',maxBuffer:3*1024*1024});
  assert.equal(digest(stdout),digest(local),'Hosted asset not ready: '+file);
}));
console.log('Hosted assets verified');
if(!journal) {
  assert.ok(apply);
  const current = await capture(api);
  assert.deepEqual(pick(current.course,courseKeys),pick(before.course,courseKeys));
  assert.deepEqual(current.course.sections,before.course.sections);
  for(const source of before.sources) assert.deepEqual(pick(current.sources.find(s=>s.id===source.id),['id','lesson','position','cost','is_enabled','needs_plan','block']),pick(source,['id','lesson','position','cost','is_enabled','needs_plan','block']),'Concurrent source edit '+source.id);
  journal = {planHash,version:plan.version,operations:{},intro:{},startedAt:new Date().toISOString()};
  await writeFile(dir + '/upload.json',JSON.stringify(journal,null,2),{mode:0o600,flag:'wx'});
}
const flush = () => writeFile(dir + '/upload.json',JSON.stringify(journal,null,2),{mode:0o600});
async function create(type,key,payload) {
  const old = journal.operations[key], hash = digest(JSON.stringify(payload));
  if(old) {assert.equal(old.hash,hash); assert.ok(old.id,'Uncertain creation. Reconcile '+key+' before retrying'); return old.id;}
  assert.ok(apply,'Missing published '+key);
  journal.operations[key] = {type,hash,state:'pending'}; await flush();
  const singular = {'sections':'section','lessons':'lesson','units':'unit','step-sources':'stepSource'}[type];
  const item = (await api(type,'POST',{[singular]:payload}))[type][0];
  assert.ok(Number.isSafeInteger(item.id));
  journal.operations[key] = {...journal.operations[key],id:item.id,state:'created'}; await flush();
  return item.id;
}
const preserved = new Map([['01-welcome',12601780],['06-practice',12601782],['07-materials',12601781],['08-api',12601783]]);
for(const page of plan.introduction) {
  let id = preserved.get(page.slug);
  if(!id) id = await create('step-sources','intro-'+page.slug,{lesson:introLesson,position:4 + ['02-project','03-telegram','04-rules','05-map'].indexOf(page.slug)+1,cost:0,block:{name:'text',text:page.text,source:{}}});
  journal.intro[page.slug] = id; mutable.add(id); await flush();
  if(apply && preserved.has(page.slug)) {
    const current = (await api('step-sources/'+id))['step-sources'][0];
    const original = before.sources.find(s=>s.id===id);
    assert.ok(canonical(current.block.text)===canonical(original.block.text) || canonical(current.block.text)===canonical(page.text),'Concurrent text edit '+id);
    if(canonical(current.block.text)!==canonical(page.text)) await api('step-sources/'+id,'PUT',{stepSource:{lesson:introLesson,position:current.position,cost:original.cost,block:{...current.block,text:page.text}}});
  }
}
for(const page of plan.introduction) {
  const id=journal.intro[page.slug]; mutable.add(id);
  const current=(await api('step-sources/'+id))['step-sources'][0];
  if(apply && current.position!==page.position) await api('step-sources/'+id,'PUT',{stepSource:{lesson:introLesson,position:page.position,cost:0,block:current.block}});
}
const section = await create('sections','section',{course:courseId,position:13,title:'Что дальше',required_section:null,required_percent:100,is_exam:false,exam_duration_minutes:120,random_exam_problems_count:20});
const lesson = await create('lessons','lesson',{owner:647088271,language:'ru',title:'Подводим итоги',is_public:false});
for(const page of plan.finalModule.steps) await create('step-sources','final-'+page.slug,{lesson,position:page.position,cost:0,block:{name:page.type,text:page.text,source:{}}});
const unit = await create('units','unit',{section,lesson,position:1});
const after = await capture(api);
assert.deepEqual(pick(after.course,courseKeys),pick(before.course,courseKeys),'Course settings changed');
assert.deepEqual(after.course.sections,[...before.course.sections,section]);
assert.equal(after.lessons.length,72);
assert.equal(after.sources.reduce((sum,s)=>sum+Number(s.cost||0),0),before.sources.reduce((sum,s)=>sum+Number(s.cost||0),0),'Total points changed');
const sourceFields = ['id','lesson','position','cost','is_enabled','needs_plan','instruction','instruction_type','is_solutions_unlocked','solutions_unlocked_attempts','has_submissions_restrictions','max_submissions_count','block'];
for(const original of before.sources.filter(s=>s.lesson!==introLesson)) assert.deepEqual(pick(after.sources.find(s=>s.id===original.id),sourceFields),pick(original,sourceFields),'Existing source changed '+original.id);
for(const original of before.sources.filter(s=>s.lesson===introLesson)) {
  const saved=after.sources.find(s=>s.id===original.id);
  assert.deepEqual(pick(saved,sourceFields.filter(k=>!['position','block'].includes(k))),pick(original,sourceFields.filter(k=>!['position','block'].includes(k))),'Original introduction settings changed');
  assert.deepEqual({...saved.block,text:''},{...original.block,text:''},'Original introduction block settings changed');
}
for(const original of before.lessons.filter(l=>l.id!==introLesson)) assert.deepEqual(pick(after.lessons.find(l=>l.id===original.id),['id','owner','title','steps','units','courses','is_public','language']),pick(original,['id','owner','title','steps','units','courses','is_public','language']),'Existing lesson changed');
for(const original of before.sections) assert.deepEqual(pick(after.sections.find(s=>s.id===original.id),['id','title','position','units','course','required_section','required_percent','is_exam']),pick(original,['id','title','position','units','course','required_section','required_percent','is_exam']));
for(const original of before.units) assert.deepEqual(pick(after.units.find(u=>u.id===original.id),['id','lesson','section','position','is_active','is_exam','is_free']),pick(original,['id','lesson','section','position','is_active','is_exam','is_free']));
for(const [pages,targetLesson,idOf] of [[plan.introduction,introLesson,p=>journal.intro[p.slug]],[plan.finalModule.steps,lesson,p=>journal.operations['final-'+p.slug].id]]) {
  const saved = after.sources.filter(s=>s.lesson===targetLesson).sort((a,b)=>a.position-b.position);
  assert.deepEqual(saved.map(s=>s.id),pages.map(idOf));
  assert.deepEqual(after.lessons.find(l=>l.id===targetLesson).steps,pages.map(idOf));
  for(const page of pages) {
    const source=saved.find(s=>s.id===idOf(page));
    assert.equal(source.position,page.position); assert.equal(source.block.name,page.type); assert.equal(source.cost,0); assert.equal(source.is_enabled,true); assert.equal(source.status,'ready');
    assert.equal(canonical(source.block.text),canonical(page.text),'Sanitizer changed content '+source.id);
    assert.deepEqual(source.block.source,{});
    const delivered=(await api('steps/'+source.id)).steps[0];
    assert.equal(canonical(delivered.block.text),canonical(source.block.text));
  }
}
assert.equal(after.sections.find(s=>s.id===section).position,13);
assert.deepEqual(after.sections.find(s=>s.id===section).units,[unit]);
assert.equal(after.units.find(u=>u.id===unit).lesson,lesson);
await writeFile(dir+'/after.json',JSON.stringify(after,null,2),{mode:0o600});
const result={version:plan.version,course:courseId,introduction:{lesson:introLesson,unit:2786065,steps:8,url:'https://stepik.org/lesson/2745495/step/1?unit=2786065'},finale:{section,lesson,unit,steps:5,url:`https://stepik.org/lesson/${lesson}/step/1?unit=${unit}`},preservedLessons:70,preservedSteps:before.sources.filter(s=>s.lesson!==introLesson).length,preservedOriginalIntroIds:initialIds,settingsUnchanged:true,freeAnswer:true};
await writeFile(dir+'/verified.json',JSON.stringify(result,null,2),{mode:0o600});
await writeFile(folder+'/publication.json',JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
