const config=window.INTERACTIVE_EXAMPLE;
const source=document.querySelector('.source');
const highlighted=document.querySelector('.highlight');
const code=highlighted.querySelector('code');
const preview=document.querySelector('.result');
const status=document.querySelector('.result-status');
const errorBox=document.querySelector('.error-message');
const consolePanel=document.querySelector('.console');
const consoleOutput=document.querySelector('.console-output');
const buffers=new Map(config.variants.map(item=>[item.id,{html:item.html,js:item.js,css:config.css}]));
let selected=config.variants[0],language='html',nonce='',logs=0;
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
function run(){
  const parts=buffers.get(selected.id);
  nonce=crypto.randomUUID();logs=0;consoleOutput.replaceChildren();consolePanel.hidden=true;consolePanel.open=false;errorBox.hidden=true;errorBox.textContent='';
  document.querySelector('.modified').hidden=true;status.textContent='Запускаем…';
  const bridge=`(() => {
    const token=${JSON.stringify(nonce)};
    const send=(type,data)=>parent.postMessage({channel:'html-css-js-example',token,type,data},'*');
    const printable=value=>{try{return typeof value==='string'?value:JSON.stringify(value)??String(value)}catch{return String(value)}};
    ['log','info','warn','error'].forEach(level=>{
      const original=console[level].bind(console);
      console[level]=(...values)=>{original(...values);send('log',{level,text:values.map(printable).join(' ').slice(0,2000)})};
    });
    addEventListener('error',event=>{if(event.message)send('error',{text:event.message.slice(0,2000)})});
    addEventListener('unhandledrejection',event=>send('error',{text:printable(event.reason).slice(0,2000)}));
    addEventListener('load',()=>send('ready',{}));
  })();`;
  // Learner code runs only in an opaque-origin sandbox, never in the editor page.
  const closeScript='</scr'+'ipt>';
  preview.srcdoc='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; form-action \'none\'; base-uri \'none\'"><script>'+bridge+closeScript+'<style>'+parts.css.replace(/<\/style/gi,'<\\/style')+'</style></head><body>'+parts.html+'<script>'+parts.js.replace(/<\/script/gi,'<\\/script')+closeScript+'</body></html>';
}
function selectVariant(item){
  selected=item;
  document.querySelector('.example-count').textContent=String(config.variants.indexOf(item)+1).padStart(2,'0')+' / '+String(config.variants.length).padStart(2,'0');
  document.querySelector('#example-hint').textContent=item.hint;
  document.querySelectorAll('[data-variant]').forEach(button=>{const active=button.dataset.variant===item.id;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;});
  document.querySelector('[data-language="js"]').hidden=!item.js;
  showLanguage('html');run();
}
config.variants.forEach(item=>{
  const button=document.createElement('button');button.type='button';button.role='tab';button.dataset.variant=item.id;button.textContent=item.label;
  button.addEventListener('click',()=>selectVariant(item));document.querySelector('.variants').append(button);
});
document.querySelectorAll('[data-language]').forEach(button=>button.addEventListener('click',()=>showLanguage(button.dataset.language)));
source.addEventListener('input',()=>{buffers.get(selected.id)[language]=source.value;paint();document.querySelector('.modified').hidden=false;status.textContent='Есть изменения';});
source.addEventListener('scroll',()=>{highlighted.scrollTop=source.scrollTop;highlighted.scrollLeft=source.scrollLeft;});
source.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();run();}
  if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();source.setRangeText('  ',source.selectionStart,source.selectionEnd,'end');source.dispatchEvent(new Event('input'));}
});
document.querySelector('.run').addEventListener('click',run);
document.querySelector('.reset').addEventListener('click',()=>{buffers.set(selected.id,{html:selected.html,js:selected.js,css:config.css});showLanguage(language);run();});
for(const tablist of document.querySelectorAll('[role="tablist"]'))tablist.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  const tabs=[...tablist.querySelectorAll('[role="tab"]')].filter(button=>!button.hidden);let at=tabs.indexOf(document.activeElement);if(at<0)return;
  event.preventDefault();at=event.key==='Home'?0:event.key==='End'?tabs.length-1:(at+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[at].click();tabs[at].focus();
});
addEventListener('message',event=>{
  const message=event.data;
  if(event.source!==preview.contentWindow||!message||message.channel!=='html-css-js-example'||message.token!==nonce)return;
  if(message.type==='ready'){if(errorBox.hidden)status.textContent='Код запущен';}
  if(message.type==='error'&&typeof message.data?.text==='string'){errorBox.textContent=message.data.text.slice(0,2000);errorBox.hidden=false;status.textContent='Ошибка в коде';}
  if(message.type==='log'&&typeof message.data?.text==='string'&&logs<20){
    const line=document.createElement('div');line.textContent=message.data.text.slice(0,2000);line.classList.toggle('log-error',message.data.level==='error');consoleOutput.append(line);logs++;document.querySelector('.log-count').textContent=logs;consolePanel.hidden=false;consolePanel.open=true;
  }
});
new ResizeObserver(()=>{if(parent!==window)parent.postMessage({channel:'html-css-js-widget-height',height:Math.ceil(document.querySelector('main').getBoundingClientRect().bottom+2)},'*');}).observe(document.querySelector('main'));
selectVariant(selected);
