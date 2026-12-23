/* Offline use, installing, and the colour of the system bars. The game itself runs without this file. */
{
  const $ = id => document.getElementById(id), root = document.documentElement;
  const words = () => TEXT[root.lang].app;
  const mode = m => matchMedia(`(display-mode: ${m})`).matches;
  const inApp = mode('standalone') || mode('fullscreen') || navigator.standalone === true;
  const system = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios'
    : /Android/.test(navigator.userAgent) ? 'android' : 'desktop';
  let offer = null; // the browser's own install prompt (Chrome, Edge, Samsung Internet)
  let done = false; // installed from this browser before, so the page need not offer it again
  try { done = localStorage.getItem('mj-installed') === '1'; } catch {}
  const setDone = v => { done = v; try { v ? localStorage.setItem('mj-installed', '1') : localStorage.removeItem('mj-installed'); } catch {} };

  function draw() {
    const w = words(), list = system === 'desktop' ? 'ul' : 'ol';
    $('bApp').hidden = $('install').hidden = inApp || done;
    $('install').querySelector('b').textContent = w.title; $('install').querySelector('small').textContent = w.text;
    $('bInstall').textContent = w.button;
    $('dApp').querySelector('h2').textContent = w.title;
    $('dApp').querySelector('.db').innerHTML = `<p>${w.text}.</p><${list}>${w[system].map(s => `<li>${s}</li>`).join('')}</${list}><p>${w.already}</p>`;
    $('note').querySelector('span').textContent = w.update; $('bUpdate').textContent = w.now;
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--rim2').trim();
  }
  /* One tap installs where the browser allows it; everywhere else the steps for this device are shown. */
  async function install() {
    if (!offer) return document.dispatchEvent(new CustomEvent('open-dialog', { detail: 'dApp' }));
    const o = offer; offer = null; // a prompt can be used only once
    try { await o.prompt(); } catch {}
  }
  $('bApp').addEventListener('click', install); $('bInstall').addEventListener('click', install);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; setDone(false); draw(); }); // only fires while not installed
  addEventListener('appinstalled', () => { offer = null; setDone(true); draw(); });
  const watcher = new MutationObserver(draw); // follows the language and table settings
  watcher.observe(root, { attributes: true, attributeFilter: ['lang', 'data-table'] });
  draw();

  /* ---------- Updates: a new version waits until the player taps, or until the app is closed and opened again ---------- */
  const note = $('note');
  let waiting = null, controlled = false, checked = Date.now();
  const offerUpdate = w => { waiting = w; note.hidden = false; };
  $('bUpdate').addEventListener('click', () => waiting?.postMessage('activate'));
  $('bLater').addEventListener('click', () => note.hidden = true);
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
