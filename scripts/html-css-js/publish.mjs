// Existing text steps only. No creation, deletion, reordering or assessment edits.
import assert from 'node:assert/strict';
import {readFile,writeFile,appendFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {createApi,capture,dir,courseId} from './stepik.mjs';
import {base,folder,version} from '../../courses/135466-html-css-js/examples/catalog/index.mjs';
import {canonical} from '../vue-pro/html.mjs';
const mode=process.argv[2]||'--check';assert.ok(['--check','--hosting','--apply','--verify'].includes(mode));
const before=JSON.parse(await readFile(dir+'/release-before.json','utf8')),plan=JSON.parse(await readFile(dir+'/plan.json','utf8'));
assert.equal(plan.version,version);
const planned=new Map(plan.steps.map(x=>[x.step,x])),originals=new Map(before.sources.map(x=>[x.id,x]));
const pick=(value,keys)=>Object.fromEntries(keys.map(key=>[key,value[key]]));
const structural=['lesson','position','cost','is_enabled','is_solutions_unlocked','max_submissions_count'];
// Stepik decodes existing &nbsp; entities when saving native lesson HTML.
const normalized=html=>canonical(html).replaceAll('&nbsp;','\u00a0').replace(/\s+/g,' ').trim();
const hash=value=>createHash('sha256').update(value).digest('hex');
const save=(name,data)=>writeFile(dir+'/'+name+'.json',JSON.stringify(data,null,2),{mode:0o600});
const api=mode==='--hosting'?null:await createApi({allowWrite:(path,method,body)=>{
  const id=Number(path.split('/')[1]),original=originals.get(id),next=planned.get(id);
  return mode==='--apply'&&method==='PUT'&&path==='step-sources/'+id&&!!next&&isDeepStrictEqual(body.stepSource,{...pick(original,structural),block:{...original.block,text:next.text}});
}});
function invariant(snapshot,complete=false){
  const stable=s=>({course:pick(s.course,['id','owner','title','summary','description','sections','cover','is_paid','is_public','is_enabled','price','authors']),sections:s.sections.map(x=>pick(x,['id','title','position','units'])),units:s.units.map(x=>pick(x,['id','lesson','section','position'])),lessons:s.lessons.map(x=>pick(x,['id','title','steps']))});
  assert.deepEqual(stable(snapshot),stable(before),'Course settings or structure changed');assert.equal(snapshot.sources.length,before.sources.length);
  for(const source of snapshot.sources){
    const original=originals.get(source.id);assert.ok(original);assert.deepEqual(pick(source,structural),pick(original,structural),'Step position or grade changed '+source.id);
    const expected=planned.get(source.id);
    if(!expected)assert.deepEqual(source.block,original.block,'Unrelated step changed '+source.id);
    else{
      assert.deepEqual({...source.block,text:''},{...original.block,text:''},'Non-text block fields changed '+source.id);
      const updated=normalized(source.block.text)===normalized(expected.text);
      assert.ok(updated||(!complete&&source.block.text===original.block.text),'Target changed externally '+source.id);
    }
  }
}
async function hosted(){
  const files=['manifest.json','runtime/playground.js','runtime/playground.css','assets/landscape.svg','assets/destination.html',...plan.steps.flatMap(x=>['pages/'+x.step+'.html','data/'+x.step+'.js'])];let cursor=0;
  await Promise.all(Array.from({length:6},async()=>{while(cursor<files.length){const file=files[cursor++],expected=await readFile(folder+'/'+file);
    const actual=await new Promise((resolve,reject)=>{const child=spawn('curl',['--fail','--silent','--show-error','--connect-timeout','10','--max-time','30',base+folder+'/'+file+'?v='+version],{stdio:['ignore','pipe','pipe']});const buffers=[];child.stdout.on('data',b=>buffers.push(b));child.stderr.resume();child.on('error',reject);child.on('close',code=>code===0?resolve(Buffer.concat(buffers)):reject(Error('Hosting unavailable '+file)));});
    assert.equal(hash(actual),hash(expected),'Hosting stale '+file);
  }}));await save('hosting',{version,files:files.length,allHashesMatch:true,checkedAt:new Date().toISOString()});console.log('Hosting verified '+files.length+' files');
}
if(mode==='--hosting'){await hosted();process.exit(0);}
const snapshot=await capture(api);invariant(snapshot,mode==='--verify');await save('latest',snapshot);
if(mode==='--verify'){
  const result={course:courseId,version,updatedSteps:plan.steps.length,interactiveVariants:JSON.parse(await readFile(folder+'/manifest.json')).examples.reduce((n,x)=>n+x.variants,0),replacedBrokenExamples:plan.steps.reduce((n,x)=>n+x.oldExamples,0),allSteps:snapshot.sources.length,allIdsPositionsGradesAndAssignmentsPreserved:true,unrelatedStepsPreserved:snapshot.sources.length-plan.steps.length,url:'https://stepik.org/course/'+courseId+'/syllabus'};
  await save('verified',result);await writeFile(folder+'/publication.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));process.exit(0);
}
if(mode==='--check'){console.log(JSON.stringify({steps:plan.steps.length,allStepIdsGradesAndStructurePreserved:true,stepikWrites:0}));process.exit(0);}
for(const filename of ['all','behavior','native']){const check=JSON.parse(await readFile(dir+'/checks/'+filename+'.json','utf8'));assert.equal(check.stepikWrites,0);assert.equal((check.issues||[]).length,0);}
assert.ok(Object.keys(JSON.parse(await readFile(dir+'/heights.json','utf8'))).length===plan.steps.length);
await hosted();
const oldJournal=await readFile(dir+'/writes.jsonl','utf8').catch(()=>''),intents=new Map(oldJournal.trim().split('\n').filter(Boolean).map(line=>{const v=JSON.parse(line);return[v.step,v];}));
let written=0,already=0;
for(const change of plan.steps){
  const original=originals.get(change.step),current=(await api('step-sources/'+change.step))['step-sources'][0];
  assert.deepEqual(pick(current,structural),pick(original,structural));
  if(normalized(current.block.text)===normalized(change.text)){already++;continue;}
  assert.deepEqual(current.block,original.block,'Externally edited target '+change.step);
  // An interrupted request can be resumed only after this GET proved the original is still present.
  await appendFile(dir+'/writes.jsonl',JSON.stringify({step:change.step,phase:'intent',beforeHash:hash(original.block.text),afterHash:hash(change.text),at:new Date().toISOString(),reconciledPriorIntent:intents.has(change.step)})+'\n',{mode:0o600});
  await api('step-sources/'+change.step,'PUT',{stepSource:{...pick(original,structural),block:{...original.block,text:change.text}}});
  const saved=(await api('step-sources/'+change.step))['step-sources'][0];
  await save('saved-'+change.step,saved);
  assert.deepEqual(pick(saved,structural),pick(original,structural));
  assert.equal(hash(normalized(saved.block.text)),hash(normalized(change.text)),'Saved text differs '+change.step);
  await appendFile(dir+'/writes.jsonl',JSON.stringify({step:change.step,phase:'verified',at:new Date().toISOString()})+'\n',{mode:0o600});written++;
  if(written%10===0)console.log('Saved '+written+' steps');
}
const after=await capture(api);invariant(after,true);await save('after',after);
console.log(JSON.stringify({written,already,all450StepsPreserved:true,next:'--verify and native.mjs --live'}));
