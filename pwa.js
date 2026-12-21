/* Offline use, installing, and the colour of the system bars. The game itself runs without this file. */
{
  const root = document.documentElement, row = document.getElementById('install'), button = document.getElementById('bInstall');
  const words = () => TEXT[root.lang].app;
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let offer = null; // the browser's own install prompt (Chrome, Edge, Android)

  function draw() {
    row.hidden = installed || !(offer || ios);
    row.querySelector('b').textContent = words().title;
    row.querySelector('small').textContent = offer ? words().text : words().ios;
    button.hidden = !offer; button.textContent = words().button;
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--rim2').trim();
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; draw(); });
  addEventListener('appinstalled', () => { offer = null; draw(); });
  button.addEventListener('click', async () => { const o = offer; offer = null; await o.prompt(); await o.userChoice; draw(); });
  const watcher = new MutationObserver(draw); // follows the language and table settings
  watcher.observe(root, { attributes: true, attributeFilter: ['lang', 'data-table'] });
  draw();

  function announce() {
    const t = document.getElementById('toast'); t.textContent = words().update; t.classList.add('on');
    setTimeout(() => t.classList.remove('on'), 5000);
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) announce(); });
    });
  }).catch(() => {});
}
