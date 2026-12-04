import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {sceneHeights} from '../../courses/308151-vue-pro/promo/content.mjs';
import {folder} from './build.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir='.local-publication/vue-pro-promo-20261204';
await mkdir(dir,{recursive:true,mode:0o700});
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext();
const page=await context.newPage(),results=[],errors=[],failedAssets=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&!response.url().endsWith('/favicon.ico'))failedAssets.push({status:response.status(),url:response.url()});});
try{
  for(const reducedMotion of ['no-preference','reduce']){
    await page.emulateMedia({reducedMotion});
    for(const [scene,height]of Object.entries(sceneHeights))for(const width of [288,320,390,480,650,1000]){
      await page.setViewportSize({width,height});
      await page.goto(`http://127.0.0.1:8849/${folder}/scenes/${scene}.html`,{waitUntil:'load'});
      await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(130);
      const metrics=await page.evaluate(()=>{
        const box=document.querySelector('main').getBoundingClientRect();
        const outside=[...document.querySelectorAll('.component,.vue-core,.app-window,.state-card,.pinia-core,.total-card,.release-tile,.published-window')].filter(el=>{
          const b=el.getBoundingClientRect();return b.left<box.left-2||b.right>box.right+2||b.top<box.top-2||b.bottom>box.bottom+2;
        }).map(el=>el.className);
        return {x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight,outside,buttons:document.querySelectorAll('button,a,input').length};
      });
      assert.ok(metrics.x<=1&&metrics.y<=1,JSON.stringify({scene,width,reducedMotion,...metrics}));
      assert.deepEqual(metrics.outside,[],JSON.stringify({scene,width,reducedMotion,...metrics}));
      assert.equal(metrics.buttons,0);results.push({scene,width,reducedMotion,...metrics});
      if(reducedMotion==='no-preference'&&[390,650].includes(width))await page.screenshot({path:`${dir}/${scene}-${width}.png`});
    }
  }
  await page.emulateMedia({reducedMotion:'no-preference'});await page.setViewportSize({width:650,height:310});
  await page.goto(`http://127.0.0.1:8849/${folder}/scenes/state.html`,{waitUntil:'load'});
  const first=await page.locator('[data-quantity]').first().innerText();await page.waitForTimeout(4200);
  assert.notEqual(await page.locator('[data-quantity]').first().innerText(),first,'Automatic numeric animation');
  assert.equal(await page.locator('[data-total]').innerText(),'1 170 ₽');
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('[data-total]').textContent==='780 ₽');assert.equal(await page.locator('[data-total]').innerText(),'780 ₽');
  assert.ok(await page.locator('html').evaluate(e=>e.hasAttribute('data-paused')));
  await page.goto('http://127.0.0.1:8849/',{waitUntil:'load'});
  assert.ok(await page.locator('header').evaluate(el=>getComputedStyle(el).display==='flex'),'Preview stylesheet loaded');
  for(const el of await page.locator('iframe').all()){
    await el.scrollIntoViewIfNeeded();const frame=await(await el.elementHandle()).contentFrame();
    await frame.locator('main').waitFor();await frame.waitForLoadState('load');
  }
  for(const width of [320,390,800,1366]){
    await page.setViewportSize({width,height:1000});await page.waitForTimeout(200);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if([390,1366].includes(width))await page.screenshot({path:`${dir}/preview-${width}.png`,fullPage:true});
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  const stateElement=page.locator('iframe[src*="state.html"]');await stateElement.scrollIntoViewIfNeeded();
  const stateFrame=await(await stateElement.elementHandle()).contentFrame();
  await stateFrame.waitForFunction(()=>!document.documentElement.hasAttribute('data-paused'));
  await page.evaluate(()=>window.scrollTo(0,0));
  await stateFrame.waitForFunction(()=>document.documentElement.hasAttribute('data-paused'));
  const paused=await stateFrame.locator('[data-total]').innerText();await page.waitForTimeout(4200);
  assert.equal(await stateFrame.locator('[data-total]').innerText(),paused,'Offscreen timer paused');
  await page.setViewportSize({width:390,height:360});
  await page.goto(`http://127.0.0.1:8849/${folder}/scenes/projects.html`,{waitUntil:'load'});
  await page.waitForTimeout(7800);
  assert.ok(await page.locator('.events').evaluate(el=>Number(getComputedStyle(el).opacity)>.9),'Second project appears automatically');
  assert.ok(await page.locator('.delivery').evaluate(el=>Number(getComputedStyle(el).opacity)<.1));
  await page.screenshot({path:dir+'/projects-mobile-second.png'});
  assert.deepEqual(failedAssets,[],'Public preview assets loaded');
  const response=await context.request.get('http://127.0.0.1:8849/.env.stepik-webhacker-session');assert.equal(response.status(),404);
  assert.deepEqual(errors,[]);
  await writeFile(dir+'/local-checks.json',JSON.stringify({results,automaticValues:true,automaticMobileProjects:true,offscreenPaused:true,reducedMotion:true,privateFilesBlocked:true,errors},null,2),{mode:0o600});
  console.log(JSON.stringify({sceneChecks:results.length,previewWidths:4,automaticValues:true,automaticMobileProjects:true,offscreenPaused:true,reducedMotion:true,errors}));
}finally{await browser.close();}
