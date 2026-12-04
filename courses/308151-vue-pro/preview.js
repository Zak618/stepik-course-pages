// Author preview only. Published native Stepik text does not rely on this script.
for (const frame of document.querySelectorAll('iframe')) {
  if (frame.src.includes('/map.html')) continue;
  frame.addEventListener('load', () => {
    const doc = frame.contentDocument;
    if (!doc) return;
    const resize = () => {
      const main = doc.querySelector('main');
      if (main) frame.style.height = Math.ceil(main.getBoundingClientRect().height + main.getBoundingClientRect().top + 4) + 'px';
    };
    new ResizeObserver(resize).observe(doc.body);
    resize();
  });
}
