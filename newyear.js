(() => {
  'use strict';
  const movie = './graphics/grizzlyjohn-happy-2027.mp4';
  const label = 'Happy New Year, Grizzly John! A new trail awaits. One day, one step. Stay grounded. Stay curious.';
  const key = 'grizzly-new-year-2027-seen';
  const theme = '#173c36';
  let link, panel, viewed = false;
  const allowed = () => {
    const d = new Date();
    return (d.getFullYear() === 2026 && d.getMonth() === 11 && d.getDate() === 31) ||
      (d.getFullYear() === 2027 && d.getMonth() === 0 && d.getDate() <= 2);
  };
  function remember() {
    viewed = true;
    try { localStorage.setItem(key, '1'); } catch (_) {}
  }
  function check() {
    if (!allowed()) { link?.remove(); link = null; if (panel?.open) panel.close(); return; }
    if (document.hidden || !document.body) return;
    if (!link) {
      link = document.createElement('button');
      link.type = 'button';
      link.id = 'new-year-2027-replay';
      link.textContent = '✦ A New Year greeting';
      link.style.cssText = 'display:block;margin:10px auto;padding:12px 20px;min-height:44px;border:1px solid #eccb83;border-radius:28px;color:#fff0cf;background:'+theme+';font:bold 16px system-ui;cursor:pointer';
      const today = document.querySelector('#today'); today ? today.prepend(link) : document.body.prepend(link);
      link.onclick = show;
    }
    try { viewed ||= localStorage.getItem(key) === '1'; } catch (_) {}
    if (!viewed && !panel && !document.querySelector('dialog[open]')) show();
  }
  function show() {
    if (panel || !allowed() || document.querySelector('dialog[open]')) return;
    const d = panel = document.createElement('dialog');
    d.id = 'new-year-2027-film';
    d.setAttribute('aria-label', label);
    d.style.cssText = 'position:fixed;inset:0;margin:auto;width:min(94vw,54vh,540px);width:min(94vw,54dvh,540px);max-height:95dvh;max-width:94vw;overflow:auto;padding:0;border:1px solid #e4b96b;border-radius:22px;background:'+theme+';color:#fff0cf;box-shadow:0 0 0 100vmax #0a171bc9';
    const video = document.createElement('video');
    video.style.cssText = 'display:block;width:100%;height:auto;aspect-ratio:3/4;background:'+theme;
    video.setAttribute('aria-label', label);
    video.playsInline = true;
    video.muted = true;
    video.controls = true;
    video.preload = 'metadata';
    video.src = movie;
    const buttons = document.createElement('div');
    buttons.style.cssText = 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap;padding:10px';
    const makeButton = (name) => {
      const b = document.createElement('button');b.type = 'button';b.textContent = name;
      b.style.cssText = 'min-height:44px;padding:10px 16px;border-radius:25px;border:0;background:#ffe3a6;color:#172b2a;font:bold 15px system-ui;cursor:pointer';
      return b;
    };
    const replay = makeButton('Replay'), close = makeButton('Close');
    const status = document.createElement('p');
    status.setAttribute('role','status');status.hidden = true;status.style.cssText = 'padding:8px;text-align:center';
    function play() {
      video.currentTime = 0;
      video.play().catch(() => { status.textContent = 'Tap the video’s play button to watch.'; status.hidden = false; });
    }
    video.addEventListener('playing', () => { status.hidden = true; });
    video.addEventListener('error', () => { status.textContent = 'The greeting could not load. Close and try again when connected.'; status.hidden = false; });
    replay.onclick = play;
    close.onclick = () => d.close();
    d.addEventListener('close', () => {
      video.pause();video.removeAttribute('src');video.load();d.remove();panel = null;
      link?.focus({preventScroll:true});
    }, {once:true});
    buttons.append(replay,close);d.append(video,status,buttons);document.body.append(d);
    d.showModal();remember();close.focus();
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) play();
  }
  function schedule() { if (document.readyState !== 'loading') window.setTimeout(check, 500); }
  document.addEventListener('DOMContentLoaded', schedule, {once:true});
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pageshow', schedule);
  window.addEventListener('focus', schedule);
  document.addEventListener('close', e => { if (e.target !== panel) schedule(); }, true);
  window.setInterval(check,60000);
  schedule();
})();
