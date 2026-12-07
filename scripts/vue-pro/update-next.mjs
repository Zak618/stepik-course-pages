// Scoped follow-up. Only finale steps 4 and 5 may be edited, never recreated.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {createApi,capture,pick} from './stepik.mjs';
import {canonical} from './html.mjs';
import {recommendationsVersion,recommendations} from '../../courses/308151-vue-pro/widgets/recommendations.mjs';
const dir='.local-publication/vue-pro-next-20261207',oldDir='.local-publication/vue-pro-draft-20261204',root='courses/308151-vue-pro';
const base='https://zak618.github.io/stepik-course-pages/',ids=[12732354,12732355];
await mkdir(dir,{recursive:true,mode:0o700});
const mode=process.argv[2];
const draft=()=>readFile(oldDir+'/draft.json','utf8').then(JSON.parse);
const save=(name,data)=>writeFile(dir+'/'+name,JSON.stringify(data,null,2),{mode:0o600});
const normalized=html=>canonical(html).replace(/\s+/g,'');
if(mode==='--snapshot'){
  try{await readFile(dir+'/before.json');console.log('Using saved baseline');process.exit(0);}catch(e){if(e.code!=='ENOENT')throw e;}
  const snapshot=await capture(await createApi());assert.equal(snapshot.course.id,308151);
  for(const id of ids)assert.ok(snapshot.sources.some(s=>s.id===id&&s.lesson===2767776));
  await writeFile(dir+'/before.json',JSON.stringify(snapshot,null,2),{mode:0o600,flag:'wx'});
  console.log(JSON.stringify({modules:snapshot.sections.length,lessons:snapshot.lessons.length,steps:snapshot.sources.length,stepikWrites:0}));
}else if(mode==='--measure'){
  const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core');
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const layout=JSON.parse(await readFile(oldDir+'/layout.json','utf8'));
    await save('previous-layout.json',layout);
    const page=await browser.newPage({reducedMotion:'reduce'}),points=[];
    await page.goto('http://localhost:8848/'+root+'/widgets/recommendations.html',{waitUntil:'load'});
    assert.equal(await page.locator('.recommendation').count(),3);
    for(const {id}of recommendations){assert.equal(await page.locator(`a[href="https://stepik.org/a/${id}"]`).count(),1);assert.ok(await page.locator(`img[src*="/${id}.png"]`).evaluate(el=>el.complete&&el.naturalWidth>0));}
    const widths=[...new Set([256,288,320,358,390,480,512,599,600,601,899,900,901,980,1022,...Array.from({length:98},(_,i)=>256+i*8),...layout.nativeWidths.map(x=>x.width)])].sort((a,b)=>a-b);
    for(const width of widths){
      await page.setViewportSize({width,height:1600});await page.waitForTimeout(30);
      const size=await page.locator('main').evaluate(el=>({height:Math.ceil(el.getBoundingClientRect().bottom+5),scroll:document.documentElement.scrollWidth}));
      assert.ok(size.scroll<=width+1);points.push({width,height:size.height});
      if([358,1022].includes(width))await page.screenshot({path:dir+'/cards-'+width+'.png',fullPage:true});
    }
    const nativeWidthAt=viewport=>{
      const samples=layout.nativeWidths;if(viewport<=samples[0].viewport)return viewport-32;
      for(let i=1;i<samples.length;i++)if(viewport<=samples[i].viewport){const a=samples[i-1],b=samples[i];return Math.floor(a.width+(b.width-a.width)*(viewport-a.viewport)/(b.viewport-a.viewport));}
      return samples.at(-1).width;
    };
    const all=[];
    for(let viewport=288;viewport<=1920;viewport++){
      const width=nativeWidthAt(viewport),upper=points.findIndex(p=>p.width>=width),i=upper<0?points.length-1:upper;
      all.push({width:viewport,height:Math.max(points[i].height,points[Math.max(0,i-1)].height)+10});
    }
    layout.measurements.recommendations=points;
    layout.frames.recommendations=all.filter((p,i)=>!i||i===all.length-1||p.height!==all[i-1].height||p.height!==all[i+1].height);
    await writeFile(oldDir+'/layout.json',JSON.stringify(layout,null,2),{mode:0o600});
    await save('layout.json',{points,frames:layout.frames.recommendations});
    assert.equal(spawnSync(process.execPath,['scripts/vue-pro/build.mjs'],{stdio:'inherit'}).status,0);
    console.log(JSON.stringify({cards:3,measuredWidths:points.length,maxHeight:Math.max(...points.map(x=>x.height)),affiliateLinks:3,stepikWrites:0}));
  }finally{await browser.close();}
}else if(mode==='--check'||mode==='--live'){
  const live=mode==='--live',{chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core');
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  const context=await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'});
  try{
    const token=JSON.parse(await readFile('.env.stepik-webhacker-session','utf8')).access_token;
    await context.route('https://stepik.org/api/**',r=>r.request().method()==='GET'?r.continue({headers:{...r.request().headers(),authorization:'Bearer '+token}}):r.abort());
    if(!live)await context.route(base+'**',async r=>{const name=new URL(r.request().url()).pathname.slice('/stepik-course-pages/'.length);assert.ok(name.startsWith(root+'/widgets/')||name.startsWith('assets/')||name.startsWith('shared/course-introductions/'));const response=await fetch('http://localhost:8848/'+name);await r.fulfill({status:response.status,body:Buffer.from(await response.arrayBuffer()),contentType:response.headers.get('content-type')||'text/plain'});});
    const plan=await draft(),results=[],page=await context.newPage();
    for(const width of live?[390,1366]:[320,390,768,769,1024,1366])for(const position of [4,5]){
      await page.setViewportSize({width,height:1000});
      await page.goto(`https://stepik.org/lesson/2767776/step/${live?position:4}?unit=2808688`,{waitUntil:'domcontentloaded',timeout:60000});
      const content=page.locator('.html-content').first();await content.waitFor({timeout:45000});
      if(!live)await content.evaluate((el,text)=>el.innerHTML=text,plan.finalModule.steps.find(s=>s.position===position).text);
      const element=content.locator('iframe');await element.waitFor();const frame=await(await element.elementHandle()).contentFrame();
      await frame.waitForLoadState('load');await frame.locator('main').waitFor();await frame.evaluate(()=>document.fonts.ready);await page.waitForTimeout(200);
      const metrics=await frame.evaluate(()=>({height:innerHeight,bottom:document.querySelector('main').getBoundingClientRect().bottom,x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight}));
      assert.ok(metrics.x<=1&&metrics.y<=1&&metrics.bottom<=metrics.height+1,JSON.stringify({width,position,...metrics}));
      assert.ok(await content.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      if(position===4){assert.equal(await frame.locator('.recommendation').count(),3);for(const {id}of recommendations)assert.equal(await frame.locator(`a[href="https://stepik.org/a/${id}"]`).count(),1);}
      results.push({width,position,...metrics});
      if(position===4&&[390,1366].includes(width))await page.screenshot({path:dir+'/'+(live?'live':'native')+'-'+width+'.png',fullPage:true});
    }
    await save(live?'live-checks.json':'native-checks.json',{results,affiliateLinks:3,stepikWrites:0});
    console.log(JSON.stringify({live,checks:results.length,cards:3,affiliateLinks:3,scrolls:0,stepikWrites:0}));
  }finally{await context.unrouteAll({behavior:'ignoreErrors'});await browser.close();}
}else if(mode==='--restore-order'){
  const before=JSON.parse(await readFile(dir+'/before.json','utf8'));
  const originalLesson=before.lessons.find(l=>l.id===2767776);
  const api=await createApi({allowWrite:(path,method,body)=>method==='PUT'&&originalLesson.steps.some(id=>path==='step-sources/'+id)&&body.stepSource?.lesson===2767776&&body.stepSource.cost===0});
  const currentLesson=(await api('lessons/2767776')).lessons[0];
  assert.deepEqual([...currentLesson.steps].sort(),[...originalLesson.steps].sort(),'Different step membership');
  for(const id of originalLesson.steps){
    const original=before.sources.find(s=>s.id===id),saved=(await api('step-sources/'+id))['step-sources'][0];
    const fields=pick(original,['lesson','position','cost','is_enabled','is_solutions_unlocked','max_submissions_count']);
    if(saved.position!==original.position)await api('step-sources/'+id,'PUT',{stepSource:{...fields,block:saved.block}});
  }
  assert.deepEqual((await api('lessons/2767776')).lessons[0].steps,originalLesson.steps);
  for(const id of originalLesson.steps)assert.equal((await api('step-sources/'+id))['step-sources'][0].position,before.sources.find(s=>s.id===id).position);
  console.log('Original finale order restored. No steps created or removed.');
}else if(mode==='--apply'||mode==='--verify'){
  const before=JSON.parse(await readFile(dir+'/before.json','utf8')),plan=await draft();
  const expected=new Map(ids.map((id,i)=>[id,plan.finalModule.steps.find(s=>s.position===i+4).text]));
  const api=await createApi({allowWrite:(path,method,body)=>method==='PUT'&&ids.some(id=>path==='step-sources/'+id)&&body.stepSource?.lesson===2767776&&body.stepSource.cost===0});
  const current=await capture(api);
  await save('latest.json',current);
  const fixed=snapshot=>({course:pick(snapshot.course,['id','title','owner','cover','description','summary','sections','is_paid','is_public','is_enabled','price','authors']),sections:snapshot.sections.map(x=>pick(x,['id','title','position','units'])),units:snapshot.units.map(x=>pick(x,['id','lesson','section','position'])),lessons:snapshot.lessons.map(x=>pick(x,['id','title','steps']))});
  assert.ok(isDeepStrictEqual(fixed(current),fixed(before)),'Course structure or settings changed');
  const byId=new Map(before.sources.map(s=>[s.id,s]));
  for(const source of current.sources){const original=byId.get(source.id);assert.ok(original);assert.deepEqual(pick(source,['id','lesson','position','cost']),pick(original,['id','lesson','position','cost']));if(!ids.includes(source.id))assert.deepEqual(source.block,original.block,'Unrelated step changed');}
  if(mode==='--verify'){
    for(const id of ids)assert.equal(normalized(current.sources.find(s=>s.id===id).block.text),normalized(expected.get(id)));
    const result={version:recommendationsVersion,course:308151,url:'https://stepik.org/lesson/2767776/step/4?unit=2808688',updatedSteps:ids,otherStepsPreserved:current.sources.length-2,allStepIdsAndGradesPreserved:true,cards:recommendations.map(c=>({title:c.title,href:'https://stepik.org/a/'+c.id}))};
    await save('verified.json',result);
    await writeFile(root+'/next-publication.json',JSON.stringify(result,null,2)+'\n');
    console.log('Verified two updated steps. All IDs, grades, remaining steps and settings unchanged.');process.exit(0);
  }
  await readFile(dir+'/native-checks.json');
  for(const file of ['recommendations.html','recommendations.css']){
    const fetched=spawnSync('curl',['--fail','--silent','--show-error','--connect-timeout','10','--max-time','30',base+root+'/widgets/'+file+'?v='+recommendationsVersion]);assert.equal(fetched.status,0,'Hosting unavailable');
    const hash=x=>createHash('sha256').update(x).digest('hex');assert.equal(hash(fetched.stdout),hash(await readFile(root+'/widgets/'+file)),'Hosting stale');
  }
  for(const id of ids){
    const source=current.sources.find(s=>s.id===id),original=byId.get(id);
    if(normalized(source.block.text)===normalized(expected.get(id)))continue;
    assert.deepEqual(source.block,original.block,'Target edited externally');
    const journal=dir+'/intent-'+id+'.json';try{await readFile(journal);throw Error('Ambiguous prior write. Reconcile first.');}catch(e){if(e.code!=='ENOENT')throw e;}
    const latest=(await api('step-sources/'+id))['step-sources'][0];assert.deepEqual(latest.block,original.block);
    await writeFile(journal,JSON.stringify({id,old:original.block,next:expected.get(id)}),{mode:0o600,flag:'wx'});
    await api('step-sources/'+id,'PUT',{stepSource:{...pick(original,['lesson','position','cost','is_enabled','is_solutions_unlocked','max_submissions_count']),block:{...original.block,text:expected.get(id)}}});
    const saved=(await api('step-sources/'+id))['step-sources'][0];assert.equal(normalized(saved.block.text),normalized(expected.get(id)));
  }
  console.log('Saved only finale steps 4 and 5. Run --verify and --live.');
}else throw Error('Use --snapshot, --measure, --check, --apply, --verify, --live or --restore-order');
