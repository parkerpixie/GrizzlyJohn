// One More Throw — show on Christmas Day in the device's local time.
(() => {
  'use strict';
  const seenKey = 'one-more-throw:2026:played';
  const movie = './graphics/one-more-throw-2026.mp4';
  let viewed = false, link, panel, timer;

  function christmas() {
    const d = new Date();
    return d.getFullYear() === 2026 && d.getMonth() === 11 && d.getDate() === 25;
  }
  function remember() {
    viewed = true;
    try { localStorage.setItem(seenKey, 'yes'); } catch {}
  }
  function check() {
    if (document.hidden) return;
    if (!christmas()) {
      link?.remove();
      link = null;
      if (panel?.open) panel.close();
      return;
    }
    if (!link) {
      link = document.createElement('button');
      link.type = 'button';
      link.textContent = '🎄 A Christmas movie for John';
      link.style.cssText = 'display:block;margin:12px auto;padding:12px 18px;border:0;border-radius:24px;background:#284535;color:#fff4d6;font:bold 16px Georgia,serif;cursor:pointer';
      document.querySelector('#today').prepend(link);
      link.onclick = show;
    }
    try { viewed ||= localStorage.getItem(seenKey) === 'yes'; } catch {}
    if (viewed || panel || document.querySelector('dialog[open]')) return;
    show();
  }
  function show() {
    if (panel || !christmas()) return;
    const d = panel = document.createElement('dialog');
    d.setAttribute('aria-label', 'Merry Christmas, Grizzly John! One More Throw');
    d.style.cssText = 'position:fixed;inset:0;margin:auto;width:min(94vw,54vh,525px);width:min(94vw,54dvh,525px);padding:0;max-height:94dvh;overflow:auto;border:none;border-radius:20px;color:#fff5df;background:#102f37;box-shadow:0 0 0 100vmax #0a1e22bd';
    d.innerHTML = `
      <video playsinline muted preload="auto" aria-label="Blue wants a game of fetch for Christmas. John agrees to just one throw, then one more." style="display:block;width:100%;height:auto;aspect-ratio:3/4"></video>
      <p role="status" style="margin:8px;text-align:center;color:inherit">Merry Christmas, Grizzly John!</p>
      <div style="display:flex;justify-content:center;gap:8px;padding:8px 6px 14px;flex-wrap:wrap">
        <button type="button" disabled>Play with sound</button>
        <button type="button">Close</button>
      </div>`;
    const v = d.querySelector('video'), status = d.querySelector('p');
    const [play, close] = d.querySelectorAll('button');
    for (const button of [play, close]) button.style.cssText = 'padding:10px 14px;min-height:44px;border:0;border-radius:24px;background:#ffefc6;color:#102f37;font:bold 16px system-ui;cursor:pointer';
    const controller = new AbortController();
    let src;
    const fail = () => {
      if (!d.open) return;
      status.textContent = 'Couldn’t load the movie. Try again when connected.';
      play.textContent = 'Try again';
      play.disabled = false;
      play.onclick = () => { d.addEventListener('close', show, {once:true}); d.close(); };
    };
    function start(sound) {
      v.muted = !sound;
      v.controls = sound;
      if (sound) v.currentTime = 0;
      v.play().catch(() => {
        if (d.open && v.paused && !v.error) {
          v.controls = true;
          status.textContent = 'Tap play to watch One More Throw.';
        }
      });
    }
    v.onplaying = () => {
      remember();
      status.hidden = true;
      play.textContent = v.muted ? 'Play with sound' : 'Replay with sound';
    };
    v.onended = () => { play.textContent = 'Replay with sound'; };
    v.onerror = () => { status.hidden = false; fail(); };
    play.onclick = () => start(true);
    close.onclick = () => { remember(); d.close(); };
    d.oncancel = remember;
    d.onclose = () => {
      v.onerror = v.onplaying = v.onended = null;
      controller.abort();
      v.pause();
      v.removeAttribute('src');
      v.load();
      if (src) URL.revokeObjectURL(src);
      d.remove();
      panel = null;
      if (link?.offsetWidth) link.focus({preventScroll:true});
    };
    document.body.append(d);
    d.showModal();
    close.focus();
    // Use a complete cached file. The video player can seek locally on iOS.
    fetch(movie, {signal:controller.signal}).then(response => {
      if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw Error();
      return response.blob();
    }).then(blob => {
      if (!d.open || controller.signal.aborted) return;
      v.src = src = URL.createObjectURL(blob);
      play.disabled = false;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) start(false);
      else v.controls = true;
    }).catch(fail);
  }
  function schedule() {
    clearTimeout(timer);
    check();
    const now = new Date();
    const next = new Date(2026,11,christmas() ? 26 : 25);
    const wait = next - now;
    if (wait > 0 && wait < 2147483000) timer = setTimeout(schedule, wait+250);
  }
  window.addEventListener('pageshow', schedule);
  window.addEventListener('focus', check);
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('close', e => {
    if (e.target !== panel) check();
  }, true);
  schedule();
})();
