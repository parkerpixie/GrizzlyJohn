const CACHE_NAME = 'grizzlyjohn-v60-new-year-2027';
const FILM = './graphics/one-more-throw-2026.mp4';
const APP_SHELL = [
  './winter.js',
  './newyear.js',
  "./reflection-photos.js", "./desktop-extras.js", "./trail.js", "./trail.css", "./drive-merge.js", "./onedrive.js", "./gj-msal.js", "./gj-client.js",
  './',
  './index.html',
  './styles.css',
  './today-v2.css',
  './wisdom-v2.css',
  './my-days.css',
  './choose-your-lane.css',
  './settings-v2.css',
  './cloud-backup-v5.css',
  './roam-v2.css',
  './health-v3.css',
  './sleep-tracker.css',
  './sleep-v5.css',
  './health-v3-dashboard.css',
  './health-v3-history.css',
  './health-v3-trends.css',
  './health-v3-body-mind.css',
  './wisdom-v3-shelf.css',
  './breath-v3-clock.css',
  './weather.css',
  './oracle-cards.css',
  './install.css',
  './dbt-cards.css',
  './enhancements.css',
  './park-badges.css',
  './qa-fixes.css',
  './john-extras.css',
  './art-upgrades.css',
  './listen-upgrades.css',
  './app.js',
  './storage-v2.js',
  './health-v3.js',
  './settings-v2.js',
  './feeling-families.js',
  './wisdom-patterns.js',
  './wisdom-thoughts.js',
  './podcast-artwork.js',
  './my-days.js',
  './choose-your-lane.js',
  './data.js',
  './weather.js',
  './oracle-cards.js',
  './install.js',
  './dbt-cards.js',
  './john-skill-routing.js',
  './park-badges.js',
  './qa-fixes.js',
  './john-extras.js',
  './art-upgrades.js',
  './feeling-drag.js',
  './listen-upgrades.js',
  './jen-quests.js',
  './brene-reflection.js',
  './roam-v2.js',
  './health-v3-ui.js',
  './sleep-tracker.js',
  './sleep-v5.js',
  './health-v3-dashboard.js',
  './health-v3-history.js',
  './health-v3-trends.js',
  './health-v3-body-mind.js',
  './wisdom-v3-shelf.js',
  './breath-v3-clock.js',
  './backpack-suggestion.html',
  './manifest.json',
  './GrizzlyJohn%20App%20Icon.png',
  './GrizzlyJohn%20Popup%20Background.png',
  './graphics/HALT%20Skill.png',
  './RAIN%20Skill.png',
  './5-4-3-2-1%20Grounding%20Skill.png',
  './graphics/Lakota%20Prayer.png',
  './graphics/Honesty.png',
  './graphics/Faith.png',
  './graphics/Trust.png',
  './graphics/Soul-Searching.png',
  './graphics/Integrity.png',
  './graphics/Acceptance.png',
  './graphics/Humility.png',
  './graphics/Willingness.png',
  './graphics/Forgiveness.png',
  './graphics/Maintenance.png',
  './graphics/Making-Contact.png',
  './graphics/Service.png',
  './graphics/Brene%20Brown%20Quote.png',
  './graphics/GrizzlyJohn%20Breathing%20Bear.png',
  './graphics/GrizzlyJohn%20Breath%20Complete%2001.png',
  './graphics/GrizzlyJohn%20Breath%20Complete%2002.png',
  './graphics/GrizzlyJohn%20Breath%20Complete%2003.png',
  './graphics/GrizzlyJohn%20Backpack.png',
  './graphics/GrizzlyJohn%20Backpack%20Idea%20Patch.png',
  './graphics/GrizzlyJohn%20Campfire%20Radio.png',
  './graphics/GrizzlyJohn%20Map%20Grizz.png',
  './graphics/GrizzlyJohn%20Binoculars%20Grizz.png',
  './graphics/GrizzlyJohn%20Blue%2001.png',
  './graphics/GrizzlyJohn%20Blue%2002.png',
  './graphics/GrizzlyJohn%20Blue%2003.png',
  './graphics/GrizzlyJohn%20Blue%2004.png',
  './graphics/GrizzlyJohn%20Blue%2005.png',
  './graphics/podcast-mel-robbins.jpg',
  './graphics/podcast-better-human.jpg',
  './graphics/podcast-ologies.jpg',
  './graphics/podcast-mrballen.jpg',
  './graphics/podcast-sysk.jpg'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(async cache => {
    await cache.addAll(APP_SHELL);
    // A failed optional download must never prevent the app from updating.
    if (new Date() < new Date(2026, 11, 26)) {
      await cache.add(FILM).catch(() => {});
    }
  }));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.headers.has("Authorization") || url.searchParams.has("code")) return;
  // Never cache encrypted backup responses or any Netlify function request.
  if (url.pathname.startsWith('/.netlify/functions/') || url.pathname === '/developer.html') return;
  if (url.href === new URL('./graphics/grizzlyjohn-happy-2027.mp4', self.location.href).href) return;
  if (url.href === new URL(FILM, self.location.href).href) {
    if (!event.request.headers.has('Range')) {
      event.respondWith(caches.match(event.request).then(copy => copy || fetch(event.request)));
    }
    return;
  }
  const isCodeAsset = /\.(?:css|js)$/i.test(url.pathname);
  const networkRequest = isCodeAsset
    ? new Request(event.request, { cache: 'reload' })
    : event.request;

  event.respondWith(
    fetch(networkRequest)
      .then(response => {
        if (!response.ok) return response;
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request).then(cached => cached || caches.match('./index.html')))
  );
});
