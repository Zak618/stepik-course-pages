// Read-only layout measurements, including the current Stepik lesson column.
import {readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
const dir = '.local-publication/vue-pro-draft-20261204';
const names = ['welcome','assembly','telegram','journey','api','recommendations'];
const nativeWidths = [];
const measurements = {};
try {
  if(process.argv.includes('--reuse-measurements')) {
    const previous=JSON.parse(await readFile(dir+'/layout.json','utf8'));
    nativeWidths.push(...previous.nativeWidths);
    Object.assign(measurements,previous.measurements);
  } else {
  const session = JSON.parse(await readFile('.env.stepik-webhacker-session','utf8'));
  const native = await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'});
  await native.route('https://stepik.org/api/**',route => route.request().method() === 'GET' ? route.continue({headers:{...route.request().headers(),authorization:'Bearer ' + session.access_token}}) : route.abort());
  const page = await native.newPage();
  await page.goto('https://stepik.org/lesson/2745495/step/1?unit=2786065',{waitUntil:'domcontentloaded'});
  await page.locator('.html-content').first().waitFor({timeout:45000});
  for (const viewport of [288,320,360,390,430,480,580,640,760,767,768,769,800,900,960,991,992,1024,1099,1100,1198,1280,1366,1440,1600,1920]) {
    await page.setViewportSize({width:viewport,height:1000});
    await page.waitForTimeout(300);
    nativeWidths.push({viewport,width:Math.floor((await page.locator('.html-content').first().boundingBox()).width)});
  }
  await native.close();
  const widths = [...new Set([256,272,288,320,358,390,398,430,448,479,480,481,512,548,580,599,600,601,608,640,672,700,728,735,736,768,799,800,850,898,940,980,1022,...nativeWidths.map(s => s.width)])].sort((a,b) => a-b);
  const local = await browser.newContext({reducedMotion:'reduce'});
  for (const name of names) {
    const panel = await local.newPage();
    await panel.goto('http://localhost:8848/courses/308151-vue-pro/widgets/' + name + '.html?embed=1');
    measurements[name] = [];
    for (const width of widths) {
      await panel.setViewportSize({width,height:900});
      await panel.waitForTimeout(70);
      const height = await panel.locator('main').evaluate(el => Math.ceil(el.getBoundingClientRect().top + el.getBoundingClientRect().height + 5));
      measurements[name].push({width,height});
    }
    await panel.close();
  }
  }
  const nativeWidthAt = viewport => {
    if (viewport <= nativeWidths[0].viewport) return viewport - 32;
    for (let i=1;i<nativeWidths.length;i++) if (viewport <= nativeWidths[i].viewport) {
      const a=nativeWidths[i-1],b=nativeWidths[i];
      return Math.floor(a.width + (b.width-a.width)*(viewport-a.viewport)/(b.viewport-a.viewport));
    }
    return nativeWidths.at(-1).width;
  };
  const frames = {map:[{width:288,height:840},{width:1920,height:840}]};
  for (const name of names) {
    const points = measurements[name], all = [];
    for (let viewport=288;viewport<=1920;viewport++) {
      const column = Math.max(256,nativeWidthAt(viewport));
      const upper = points.findIndex(p => p.width >= column);
      const index = upper < 0 ? points.length - 1 : upper;
      // A conservative bound across line-wrap breakpoints avoids inner scrollbars.
      const height = Math.max(points[index].height,points[Math.max(0,index-1)].height) + 10;
      all.push({width:viewport,height});
    }
    frames[name] = all.filter((p,i) => !i || i===all.length-1 || p.height!==all[i-1].height || p.height!==all[i+1].height);
    assert.ok(frames[name].every(p => p.height < (name==='recommendations'?1500:900)));
  }
  await writeFile(dir + '/layout.json',JSON.stringify({nativeWidths,measurements,frames,stepikWrites:0},null,2),{mode:0o600});
  console.log(JSON.stringify({nativeWidths:nativeWidths.length,panels:names.length,ranges:Object.fromEntries(Object.entries(frames).map(([key,value]) => [key,[Math.min(...value.map(p=>p.height)),Math.max(...value.map(p=>p.height))]])),stepikWrites:0}));
} finally {await browser.close();}
