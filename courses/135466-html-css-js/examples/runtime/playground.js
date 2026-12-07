const config=window.INTERACTIVE_EXAMPLE;
const source=document.querySelector('.source');
const highlighted=document.querySelector('.highlight');
const code=highlighted.querySelector('code');
const preview=document.querySelector('.result');
const status=document.querySelector('.result-status');
const errorBox=document.querySelector('.error-message');
const consolePanel=document.querySelector('.console');
const consoleOutput=document.querySelector('.console-output');
const buffers=new Map(config.variants.map(item=>[item.id,{html:item.html||'',js:item.js||'',css:item.css||''}]));
let selected=config.variants[0],language='html',nonce='',logs=0;
let visible=true,ready=false,hasRun=false;
const isConsole=config.presentation==='console';
document.querySelector('.example-title h1').textContent=config.title;
document.querySelector('.playground').classList.toggle('console-only',isConsole);
document.querySelector('.playground').style.setProperty('--preview-height',(config.previewHeight||260)+'px');
document.querySelector('.result-toolbar>span:first-child').lastChild.textContent=isConsole?'Консоль':'Результат';
preview.setAttribute('sandbox','allow-scripts allow-forms'+(config.popups?' allow-popups allow-popups-to-escape-sandbox':'')+(config.downloads?' allow-downloads':''));
const baseCSS=':root{color-scheme:light}*{box-sizing:border-box}body{margin:0;padding:18px;font:16px/1.6 system-ui,sans-serif;color:#30384b}button,input,textarea,select{font:inherit;max-width:100%}button{padding:9px 14px;border:0;border-radius:8px;background:#6b62b0;color:#fff;cursor:pointer;margin:4px 4px 4px 0}button:disabled{background:#dddce7;color:#76758b;cursor:default}button:focus-visible,a:focus-visible{outline:3px solid #b8ace7;outline-offset:3px}input,textarea,select{border:1px solid #d8d5e5;border-radius:7px;padding:8px;background:#fff;color:inherit}label{display:block;margin:10px 0}label>input:not([type=checkbox]):not([type=radio]),label>select,label>textarea{display:block;width:100%;margin:5px 0}p{margin:14px 0}img,svg{max-width:100%;height:auto}a{color:#6855a4}pre{white-space:pre-wrap;overflow-wrap:anywhere}small{font-size:12px}[hidden]{display:none!important}.runtime-paused *{animation-play-state:paused!important;transition:none!important}';
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function highlight(value){
  const pattern=language==='html'
    ? /(?<comment><!--[\s\S]*?-->)|(?<tag><\/?[\w:-]+)|(?<attribute>[\w:-]+(?=\s*=))|(?<string>"[^"]*"|'[^']*')|(?<bracket>\/?>)/g
    : language==='js'
      ? /(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<string>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(?<keyword>\b(?:const|let|var|function|return|if|else|true|false|null|undefined|this|new|throw|try|catch)\b)|(?<number>\b\d+(?:\.\d+)?\b)|(?<function>[\w$]+(?=\s*\())|(?<punctuation>[{}()[\];,.])/g
      : /(?<comment>\/\*[\s\S]*?\*\/)|(?<string>"[^"]*"|'[^']*')|(?<attribute>[\w-]+(?=\s*:))|(?<number>#[\da-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|em|rem|%)?\b)|(?<punctuation>[{}:;,])/g;
  let result='',at=0;
  for(const match of value.matchAll(pattern)){
    result+=escape(value.slice(at,match.index));
    const type=Object.entries(match.groups).find(([,value])=>value!==undefined)[0];
    result+='<span class="token-'+type+'">'+escape(match[0])+'</span>';at=match.index+match[0].length;
  }
  return result+escape(value.slice(at))+'\n';
}
function paint(){code.innerHTML=highlight(source.value);highlighted.scrollTop=source.scrollTop;highlighted.scrollLeft=source.scrollLeft;}
function showLanguage(next){
  language=next;
  document.querySelectorAll('[data-language]').forEach(button=>{const active=button.dataset.language===language;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;});
  source.value=buffers.get(selected.id)[language];source.setAttribute('aria-label',({html:'HTML',js:'JavaScript',css:'CSS'})[language]+'-код');source.scrollTop=0;source.scrollLeft=0;paint();
}
function run(userInitiated=false){
  const parts=buffers.get(selected.id);
  nonce=crypto.randomUUID();logs=0;ready=false;hasRun=userInitiated;consoleOutput.replaceChildren();consolePanel.hidden=!isConsole;consolePanel.open=isConsole;errorBox.hidden=true;errorBox.textContent='';
  document.querySelector('.modified').hidden=true;status.textContent='Запускаем…';
  const bridge=`(() => {
    const token=${JSON.stringify(nonce)};
    const send=(type,data)=>parent.postMessage({channel:'html-css-js-example',token,type,data},'*');
    const printable=(value,seen=new WeakSet(),depth=0)=>{
      if(value===null)return 'null';
      if(typeof value==='bigint')return String(value)+'n';
      if(typeof value!=='object')return String(value);
      if(seen.has(value))return '[Circular]';
      if(depth>3)return '…';
      seen.add(value);
      if(Array.isArray(value))return '['+value.slice(0,25).map(item=>typeof item==='string'?JSON.stringify(item):printable(item,seen,depth+1)).join(', ')+']';
      return '{'+Object.entries(value).slice(0,25).map(([key,item])=>key+': '+(typeof item==='string'?JSON.stringify(item):printable(item,seen,depth+1))).join(', ')+'}';
    };
    ['log','info','warn','error'].forEach(level=>{
      const original=console[level].bind(console);
      console[level]=(...values)=>{original(...values);send('log',{level,text:values.map(value=>printable(value)).join(' ').slice(0,2000)})};
    });
    addEventListener('error',event=>{if(event.message)send('error',{text:event.message.slice(0,2000)})});
    addEventListener('unhandledrejection',event=>send('error',{text:printable(event.reason).slice(0,2000)}));
    // Forms remain local even when a beginner removes preventDefault().
    document.addEventListener('submit',event=>event.preventDefault());
    // srcdoc inherits its parent's base URL. Keep same-document anchors inside the result.
    document.addEventListener('click',event=>{
      const link=event.target.closest?.('a[href^="#"]');
      if(!link||event.defaultPrevented)return;
      const target=document.getElementById(link.getAttribute('href').slice(1));
      if(target){event.preventDefault();target.scrollIntoView();}
    });
    // Pointer-backed HTML5 events keep drag examples usable in opaque iframes and on touch screens.
    // Learner handlers still receive DragEvent + DataTransfer and decide whether to accept a drop.
    if(${!!config.drag}){
      let drag=null;
      const emit=(type,target,event)=>{
        const message=new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:drag.data,clientX:event.clientX,clientY:event.clientY});
        target.dispatchEvent(message);return message;
      };
      document.addEventListener('dragstart',event=>{if(event.isTrusted){event.preventDefault();event.stopImmediatePropagation();}},true);
      document.addEventListener('pointerdown',event=>{
        const element=event.target.closest('[draggable="true"]');
        if(!element||event.target.closest('button,input,a')||event.button!==0)return;
        drag={element,x:event.clientX,y:event.clientY,data:new DataTransfer(),active:false,over:null};
      });
      document.addEventListener('pointermove',event=>{
        if(!drag)return;
        if(!drag.active){
          if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6)return;
          drag.active=true;if(emit('dragstart',drag.element,event).defaultPrevented){drag=null;return;}
        }
        event.preventDefault();
        const over=document.elementFromPoint(event.clientX,event.clientY);
        if(!over)return;
        if(over!==drag.over){if(drag.over)emit('dragleave',drag.over,event);emit('dragenter',over,event);drag.over=over;}
        emit('dragover',over,event);
      },{passive:false});
      document.addEventListener('pointerup',event=>{
        if(!drag)return;
        if(drag.active){
          const over=document.elementFromPoint(event.clientX,event.clientY);
          if(over&&emit('dragover',over,event).defaultPrevented)emit('drop',over,event);
          emit('dragend',drag.element,event);
        }
        drag=null;
      });
      document.addEventListener('pointercancel',event=>{if(drag?.active)emit('dragend',drag.element,event);drag=null;});
    }
    addEventListener('message',event=>{
      if(event.source===parent&&event.data?.token===token&&event.data?.type==='motion')document.documentElement.classList.toggle('runtime-paused',event.data.paused);
    });
    addEventListener('load',()=>send('ready',{}));
  })();`;
  // Learner code runs only in an opaque-origin sandbox, never in the editor page.
  const closeScript='</scr'+'ipt>';
  const head='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: '+location.origin+'; connect-src \'none\'; form-action \'none\'; base-uri \'none\'"><script>'+bridge+closeScript+'<style>'+baseCSS+'body{overflow-wrap:anywhere}'+(config.drag?'[draggable=true]{touch-action:none;user-select:none}':'')+parts.css.replace(/<\/style/gi,'<\\/style')+'</style>';
  const script='<script>'+parts.js.replace(/<\/script/gi,'<\\/script')+closeScript;
  if(/<!doctype|<html\b/i.test(parts.html)){
    let doc=parts.html;
    if(/<head\b/i.test(doc))doc=doc.replace(/<head\b[^>]*>/i,match=>match+head);
    else if(/<html\b/i.test(doc))doc=doc.replace(/<html\b[^>]*>/i,match=>match+'<head>'+head+'</head>');
    else doc=doc.replace(/<!doctype[^>]*>/i,match=>match+'<head>'+head+'</head>');
    preview.srcdoc=/<\/body>/i.test(doc)?doc.replace(/<\/body>/i,script+'</body>'):doc+script;
  }else preview.srcdoc='<!doctype html><html lang="ru"><head>'+head+'</head><body>'+parts.html+script+'</body></html>';
}
function selectVariant(item){
  selected=item;
  document.querySelector('.example-count').textContent=String(config.variants.indexOf(item)+1).padStart(2,'0')+' / '+String(config.variants.length).padStart(2,'0');
  const hint=document.querySelector('#example-hint');hint.textContent=item.hint||config.hint||'';hint.hidden=!hint.textContent;
  document.querySelectorAll('[data-variant]').forEach(button=>{const active=button.dataset.variant===item.id;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;});
  for(const key of ['html','js','css'])document.querySelector('[data-language="'+key+'"]').hidden=!buffers.get(item.id)[key]&&key!==(config.defaultLanguage||'html');
  showLanguage(config.defaultLanguage||'html');run();
}
config.variants.forEach(item=>{
  const button=document.createElement('button');button.type='button';button.role='tab';button.dataset.variant=item.id;button.textContent=item.label;
  button.addEventListener('click',()=>selectVariant(item));document.querySelector('.variants').append(button);
});
document.querySelectorAll('[data-language]').forEach(button=>button.addEventListener('click',()=>showLanguage(button.dataset.language)));
source.addEventListener('input',()=>{buffers.get(selected.id)[language]=source.value;paint();document.querySelector('.modified').hidden=false;status.textContent='Есть изменения';});
source.addEventListener('scroll',()=>{highlighted.scrollTop=source.scrollTop;highlighted.scrollLeft=source.scrollLeft;});
source.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();run(true);}
  if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();source.setRangeText('  ',source.selectionStart,source.selectionEnd,'end');source.dispatchEvent(new Event('input'));}
});
document.querySelector('.run').addEventListener('click',()=>run(true));
document.querySelector('.reset').addEventListener('click',()=>{buffers.set(selected.id,{html:selected.html||'',js:selected.js||'',css:selected.css||''});showLanguage(language);run();});
for(const tablist of document.querySelectorAll('[role="tablist"]'))tablist.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  const tabs=[...tablist.querySelectorAll('[role="tab"]')].filter(button=>!button.hidden);let at=tabs.indexOf(document.activeElement);if(at<0)return;
  event.preventDefault();at=event.key==='Home'?0:event.key==='End'?tabs.length-1:(at+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[at].click();tabs[at].focus();
});
addEventListener('message',event=>{
  const message=event.data;
  if(event.source!==preview.contentWindow||!message||message.channel!=='html-css-js-example'||message.token!==nonce)return;
  if(message.type==='ready'){ready=true;if(errorBox.hidden)status.textContent='Код запущен';syncMotion();}
  if(message.type==='error'&&typeof message.data?.text==='string'){errorBox.textContent=message.data.text.slice(0,2000);errorBox.hidden=false;status.textContent='Ошибка в коде';}
  if(message.type==='log'&&typeof message.data?.text==='string'&&logs<20){
    const line=document.createElement('div');line.textContent=message.data.text.slice(0,2000);line.classList.toggle('log-error',message.data.level==='error');consoleOutput.append(line);logs++;document.querySelector('.log-count').textContent=logs;consolePanel.hidden=false;consolePanel.open=true;
  }
});
if(config.variants.length===1){document.querySelector('.variants').hidden=true;document.querySelector('.example-count').hidden=true;}
function syncMotion(){if(ready)preview.contentWindow.postMessage({token:nonce,type:'motion',paused:!visible||document.hidden||(matchMedia('(prefers-reduced-motion: reduce)').matches&&!hasRun)},'*');}
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;syncMotion();},{threshold:.1}).observe(document.querySelector('main'));
document.addEventListener('visibilitychange',syncMotion);matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',syncMotion);
if(config.resizable){
  const controls=document.createElement('div');controls.className='viewport-controls';controls.innerHTML='<label>Ширина <select aria-label="Ширина результата"><option value="280">280px</option><option value="480">480px</option><option value="720">720px</option></select></label>';
  document.querySelector('.result-toolbar').after(controls);
  const update=()=>{const width=Number(controls.querySelector('select').value),available=document.querySelector('.result-panel').clientWidth,scale=Math.min(1,available/width);preview.style.width=width+'px';preview.style.height=((config.previewHeight||260)/scale)+'px';preview.style.transform='scale('+scale+')';preview.style.transformOrigin='top left';};
  controls.querySelector('select').addEventListener('change',update);new ResizeObserver(update).observe(document.querySelector('.result-panel'));
}
new ResizeObserver(()=>{if(parent!==window)parent.postMessage({channel:'html-css-js-widget-height',height:Math.ceil(document.querySelector('main').getBoundingClientRect().bottom+2)},'*');}).observe(document.querySelector('main'));
selectVariant(selected);
