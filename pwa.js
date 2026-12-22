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
    document.querySelector('#note span').textContent = words().update; document.getElementById('bUpdate').textContent = words().now;
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--rim2').trim();
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; draw(); });
  addEventListener('appinstalled', () => { offer = null; draw(); });
  button.addEventListener('click', async () => { const o = offer; offer = null; await o.prompt(); await o.userChoice; draw(); });
  const watcher = new MutationObserver(draw); // follows the language and table settings
  watcher.observe(root, { attributes: true, attributeFilter: ['lang', 'data-table'] });
  draw();

  /* ---------- Updates: a new version waits until the player taps, or until the app is closed and opened again ---------- */
  const note = document.getElementById('note');
  let waiting = null, controlled = false, checked = Date.now();
  const offerUpdate = w => { waiting = w; note.hidden = false; };
  document.getElementById('bUpdate').addEventListener('click', () => waiting?.postMessage('activate'));
  document.getElementById('bLater').addEventListener('click', () => note.hidden = true);
  if ('serviceWorker' in navigator) {
    const sw = navigator.serviceWorker;
    controlled = !!sw.controller;
    sw.addEventListener('controllerchange', () => { if (controlled) location.reload(); controlled = true; }); // game.js saves the game on the way out
    sw.register('sw.js').then(reg => {
      if (reg.waiting && sw.controller) offerUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) offerUpdate(w); });
      });
      // An app left open in the background looks for a new version when it comes back, at most once an hour.
      document.addEventListener('visibilitychange', () => {
        if (document.hidden || Date.now() - checked < 36e5) return;
        checked = Date.now(); reg.update().catch(() => {});
      });
    }).catch(() => {});
  }
}
