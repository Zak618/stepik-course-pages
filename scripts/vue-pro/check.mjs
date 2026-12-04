// Browser checks against the local draft only. Never sends answers or API writes.
import {readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const root = 'courses/308151-vue-pro';
const manifest = JSON.parse(await readFile(root + '/manifest.json','utf8'));
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
const errors = [], checks = [], samples = [];
try {
  for (const width of [1366,768,390,320]) {
    const page = await browser.newPage({viewport:{width,height:960},reducedMotion:'reduce'});
    page.on('pageerror',error => errors.push({width,error:error.message}));
    page.on('response',response => { if (response.status() >= 400) errors.push({width,url:response.url(),status:response.status()}); });
    for (const group of manifest.groups) for (const item of group.pages) {
      await page.goto('http://localhost:8848' + item.url);
      await page.waitForTimeout(130);
      const state = await page.evaluate(() => ({width:innerWidth,scroll:document.documentElement.scrollWidth,frames:[...document.querySelectorAll('iframe')].map(frame => ({src:frame.src.split('/').at(-1),height:frame.clientHeight,scroll:frame.contentDocument?.documentElement.scrollHeight,width:frame.clientWidth,scrollWidth:frame.contentDocument?.documentElement.scrollWidth}))}));
      assert.ok(state.scroll <= width + 1, item.url + ' page horizontal overflow');
      for (const frame of state.frames) {
        assert.ok(frame.scrollWidth <= frame.width + 1, `${item.url} ${frame.src} horizontal overflow`);
        assert.ok(frame.scroll <= frame.height + 1, `${item.url} ${frame.src} vertical clipping ${frame.scroll}/${frame.height}`);
      }
      checks.push({width,group:group.id,step:item.slug,frames:state.frames});
      if (item.slug === '01-welcome' || item.slug === '02-project' || item.slug === '01-finish' || item.slug === '04-next' || item.slug === '05-map') await page.screenshot({path:'.local-publication/vue-pro-draft-20261204/' + group.id + '-' + item.slug + '-' + width + '.png',fullPage:true});
    }
    await page.goto('http://localhost:8848/' + root + '/introduction/02-project.html');
    const demo = page.frameLocator('iframe');
    await demo.locator('[data-add="0"]').click();
    await demo.locator('[data-add="1"]').click();
    assert.match(await demo.locator('[data-total]').textContent(), /840/);
    assert.equal(await demo.locator('[data-count]').textContent(),'2');
    checks.push({width,cartTotal:840});
    await page.goto('http://localhost:8848/' + root + '/modules/13-next/02-feedback.html');
    await page.locator('textarea').fill('Нравятся примеры. Хотелось бы больше заданий про формы.');
    assert.equal(await page.locator('textarea').inputValue(),'Нравятся примеры. Хотелось бы больше заданий про формы.');
    await page.close();
  }
  const page = await browser.newPage({viewport:{width:1000,height:1000}});
  await page.goto('http://localhost:8848/' + root + '/introduction/05-map.html');
  const map = page.frameLocator('iframe');
  await map.locator('#course-search').fill('Go-шечка Pro MAX');
  await map.locator('.list-course[data-course="305734"]').click();
  assert.equal(await map.locator('#course-link').getAttribute('href'),'https://stepik.org/a/305734');
  await map.locator('#save-course').click();
  assert.equal(await map.locator('#save-course').getAttribute('aria-pressed'),'true');
  await map.locator('#save-course').click();
  assert.equal(await map.locator('#save-course').getAttribute('aria-pressed'),'false');
  await map.locator('#dialog-close').click();
  await map.locator('#course-search').fill('Vue (pro)');
  await map.locator('.list-course[data-course="308151"]').click();
  assert.equal(await map.locator('#course-link').getAttribute('href'),'https://stepik.org/course/308151/promo');
  await map.locator('#dialog-close').click();
  checks.push({mapSearch:true,affiliateLink:true,vueCourse:true,saveRoute:true});
  for (const width of [1000,768,600,390,320,288]) {
    await page.setViewportSize({width,height:900});
    for (const name of ['welcome','assembly','telegram','journey','api','recommendations']) {
      await page.goto('http://localhost:8848/' + root + '/widgets/' + name + '.html');
      await page.waitForTimeout(80);
      const size = await page.locator('main').evaluate(el => ({height:Math.ceil(el.getBoundingClientRect().height + el.getBoundingClientRect().top + 4),width:innerWidth,scroll:document.documentElement.scrollWidth}));
      assert.ok(size.scroll <= width + 1, name + ' narrow overflow');
      samples.push({width,name,...size});
    }
  }
  await page.goto('http://localhost:8848/' + root + '/widgets/assembly.html');
  assert.equal(await page.locator('.assembly').evaluate(el => el.classList.contains('assembled')),false);
  await page.waitForTimeout(3200);
  assert.equal(await page.locator('.assembly').evaluate(el => el.classList.contains('assembled')),true);
  assert.match(await page.locator('[data-total]').textContent(),/390/);
  for (const path of ['/.env.stepik','/.local-publication/vue-pro-draft-20261204/snapshot.json','/' + root + '/content.mjs']) {
    const response = await page.request.get('http://localhost:8848' + path);
    assert.equal(response.status(),404,'Private path exposed');
  }
  await page.close();
  assert.deepEqual(errors,[]);
  await writeFile('.local-publication/vue-pro-draft-20261204/browser-checks.json',JSON.stringify({checks,samples,errors,stepikWrites:0},null,2),{mode:0o600});
  console.log(JSON.stringify({checkedPages:checks.length,samples:samples.length,errors,stepikWrites:0}));
} finally {await browser.close();}
