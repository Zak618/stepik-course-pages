// GET-only snapshot of the current course and curriculum before promo changes.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createApi,capture} from '../vue-pro/stepik.mjs';
const dir='.local-publication/vue-pro-promo-20261204';
await mkdir(dir,{recursive:true,mode:0o700});
try {await readFile(dir+'/snapshot.json');console.log('Using existing promo baseline');process.exit(0);} catch(e){if(e.code!=='ENOENT')throw e;}
const snapshot=await capture(await createApi());
assert.equal(snapshot.course.id,308151);assert.equal(snapshot.sections.length,13);assert.equal(snapshot.lessons.length,72);
await writeFile(dir+'/snapshot.json',JSON.stringify(snapshot,null,2),{mode:0o600,flag:'wx'});
console.log(JSON.stringify({course:snapshot.course.title,modules:13,lessons:72,sources:snapshot.sources.length,stepikWrites:0}));
