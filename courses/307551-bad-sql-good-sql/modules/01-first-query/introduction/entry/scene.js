const scene = document.querySelector('[data-scene]');
const control = scene.querySelector('.motion-control');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let paused = false;
let inView = true;

function update() {
  scene.dataset.paused = String(paused || !inView || document.hidden || preference.matches);
  control.hidden = preference.matches;
  control.setAttribute('aria-pressed', String(paused));
  control.setAttribute('aria-label', paused ? 'Продолжить анимацию' : 'Приостановить анимацию');
}

control.addEventListener('click', () => {
  paused = !paused;
  update();
});
document.addEventListener('visibilitychange', update);
preference.addEventListener('change', update);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting;
    update();
  }).observe(scene);
}
update();
document.documentElement.dataset.ready = 'true';
