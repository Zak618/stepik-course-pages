// Read-only Stepik browser. All mutations are aborted, including progress updates.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {dir} from './stepik.mjs';
import {base,folder} from '../../courses/135466-html-css-js/examples/catalog/index.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext(),token=JSON.parse(await readFile('.env.stepik-webhacker-session','utf8')).access_token;
const plan=JSON.parse(await readFile(dir+'/plan.json','utf8')),snapshot=JSON.parse(await readFile(dir+'/release-before.json','utf8'));
let blockedWrites=0;
await context.route('https://stepik.org/api/**',r=>{if(r.request().method()!=='GET'){blockedWrites++;return r.abort();}return r.continue({headers:{...r.request().headers(),authorization:'Bearer '+token}});});
const live=process.argv.includes('--live');
if(!live)await context.route(base+folder+'/**',async r=>{
  const file=new URL(r.request().url()).pathname.slice('/stepik-course-pages/'.length);
  const response=await fetch('http://localhost:8850/'+file);await r.fulfill({status:response.status,body:Buffer.from(await response.arrayBuffer()),contentType:response.headers.get('content-type')||'text/plain'});
});
try{
  const page=await context.newPage(),columns=[];
  const target=plan.steps.find(s=>s.step===5810132),unit=snapshot.units.find(x=>x.lesson===target.lesson);
  await page.goto('https://stepik.org/lesson/'+target.lesson+'/step/'+target.position+'?unit='+unit.id,{waitUntil:'domcontentloaded',timeout:60000});
  const content=page.locator('.html-content').first();await content.waitFor({timeout:45000});
  if(process.argv.includes('--columns')){
    for(const width of [288,320,360,390,430,480,580,640,760,767,768,769,800,900,960,991,992,1024,1099,1100,1198,1280,1366,1440,1920]){
      await page.setViewportSize({width,height:1000});await page.waitForTimeout(80);columns.push({width,column:await content.evaluate(el=>el.clientWidth)});
    }
    await writeFile(dir+'/native-columns.json',JSON.stringify(columns,null,2),{mode:0o600});console.log(JSON.stringify(columns));
  }else{
    const checks=[];
    for(const id of [5810132,3803069,4667224,4536761,4008046,4008694]){
      const item=plan.steps.find(s=>s.step===id),unit=snapshot.units.find(x=>x.lesson===item.lesson);
      if(live){await page.goto('https://stepik.org/lesson/'+item.lesson+'/step/'+item.position+'?unit='+unit.id,{waitUntil:'domcontentloaded'});await content.waitFor();}
      else await content.evaluate((el,text)=>el.innerHTML=text,item.text);
      const iframe=content.locator('iframe[src*="/examples/pages/"]');await iframe.waitFor();
      const frame=await(await iframe.elementHandle()).contentFrame();await frame.waitForLoadState('load');await frame.locator('main').waitFor();await frame.locator('.result-status').getByText('Код запущен',{exact:true}).waitFor();
      for(const width of [320,390,768,769,1024,1366]){
        await page.setViewportSize({width,height:1000});await iframe.scrollIntoViewIfNeeded();await page.waitForTimeout(180);
        const metrics=await frame.evaluate(()=>({width:innerWidth,height:innerHeight,bottom:Math.ceil(document.querySelector('main').getBoundingClientRect().bottom),x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight}));
        assert.ok(metrics.x<=1&&metrics.y<=1&&metrics.bottom<=metrics.height+1,JSON.stringify({id,width,...metrics}));
        assert.ok(await frame.locator('.error-message').isHidden(),'Runtime error in native iframe '+id);
        checks.push({id,width,...metrics});
        if([5810132,4667224].includes(id)&&[390,1366].includes(width))await page.screenshot({path:dir+'/checks/'+(live?'live':'native')+'-'+id+'-'+width+'.png'});
      }
      if(live&&id===5810132){
        const result=frame.childFrames()[0];await result.locator('button').click();await page.waitForTimeout(100);
        assert.equal(await result.locator('#message').innerText(),'Кнопка была нажата!');
      }
      if(live&&id===4008694){
        const result=frame.childFrames()[0];await result.locator('[name=username]').fill('Анна');await result.locator('[name=password]').fill('fictional');await result.locator('button').click();await page.waitForTimeout(100);
        assert.equal(await result.locator('#message').innerText(),'Здравствуйте, Анна!');assert.equal(await result.evaluate(()=>location.href),'about:srcdoc');
      }
    }
    await writeFile(dir+'/checks/'+(live?'live':'native')+'.json',JSON.stringify({checks,blockedWrites,stepikWrites:0},null,2),{mode:0o600});
    console.log(JSON.stringify({checks:checks.length,live,blockedWrites,stepikWrites:0}));
  }
}finally{await context.unrouteAll({behavior:'ignoreErrors'});await browser.close();}
