// Complete, GET-only inventory. Private snapshots can include assessment data.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createApi,capture,dir} from './stepik.mjs';
await mkdir(dir,{recursive:true,mode:0o700});
let snapshot;
try{snapshot=JSON.parse(await readFile(dir+'/before.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;snapshot=await capture(await createApi());await writeFile(dir+'/before.json',JSON.stringify(snapshot,null,2),{mode:0o600,flag:'wx'});}
if(process.argv.includes('--baseline')){
  try{await readFile(dir+'/release-before.json');console.log('Release baseline already exists, preserved');}
  catch(error){if(error.code!=='ENOENT')throw error;const fresh=await capture(await createApi());await writeFile(dir+'/release-before.json',JSON.stringify(fresh,null,2),{mode:0o600,flag:'wx'});console.log('Captured release baseline, Stepik unchanged');}
}
const strip=s=>s.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const frames=[],steps=[],hashes=new Map();
for(const section of snapshot.sections)for(const unitId of section.units){
  const unit=snapshot.units.find(u=>u.id===unitId),lesson=snapshot.lessons.find(l=>l.id===unit.lesson);
  for(const source of snapshot.sources.filter(s=>s.lesson===lesson.id).sort((a,b)=>a.position-b.position)){
    const text=source.block.text||'',plain=strip(text),embedded=[...text.matchAll(/<iframe\b[^>]*>/gi)].map(m=>m[0]);
    const item={section:section.position,module:section.title,lesson:lesson.id,lessonPosition:unit.position,title:lesson.title,id:source.id,position:source.position,type:source.block.name,cost:source.cost,url:`https://stepik.org/lesson/${lesson.id}/step/${source.position}?unit=${unit.id}`,frames:[],plain,codeBlocks:(text.match(/<(?:pre|code)\b/gi)||[]).length};
    for(const tag of embedded){
      const src=(tag.match(/\bsrc=["']([^"']*)["']/i)||[])[1]?.replaceAll('&amp;','&')||'',height=(tag.match(/\bheight=["']([^"']*)["']/i)||[])[1];
      frames.push({step:source.id,lesson:lesson.id,title:lesson.title,position:source.position,url:item.url,src,height});item.frames.push(src);
    }
    const fingerprint=createHash('sha256').update(text).digest('hex');if(!hashes.has(fingerprint))hashes.set(fingerprint,[]);hashes.get(fingerprint).push(source.id);
    steps.push(item);
  }
}
const groups=Object.entries(Object.groupBy?Object.groupBy(frames,f=>f.src):frames.reduce((o,f)=>((o[f.src]??=[]).push(f),o),{})).map(([src,list])=>({src,count:list.length,steps:list.map(f=>f.step)})).sort((a,b)=>b.count-a.count);
const report={course:135466,modules:snapshot.sections.length,lessons:snapshot.lessons.length,steps:steps.length,frames,frameGroups:groups,repeatedSteps:[...hashes.values()].filter(ids=>ids.length>1),inventory:steps};
await writeFile(dir+'/audit.json',JSON.stringify(report,null,2),{mode:0o600});
await writeFile(dir+'/inventory.txt',steps.map(s=>`${s.section}.${s.lessonPosition}.${s.position} [${s.id}] ${s.title} (${s.type}, ${s.cost})\n${s.frames.map(x=>'FRAME '+x).join('\n')}\n${s.plain}\n`).join('\n'),{mode:0o600});
console.log(JSON.stringify({course:snapshot.course.title,modules:report.modules,lessons:report.lessons,steps:report.steps,frames:frames.length,frameGroups:groups,repeatedStepGroups:report.repeatedSteps.length,stepikWrites:0},null,2));
