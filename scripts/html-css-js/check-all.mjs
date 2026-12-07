// Local browser checks, no Stepik session and no mutations.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {examples,folder} from '../../courses/135466-html-css-js/examples/catalog/index.mjs';
import {dir} from './stepik.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const measuring=process.argv.includes('--measure'),checks=[],issues=[],layout={},heights={};
const widths=[256,288,358,481,608,708,728,735,736,760,761,799,800,898,980,1022];
const viewportColumns=JSON.parse(await readFile(dir+'/native-columns.json','utf8')).map(x=>[x.width,x.column]);
function columnAt(viewport){for(let i=1;i<viewportColumns.length;i++){const a=viewportColumns[i-1],b=viewportColumns[i];if(viewport<=b[0])return Math.floor(a[1]+(b[1]-a[1])*(viewport-a[0])/(b[0]-a[0]));}return viewportColumns.at(-1)[1];}
await mkdir(dir+'/checks',{recursive:true,mode:0o700});
try{
  let cursor=0;
  await Promise.all(Array.from({length:4},async()=>{
    const page=await browser.newPage({viewport:{width:1022,height:1300}});page.setDefaultTimeout(5000);
    page.on('pageerror',error=>issues.push({step:page.url().split('/').at(-1),error:error.message}));
    while(cursor<examples.length){
      const item=examples[cursor++];
      try{
        await page.goto('http://localhost:8850/'+folder+'/pages/'+item.step+'.html',{waitUntil:'load'});
        let maxPreview=item.previewHeight||260;
        for(const variant of item.variants){
          if(item.variants.length>1)await page.locator('[data-variant="'+variant.id+'"]').click();
          await page.locator('.result-status').getByText('Код запущен',{exact:true}).waitFor();
          assert.ok(await page.locator('.error-message').isHidden(),item.step+' '+variant.label);
          if(variant.expectLogs){const logs=await page.locator('.console-output').innerText();for(const expected of variant.expectLogs)assert.ok(logs.includes(expected),item.step+' expected '+expected+' got '+logs);}
          assert.equal(await page.locator('.source').inputValue(),variant[item.defaultLanguage||'html']);
          const result=page.frames().find(frame=>frame!==page.mainFrame());await result.waitForLoadState('load');
          for(const width of (item.presentation==='console'?[]:measuring?[256,481,1022]:[256,1022])){
            await page.setViewportSize({width,height:1500});await page.waitForTimeout(45);
            const inner=await result.evaluate(()=>({content:Math.ceil(document.body.getBoundingClientRect().bottom+4),width:innerWidth,scroll:document.documentElement.scrollWidth}));
            assert.ok(inner.scroll<=inner.width+1,'Inner overflow '+item.step+' '+variant.label+' '+JSON.stringify(inner));
            maxPreview=Math.max(maxPreview,inner.content);
            if(!measuring&&!item.resizable)assert.ok(inner.content<=await result.evaluate(()=>innerHeight)+5,'Clipped result '+item.step+' '+JSON.stringify(inner));
          }
          checks.push({step:item.step,variant:variant.id,logs:!!variant.expectLogs});
        }
        layout[item.step]={previewHeight:Math.ceil(maxPreview/10)*10};
        if(!measuring){
          const byWidth={};
          for(const width of [...new Set([...widths,...viewportColumns.map(x=>x[1])])]){
            await page.setViewportSize({width,height:1700});await page.waitForTimeout(20);
            const metrics=await page.locator('main').evaluate(el=>({height:Math.ceil(el.getBoundingClientRect().bottom+4),scroll:document.documentElement.scrollWidth,width:innerWidth}));
            assert.ok(metrics.scroll<=width+1,'Outer overflow '+item.step+' '+width);byWidth[width]=metrics.height;
          }
          const measured=Object.keys(byWidth).map(Number).sort((a,b)=>a-b),all=[];
          for(let viewport=288;viewport<=1920;viewport++){
            const column=columnAt(viewport),eligible=measured.filter(w=>w<=column&&((w<=760)===(column<=760))),narrower=eligible.at(-1)||256;
            all.push({width:viewport,height:byWidth[narrower]+8});
          }
          heights[item.step]=all.filter((p,i)=>!i||i===all.length-1||p.height!==all[i-1].height||p.height!==all[i+1].height);
        }
      }catch(error){issues.push({step:item.step,error:error.message});}
      if(cursor%20===0)console.log('Checked '+cursor+'/'+examples.length);
    }
    await page.close();
  }));
  await writeFile(dir+'/checks/'+(measuring?'measure':'all')+'.json',JSON.stringify({checks,issues,stepikWrites:0},null,2),{mode:0o600});
  if(measuring)await writeFile(dir+'/layout.json',JSON.stringify(layout,null,2),{mode:0o600});
  else await writeFile(dir+'/heights.json',JSON.stringify(heights,null,2),{mode:0o600});
  console.log(JSON.stringify({variants:checks.length,issues},null,2));assert.equal(issues.length,0);
}finally{await browser.close();}
