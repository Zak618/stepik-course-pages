// One timer for the two numeric scenes. Offscreen frames do no animation work.
const root=document.documentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const stage=document.querySelector('main');
let visible=false,timer=null,quantity=2;
function render(){
  document.querySelectorAll('[data-quantity]').forEach(el=>el.textContent=quantity);
  document.querySelectorAll('[data-total],[data-order-total]').forEach(el=>el.textContent=new Intl.NumberFormat('ru-RU').format(quantity*390)+' ₽');
}
function tick(){
  quantity=quantity===3?1:quantity+1;render();
  document.querySelectorAll('[data-quantity],[data-total],[data-order-total]').forEach(el=>{el.classList.remove('changed');void el.offsetWidth;el.classList.add('changed');});
}
function sync(){
  const active=visible&&!document.hidden&&!reduced.matches;
  root.toggleAttribute('data-paused',!active);
  if(!active&&timer){clearInterval(timer);timer=null;}
  if(active&&!timer&&document.querySelector('[data-quantity]'))timer=setInterval(tick,4000);
  if(reduced.matches){quantity=2;render();}
}
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.15}).observe(stage);
document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
render();sync();
