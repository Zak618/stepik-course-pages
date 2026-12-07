const frame=document.querySelector('#example');
addEventListener('message',event=>{
  if(event.source!==frame.contentWindow||event.origin!==location.origin||event.data?.channel!=='html-css-js-widget-height')return;
  const height=Number(event.data.height);if(Number.isFinite(height)&&height>=200&&height<=2000)frame.style.height=height+'px';
});
