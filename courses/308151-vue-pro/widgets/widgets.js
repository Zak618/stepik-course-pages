const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let visible = false;
const timers = new Set();
const later = (fn, delay) => { const timer = setTimeout(() => { timers.delete(timer); fn(); }, delay); timers.add(timer); };
const cancel = () => { for (const timer of timers) clearTimeout(timer); timers.clear(); };
const assembly = document.querySelector('.assembly');
const prices = [390, 450], quantities = [0, 0];
let manual = false;
function add(index) {
  if (quantities[index] >= 8) return;
  quantities[index]++;
  const count = quantities.reduce((a, b) => a + b, 0);
  const word = count % 10 === 1 && count !== 11 ? 'блюдо' : count % 10 >= 2 && count % 10 <= 4 && (count < 12 || count > 14) ? 'блюда' : 'блюд';
  document.querySelector('[data-count]').textContent = count;
  document.querySelector('[data-cart-description]').textContent = count + ' ' + word;
  const total = document.querySelector('[data-total]');
  total.textContent = quantities.reduce((sum, qty, i) => sum + qty * prices[i], 0).toLocaleString('ru-RU') + ' ₽';
  if (!reduced.matches) { total.classList.remove('cart-bump'); void total.offsetWidth; total.classList.add('cart-bump'); }
  const button = document.querySelector(`[data-add="${index}"]`);
  if (quantities[index] === 8) { button.disabled = true; button.textContent = 'Добавлено 8'; }
  document.querySelector('[data-assembly-status]').textContent = count + ' ' + word + ', ' + total.textContent;
}
document.querySelectorAll('[data-add]').forEach(button => button.addEventListener('click', () => {
  manual = true; add(Number(button.dataset.add));
}));
let started = false;
function finish() {
  assembly?.classList.add('assembled');
  document.querySelectorAll('.milestones>div').forEach(item => item.classList.add('lit'));
}
function start() {
  if (started) return;
  started = true;
  if (reduced.matches) { finish(); return; }
  later(() => assembly?.classList.add('assembled'), 500);
  if (assembly) later(() => { if (!manual && visible && !document.hidden) add(0); }, 3000);
  document.querySelectorAll('.milestones>div').forEach((item, i) => later(() => item.classList.add('lit'), 400 + i * 650));
}
const observer = new IntersectionObserver(entries => {
  visible = entries.some(entry => entry.isIntersecting);
  document.body.toggleAttribute('data-paused', !visible || document.hidden);
  if (visible) start();
  else if (started) { cancel(); finish(); }
}, {threshold: .15});
observer.observe(document.querySelector('main'));
document.addEventListener('visibilitychange', () => {
  document.body.toggleAttribute('data-paused', !visible || document.hidden);
  if (document.hidden) { cancel(); finish(); }
});
reduced.addEventListener('change', () => { if (reduced.matches) { cancel(); finish(); } });
