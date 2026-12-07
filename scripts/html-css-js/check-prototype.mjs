// Browser-only checks. No Stepik credentials, API access or mutations.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir='.local-publication/html-css-js-examples-20261207/prototype';
await mkdir(dir,{recursive:true,mode:0o700});
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext(),page=await context.newPage(),errors=[],failed=[],checks=[];
page.on('pageerror',error=>{if(!error.message.includes('Unexpected token')&&!error.message.includes('Blocked a frame'))errors.push(error.message);});
page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))failed.push(r.url());});
try{
  await page.goto('http://localhost:8850/',{waitUntil:'load'});
  const widget=page.frameLocator('#example'),result=widget.frameLocator('.result');
  await widget.locator('.result-status').getByText('Код запущен',{exact:true}).waitFor();
  assert.match(await result.locator('#message').innerText(),/ничего не произошло/);
  await result.locator('button').click();assert.equal(await result.locator('#message').innerText(),'Получилось! Обработчик сработал.');checks.push('real onclick');
  await widget.locator('[data-language="js"]').click();
  const initial=await widget.locator('.source').inputValue();await widget.locator('.source').fill(initial.replace('Получилось! Обработчик сработал.','Это мой текст'));
  assert.ok(await widget.locator('.modified').isVisible());
  await widget.locator('.run').click();await result.locator('button').click();assert.equal(await result.locator('#message').innerText(),'Это мой текст');checks.push('editable JavaScript');
  await widget.locator('.reset').click();await result.locator('button').click();assert.equal(await result.locator('#message').innerText(),'Получилось! Обработчик сработал.');checks.push('reset source and state');
  await widget.locator('[data-variant="inline"]').click();await result.locator('button').click();assert.equal(await result.locator('button').innerText(),'Готово');assert.ok(await result.locator('button').isDisabled());checks.push('inline this and disabled');
  await widget.locator('.reset').click();assert.ok(await result.locator('button').isEnabled());
  await widget.locator('[data-variant="arguments"]').click();await result.getByRole('button',{name:'Поздороваться'}).click();assert.equal(await result.locator('#message').innerText(),'Привет!');await result.getByRole('button',{name:'Попрощаться'}).click();assert.equal(await result.locator('#message').innerText(),'Пока!');checks.push('two arguments');
  await widget.locator('[data-language="html"]').click();const html=await widget.locator('.source').inputValue();await widget.locator('.source').fill(html.replace('Поздороваться','Приветствовать'));await widget.locator('.source').press('Control+Enter');assert.equal(await result.getByRole('button',{name:'Приветствовать'}).count(),1);checks.push('editable HTML and shortcut');
  await widget.locator('[data-language="css"]').click();await widget.locator('.source').fill('body { color: rgb(1, 2, 3); } button { background: rgb(12, 34, 56); }');await widget.locator('.run').click();assert.equal(await result.locator('button').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(12, 34, 56)');checks.push('editable CSS');
  await widget.locator('[data-language="js"]').click();await widget.locator('.source').fill("console.log('Проверка', 42);");await widget.locator('.run').click();await widget.locator('.console-output').getByText('Проверка 42',{exact:true}).waitFor();checks.push('actual console');
  await widget.locator('.source').fill('const broken = ;');await widget.locator('.run').click();await widget.locator('.error-message').waitFor();assert.match(await widget.locator('.error-message').innerText(),/Unexpected token/);checks.push('syntax error feedback');
  await widget.locator('.source').fill('parent.document.body.innerHTML = "changed";');await widget.locator('.run').click();await widget.locator('.error-message').waitFor();assert.match(await widget.locator('.error-message').innerText(),/Blocked a frame/);assert.ok(await widget.locator('.playground').isVisible());checks.push('isolated learner code');
  await widget.locator('.reset').click();await widget.locator('[data-variant="function"]').click();
  for(const width of [288,320,390,768,1024,1366]){
    await page.setViewportSize({width,height:1050});await page.waitForTimeout(200);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const metrics=await widget.locator('main').evaluate(el=>({width:innerWidth,scroll:document.documentElement.scrollWidth,height:Math.ceil(el.getBoundingClientRect().bottom),viewport:innerHeight}));
    assert.ok(metrics.scroll<=metrics.width+1&&metrics.height<=metrics.viewport+1,JSON.stringify({width,...metrics}));
    if([390,1366].includes(width))await page.screenshot({path:dir+'/preview-'+width+'.png',fullPage:true});
    checks.push({responsiveWidth:width,...metrics});
  }
  await widget.locator('[data-variant="function"]').focus();await page.keyboard.press('ArrowRight');assert.equal(await widget.locator('[data-variant="inline"]').getAttribute('aria-selected'),'true');checks.push('keyboard tabs');
  for(const path of ['/.env.stepik-webhacker-session','/.local-publication/html-css-js-examples-20261207/before.json','/scripts/html-css-js/audit.mjs'])assert.equal((await context.request.get('http://localhost:8850'+path)).status(),404);
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  await writeFile(dir+'/checks.json',JSON.stringify({checks,errors,failed,stepikWrites:0},null,2),{mode:0o600});
  console.log(JSON.stringify({checks:checks.length,errors,failed,stepikWrites:0}));
}finally{await browser.close();}
