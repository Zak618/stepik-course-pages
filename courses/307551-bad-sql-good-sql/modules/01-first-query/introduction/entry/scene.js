const scene = document.querySelector('[data-scene]');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let inView = true;

function update() {
  scene.dataset.paused = String(!inView || document.hidden || preference.matches);
}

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
