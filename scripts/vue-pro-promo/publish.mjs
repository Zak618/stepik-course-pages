// Eight editorial fields only. Ambiguous writes are reconciled, never retried.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createApi,capture,pick} from '../vue-pro/stepik.mjs';
import {canonical} from '../vue-pro/html.mjs';
import {courseFields,folder,publicFiles,base} from './build.mjs';
import {version} from '../../courses/308151-vue-pro/promo/content.mjs';
const dir='.local-publication/vue-pro-promo-20261204';
const baseline=JSON.parse(await readFile(dir+'/snapshot.json','utf8')),fields=courseFields();
const keys=['summary','workload','acquired_skills','description','target_audience','requirements','learning_format','acquired_assets'];
assert.deepEqual(Object.keys(fields).sort(),keys.slice().sort());assert.ok(fields.summary.length<=300);
const protectedKeys=['id','title','title_en','owner','cover','intro','intro_video','course_format','authors','instructors','sections','is_public','is_enabled','is_paid','price','price_tier','currency_code','tags','difficulty','language','is_certificate_issued','is_certificate_auto_issued','certificate','certificate_regular_threshold','certificate_distinction_threshold','certificate_cover_org','certificate_footer','is_self_paced','begin_date','end_date','enrollment_begin_date','enrollment_end_date','grading_policy','preview_lesson','preview_unit','parent_courses','child_courses','course_type','product_kind'];
const api=await createApi({allowWrite:(path,method,body)=>path==='courses/308151'&&method==='PUT'&&body.course.title===baseline.course.title&&Object.keys(body.course).sort().join(',')===['title',...keys].sort().join(',')});
const byId=items=>items.sort((a,b)=>a.id-b.id);
const outline=s=>({
  sections:byId(s.sections.map(x=>pick(x,['id','title','position','units','description']))),
  units:byId(s.units.map(x=>pick(x,['id','section','lesson','position','is_active']))),
  lessons:byId(s.lessons.map(x=>pick(x,['id','title','steps','units','courses','owner','is_public']))),
  sources:byId(s.sources.map(x=>pick(x,['id','lesson','position','block','cost','is_solutions_unlocked','max_submissions_count']))),
});
function verifyFields(course){
  // Observed after the single PUT: Stepik removes iframe loading="lazy".
  // Keep every layout attribute and every character of native text checked.
  const normalized=html=>canonical(html.replace(/(<iframe\b[^>]*?)\sloading="lazy"/g,'$1')).replace(/\s+/g,'');
  for(const key of keys){
    if(typeof fields[key]==='string'&&fields[key].includes('<'))assert.equal(normalized(course[key]),normalized(fields[key]),'Sanitized '+key);
    else assert.deepEqual(course[key],fields[key],'Saved '+key);
  }
  assert.equal((course.description.match(/<iframe\b/g)||[]).length,4);
}
function verifyProtected(snapshot,expectedCourse=baseline.course,allowExistingCoverChange=false){
  // A cover changed externally during preparation is preserved, never restored.
  const checked=allowExistingCoverChange?protectedKeys.filter(key=>key!=='cover'):protectedKeys;
  assert.deepEqual(pick(snapshot.course,checked),pick(expectedCourse,checked),'Protected settings changed');
  assert.deepEqual(outline(snapshot),outline(baseline),'Curriculum or grading changed');
}
const hash=data=>createHash('sha256').update(data).digest('hex');
async function hosted(file){
  const child=spawn('curl',['--fail','--silent','--show-error','--connect-timeout','10','--max-time','30',base+folder+'/'+file+'?v='+version],{stdio:['ignore','pipe','pipe']});
  const chunks=[];child.stdout.on('data',x=>chunks.push(x));child.stderr.resume();
  await new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',code=>code===0?resolve():reject(Error('Hosting not ready: '+file)));});
  assert.equal(hash(Buffer.concat(chunks)),hash(await readFile(folder+'/'+file)),'Hosting hash '+file);
}
const apply=process.argv.includes('--apply'),verifyOnly=process.argv.includes('--verify');
let intent;try{intent=JSON.parse(await readFile(dir+'/intent.json','utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
const fresh=await capture(api);verifyProtected(fresh,intent?.protectedCourse||baseline.course,!intent);
if(intent||verifyOnly){
  verifyFields(fresh.course);
  await writeFile(dir+'/verified.json',JSON.stringify({version,at:new Date().toISOString(),fields,modules:13,lessons:72,sources:602,protectedSettingsUnchanged:true,curriculumUnchanged:true},null,2),{mode:0o600});
  await writeFile(folder+'/publication.json',JSON.stringify({course:308151,version,url:'https://stepik.org/course/308151/promo',publishedAt:new Date().toISOString(),fields:keys,scenes:4,modulesPreserved:13,lessonsPreserved:72,stepsPreserved:602,settingsUnchanged:true},null,2)+'\n');
  console.log('Verified all 8 fields, 4 scenes, 72 lessons, 602 steps and protected settings.');process.exit(0);
}
assert.deepEqual(pick(fresh.course,keys),pick(baseline.course,keys),'Description changed since snapshot');
for(const check of ['local-checks.json','native-checks.json'])await readFile(dir+'/'+check);
console.log(JSON.stringify({mode:apply?'apply':'read-only preflight',course:308151,fields:keys,modules:13,lessons:72,steps:602}));
if(!apply)process.exit(0);
await Promise.all(publicFiles.filter(f=>f!=='index.html'&&f!=='preview.css'&&f!=='course-fields.json').map(hosted));
const latest=(await api('courses/308151')).courses[0];
assert.deepEqual(pick(latest,[...keys,...protectedKeys,'update_date']),pick(fresh.course,[...keys,...protectedKeys,'update_date']),'Concurrent course edit');
await writeFile(dir+'/intent.json',JSON.stringify({version,fields,protectedCourse:pick(fresh.course,protectedKeys),at:new Date().toISOString()},null,2),{mode:0o600,flag:'wx'});
await api('courses/308151','PUT',{course:{title:baseline.course.title,...fields}});
const after=await capture(api);await writeFile(dir+'/after.json',JSON.stringify(after,null,2),{mode:0o600});
verifyFields(after.course);verifyProtected(after,fresh.course);
await writeFile(dir+'/verified.json',JSON.stringify({version,at:new Date().toISOString(),fields,modules:13,lessons:72,sources:602,protectedSettingsUnchanged:true,curriculumUnchanged:true},null,2),{mode:0o600});
await writeFile(folder+'/publication.json',JSON.stringify({course:308151,version,url:'https://stepik.org/course/308151/promo',publishedAt:new Date().toISOString(),fields:keys,scenes:4,modulesPreserved:13,lessonsPreserved:72,stepsPreserved:602,settingsUnchanged:true},null,2)+'\n');
console.log('Saved and verified. 8 fields, 4 scenes. Lessons, grades, pricing and access unchanged.');
