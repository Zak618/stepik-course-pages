// Caption-only follow-up. Preserve iframe URLs, theory, code, exercises, IDs and positions.
import assert from 'node:assert/strict';
import {readFile,writeFile,appendFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {createApi,capture} from './stepik.mjs';
import {captionRelease} from './captions.mjs';
import {canonical} from '../vue-pro/html.mjs';
const dir='.local-publication/html-css-js-captions-20261207',mode=process.argv[2]||'--check';
assert.ok(['--snapshot','--check','--apply','--verify'].includes(mode));
if(mode==='--snapshot'){
  await mkdir(dir,{recursive:true,mode:0o700});
  try{await readFile(dir+'/before.json');console.log('Existing baseline preserved');}
  catch(error){if(error.code!=='ENOENT')throw error;const snapshot=await capture(await createApi());await writeFile(dir+'/before.json',JSON.stringify(snapshot),{mode:0o600,flag:'wx'});console.log('Captured caption baseline, Stepik unchanged');}
  process.exit(0);
}
const baseline=JSON.parse(await readFile(dir+'/before.json','utf8')),plan=JSON.parse(await readFile(dir+'/plan.json','utf8'));
assert.equal(plan.version,captionRelease);
const originals=new Map(baseline.sources.map(x=>[x.id,x])),changes=new Map(plan.steps.map(x=>[x.step,x]));
const fields=['lesson','position','cost','is_enabled','is_solutions_unlocked','max_submissions_count'];
const pick=(x,keys)=>Object.fromEntries(keys.map(k=>[k,x[k]]));
const normalized=html=>canonical(html).replaceAll('&nbsp;','\u00a0').replace(/\s+/g,' ').trim();
const hash=text=>createHash('sha256').update(text).digest('hex');
const save=(name,data)=>writeFile(dir+'/'+name+'.json',JSON.stringify(data,null,2),{mode:0o600});
const api=await createApi({allowWrite:(path,method,body)=>{
  const id=Number(path.split('/')[1]),change=changes.get(id),original=originals.get(id);
  return mode==='--apply'&&method==='PUT'&&path==='step-sources/'+id&&!!change&&original.block.name==='text'&&isDeepStrictEqual(body.stepSource,{...pick(original,fields),block:{...original.block,text:change.text}});
}});
function invariant(snapshot,complete=false){
  const stable=x=>({course:pick(x.course,['id','owner','title','summary','description','sections','cover','is_paid','is_public','is_enabled','price','authors']),sections:x.sections.map(s=>pick(s,['id','title','position','units'])),units:x.units.map(s=>pick(s,['id','section','lesson','position'])),lessons:x.lessons.map(s=>pick(s,['id','title','steps']))});
  assert.deepEqual(stable(snapshot),stable(baseline));assert.equal(snapshot.sources.length,baseline.sources.length);
  for(const source of snapshot.sources){
    const original=originals.get(source.id);assert.ok(original);assert.deepEqual(pick(source,fields),pick(original,fields));
    const change=changes.get(source.id);
    if(!change)assert.deepEqual(source.block,original.block,'Unrelated content changed '+source.id);
    else{
      assert.deepEqual({...source.block,text:''},{...original.block,text:''});
      assert.ok(normalized(source.block.text)===normalized(change.text)||(!complete&&source.block.text===original.block.text),'Unexpected target change '+source.id);
    }
  }
}
const current=await capture(api);invariant(current,mode==='--verify');
if(mode==='--check'){console.log(JSON.stringify({steps:changes.size,otherMaterialPreserved:true,stepikWrites:0}));process.exit(0);}
if(mode==='--apply'){
  const checks=JSON.parse(await readFile(dir+'/checks.json','utf8')),visual=JSON.parse(await readFile(dir+'/browser-checks.json','utf8'));
  assert.ok(checks.otherMaterialPreserved);assert.equal(visual.stepikWrites,0);assert.equal(visual.errors.length,0);
  assert.equal(visual.planHash,hash(JSON.stringify(plan)),'Browser checked a different plan');
  let count=0;
  for(const change of plan.steps){
    const original=originals.get(change.step),fresh=(await api('step-sources/'+change.step))['step-sources'][0];
    assert.deepEqual(pick(fresh,fields),pick(original,fields));
    if(normalized(fresh.block.text)===normalized(change.text))continue;
    assert.deepEqual(fresh.block,original.block,'External edit '+change.step);
    await appendFile(dir+'/writes.jsonl',JSON.stringify({step:change.step,phase:'intent',oldHash:hash(original.block.text),newHash:hash(change.text),at:new Date().toISOString()})+'\n',{mode:0o600});
    await api('step-sources/'+change.step,'PUT',{stepSource:{...pick(original,fields),block:{...original.block,text:change.text}}});
    const saved=(await api('step-sources/'+change.step))['step-sources'][0];await save('saved-'+change.step,saved);
    assert.deepEqual(pick(saved,fields),pick(original,fields));assert.equal(hash(normalized(saved.block.text)),hash(normalized(change.text)),'Saved text differs '+change.step);
    await appendFile(dir+'/writes.jsonl',JSON.stringify({step:change.step,phase:'verified',at:new Date().toISOString()})+'\n',{mode:0o600});
    if(++count%10===0)console.log('Updated '+count+'/'+changes.size);
  }
}
const after=mode==='--verify'?current:await capture(api);invariant(after,true);await save('after',after);
const result={version:captionRelease,course:135466,reviewedSteps:after.sources.length,changedSteps:changes.size,removed:plan.steps.flatMap(x=>x.edits).filter(x=>!x.after).length,renamed:plan.steps.flatMap(x=>x.edits).filter(x=>x.after).length,allOtherMaterialAndStructurePreserved:true};
await save('verified',result);console.log(JSON.stringify(result));
