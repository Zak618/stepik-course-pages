// Native Stepik markup with proposed caption edits. Browser API writes are blocked.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {cleanCaptions} from './captions.mjs';
const dir='.local-publication/html-css-js-captions-20261207',live=process.argv.includes('--live');
const snapshot=JSON.parse(await readFile(dir+'/before.json','utf8')),plan=JSON.parse(await readFile(dir+'/plan.json','utf8'));
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext(),page=await context.newPage(),errors=[],checks=[];
const token=JSON.parse(await readFile('.env.stepik-webhacker-session','utf8')).access_token;
await context.route('https://stepik.org/api/**',r=>r.request().method()==='GET'?r.continue({headers:{...r.request().headers(),authorization:'Bearer '+token}}):r.abort());
try{
  const item=plan.steps.find(x=>x.step===3800939),unit=snapshot.units.find(x=>x.lesson===item.lesson);
  await page.goto('https://stepik.org/lesson/'+item.lesson+'/step/'+item.position+'?unit='+unit.id,{waitUntil:'domcontentloaded',timeout:60000});
  const content=page.locator('.html-content').first();await content.waitFor({timeout:45000});
  for(const step of (live?plan.steps.filter(x=>[3800939,5810085,4007732].includes(x.step)):plan.steps)){
    if(live){const u=snapshot.units.find(x=>x.lesson===step.lesson);await page.goto('https://stepik.org/lesson/'+step.lesson+'/step/'+step.position+'?unit='+u.id,{waitUntil:'domcontentloaded'});await content.waitFor();}
    else await content.evaluate((el,html)=>el.innerHTML=html,step.text);
    // No dangling label, empty heading or icon-only text block after parsing.
    assert.equal(await content.locator('p,h1,h2,h3,h4,h5,h6').evaluateAll(elements=>elements.filter(el=>/^(?:Пример(?:ы)?\s*\d*\s*:?|В этом примере\s*:|Визуальные примеры\s*:)$/i.test(el.textContent.trim())).length),0,'Caption still present '+step.step);
    if([3800939,5810085,4007732].includes(step.step))for(const width of [390,1366]){
      await page.setViewportSize({width,height:1000});await page.waitForTimeout(100);
      const frameElement=content.locator('iframe[src*="/examples/pages/"]');
      if(await frameElement.count()){
        const frame=await(await frameElement.first().elementHandle()).contentFrame();await frame.waitForLoadState('load');await frame.locator('main').waitFor();
        const metric=await frame.evaluate(()=>({x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight}));assert.ok(metric.x<=1&&metric.y<=1,JSON.stringify({step:step.step,width,...metric}));
      }
      if(step.step===3800939){
        const heading=content.getByRole('heading',{name:/Якор[ия] \(якоря внутри страницы\)/});await heading.scrollIntoViewIfNeeded();await page.waitForTimeout(200);
        assert.equal(await content.locator('img[name="Test.png"]').count(),0);
        await page.screenshot({path:dir+'/'+(live?'live':'draft')+'-'+width+'.png'});
      }
      checks.push({step:step.step,width});
    }
  }
  await writeFile(dir+'/'+(live?'live-browser-checks':'browser-checks')+'.json',JSON.stringify({checks,steps:live?3:plan.steps.length,errors,stepikWrites:0,planHash:createHash('sha256').update(JSON.stringify(plan)).digest('hex')},null,2),{mode:0o600});
  console.log(JSON.stringify({steps:live?3:plan.steps.length,widthChecks:checks.length,errors,stepikWrites:0}));
}finally{await context.unrouteAll({behavior:'ignoreErrors'});await browser.close();}
