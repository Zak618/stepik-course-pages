// Render inside Stepik's real lesson shell. DOM-only preview before publication.
// --live verifies the saved steps after publication. No API mutations in either mode.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const dir = '.local-publication/vue-pro-draft-20261204';
const plan = JSON.parse(await readFile(dir+'/draft.json','utf8'));
const live = process.argv.includes('--live');
let publication;
if(live) publication = JSON.parse(await readFile(dir+'/verified.json','utf8'));
const session = JSON.parse(await readFile('.env.stepik-webhacker-session','utf8'));
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
const checks = [], errors = [];
try {
  const context = await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('https://stepik.org/api/**',route => route.request().method()==='GET' ? route.continue({headers:{...route.request().headers(),authorization:'Bearer '+session.access_token}}) : route.abort());
  if(!live) await context.route('https://zak618.github.io/stepik-course-pages/**',async route => {
    const path = new URL(route.request().url()).pathname.slice('/stepik-course-pages'.length);
    const response = await fetch('http://localhost:8848'+path);
    await route.fulfill({status:response.status,headers:{'content-type':response.headers.get('content-type') || 'text/plain'},body:Buffer.from(await response.arrayBuffer())});
  });
  const page = await context.newPage();
  page.on('response',response => {if(response.status()>=400 && response.url().includes('zak618.github.io')) errors.push({url:response.url(),status:response.status()});});
  const targets = [
    {group:'introduction',lesson:2745495,unit:2786065,pages:plan.introduction},
    {group:'finale',lesson:publication?.finale.lesson,unit:publication?.finale.unit,pages:plan.finalModule.steps},
  ];
  for(const target of targets) {
    if(!live && target.group==='finale') {target.lesson=2745495;target.unit=2786065;}
    for(const width of live ? [390,1366] : [320,390,768,769,1024,1366]) {
      await page.setViewportSize({width,height:1000});
      if(!live) {
        await page.goto(`https://stepik.org/lesson/${target.lesson}/step/1?unit=${target.unit}`,{waitUntil:'domcontentloaded'});
        await page.locator('.html-content').first().waitFor({timeout:45000});
      }
      for(const item of target.pages) {
        if(live) {
          await page.goto(`https://stepik.org/lesson/${target.lesson}/step/${item.position}?unit=${target.unit}`,{waitUntil:'domcontentloaded'});
          await page.locator('.html-content').first().waitFor({timeout:45000});
        } else await page.locator('.html-content').first().evaluate((el,html)=>{el.innerHTML=html;},item.text);
        const expectedFrames=[...item.text.matchAll(/<iframe\b/g)].length;
        await page.waitForFunction(expected=>document.querySelector('.html-content')?.querySelectorAll('iframe').length===expected,expectedFrames);
        const iframe = page.locator('.html-content').first().locator('iframe');
        if(await iframe.count()) {
          const frame = await iframe.elementHandle().then(handle=>handle.contentFrame());
          await frame.waitForLoadState('load',{timeout:30000});
          await frame.evaluate(()=>document.fonts.ready);
          await frame.waitForTimeout(100);
          await frame.locator('main').waitFor({timeout:30000});
          const inside = await frame.evaluate(()=>({height:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth,viewport:innerWidth,mainBottom:document.querySelector('main').getBoundingClientRect().bottom}));
          const outside = await iframe.boundingBox();
          assert.ok(inside.height<=outside.height+1,`${target.group}/${item.slug} ${width} clipped ${inside.height}/${outside.height}`);
          assert.ok(inside.width<=inside.viewport+1,`${target.group}/${item.slug} horizontal overflow`);
          assert.ok(inside.mainBottom<=outside.height+1,`${target.group}/${item.slug} ${width}px hidden content ${JSON.stringify({inside,outside})}`);
          checks.push({group:target.group,step:item.slug,viewport:width,column:outside.width,height:outside.height});
        } else checks.push({group:target.group,step:item.slug,viewport:width,nativeText:true});
        const dimensions = await page.locator('.html-content').first().evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
        assert.ok(dimensions.scroll<=dimensions.width+1,`${item.slug} native text overflow`);
        if((width===1366 || width===390) && ['01-welcome','02-project','03-telegram','01-finish','04-next'].includes(item.slug)) await page.screenshot({path:dir+`/${live?'live':'native'}-${target.group}-${item.slug}-${width}.png`,fullPage:true});
      }
    }
  }
  assert.deepEqual(errors,[]);
  await writeFile(dir+`/${live?'live':'native'}-checks.json`,JSON.stringify({checks,errors,mode:live?'saved-steps':'dom-only',stepikWrites:0},null,2),{mode:0o600});
  console.log(JSON.stringify({mode:live?'saved-steps':'dom-only',checked:checks.length,errors,stepikWrites:0}));
} finally {await browser.close();}
