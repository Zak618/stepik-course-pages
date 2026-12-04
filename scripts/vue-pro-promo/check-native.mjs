// Browser requests to Stepik are GET-only, including in live verification.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {courseFields,publicFiles,folder,base} from './build.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const live=process.argv.includes('--live'),dir='.local-publication/vue-pro-promo-20261204';
const token=JSON.parse(await readFile('.env.stepik-webhacker-session','utf8')).access_token;
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server','--disable-features=OverlayScrollbar']});
const context=await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block',bypassCSP:true});
if(!live)await context.route(base+folder+'/**',async route=>{
  const file=new URL(route.request().url()).pathname.split(folder+'/')[1];assert.ok(publicFiles.includes(file));
  await route.fulfill({body:await readFile(folder+'/'+file),contentType:file.endsWith('.css')?'text/css':file.endsWith('.js')?'text/javascript':'text/html'});
});
await context.route('https://stepik.org/api/**',async route=>{
  if(route.request().method()!=='GET')return route.abort();
  const headers={...route.request().headers(),authorization:'Bearer '+token};
  if(live)return route.continue({headers});
  const response=await route.fetch({headers});
  if(new URL(route.request().url()).pathname.includes('/courses')){
    const data=await response.json();for(const course of data.courses||[])if(course.id===308151)Object.assign(course,courseFields());
    return route.fulfill({response,json:data});
  }
  return route.fulfill({response});
});
const page=await context.newPage(),results=[];
try{
  await page.goto('https://stepik.org/course/308151/promo',{waitUntil:'domcontentloaded',timeout:60000});
  const description=page.locator('.course-promo__description');
  await description.locator('iframe').first().waitFor({timeout:45000});
  assert.equal(await description.locator('iframe').count(),4);
  assert.ok(!/На связи|локалхост|Карточка передала|★|✦|✧/.test(await description.innerText()));
  assert.ok((await description.innerText()).includes('Часть материалов пересекается'));
  for(const width of [320,390,800,1025,1366,1618]){
    await page.setViewportSize({width,height:1000});await page.waitForTimeout(250);
    for(const element of await description.locator('iframe').all()){
      await element.scrollIntoViewIfNeeded();
      const frame=await(await element.elementHandle()).contentFrame();
      await frame.waitForLoadState('load',{timeout:30000});await frame.locator('main').waitFor();await frame.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);
      const metrics=await frame.evaluate(()=>({width:innerWidth,height:innerHeight,x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight}));
      assert.ok(metrics.x<=1&&metrics.y<=1,JSON.stringify({viewport:width,...metrics}));
      const ancestors=await element.evaluate(el=>{const result=[];for(let node=el.parentElement;node&&node!==document.body;node=node.parentElement){const s=getComputedStyle(node);if(['auto','scroll'].includes(s.overflowY)&&node.scrollHeight>node.clientHeight+1)result.push(node.className);}return result;});
      assert.deepEqual(ancestors,[],'Separate parent scrollbar');
      assert.ok(await description.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Description overflow');
      results.push({viewport:width,scene:new URL(await element.getAttribute('src')).pathname.split('/').pop(),...metrics});
    }
    if([390,1618].includes(width)){
      await description.locator('iframe').first().scrollIntoViewIfNeeded();
      // Allow Chrome to composite the previously offscreen cross-origin frame.
      await page.waitForTimeout(300);
      await page.screenshot({path:dir+'/'+(live?'live':'native-preview')+'-'+width+'.png'});
    }
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  const state=description.locator('iframe[src*="state.html"]');await state.scrollIntoViewIfNeeded();
  const animated=await(await state.elementHandle()).contentFrame();
  await animated.waitForFunction(()=>!document.documentElement.hasAttribute('data-paused'));
  const initial=await animated.locator('[data-total]').innerText();await page.waitForTimeout(4300);
  assert.notEqual(await animated.locator('[data-total]').innerText(),initial,'Animation runs inside real Stepik');
  await writeFile(dir+'/'+(live?'live':'native')+'-checks.json',JSON.stringify({live,stepikWrites:0,automaticValues:true,results},null,2),{mode:0o600});
  console.log(JSON.stringify({live,frames:4,checks:results.length,automaticValues:true,innerScrolls:0,outerScrolls:0}));
}finally{await context.unrouteAll({behavior:'ignoreErrors'});await browser.close();}
