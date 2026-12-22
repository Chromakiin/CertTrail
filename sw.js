/**
 * Service Worker：让证迹在断网时也能打开。
 *
 * 策略：
 *   - 导航请求：网络优先，失败回落缓存（保证更新能拿到新壳）
 *   - 静态资源：缓存优先，后台静默更新（stale-while-revalidate）
 *
 * 版本号变化时会清理旧缓存，避免用户长期看到旧代码。
 */
const VERSION = 'certtrail-v42';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/styles/app.css',
  './assets/js/app.js','./assets/js/examDates.js','./assets/js/forecast.js','./assets/js/agenda.js','./assets/js/reminders.js','./assets/js/grove.js','./assets/js/resume.js','./assets/js/records.js','./assets/js/tools.js','./assets/js/results.js','./assets/js/obligations.js',
  './assets/js/checks.js','./assets/js/bulk.js','./assets/js/views/flight.js','./assets/js/nations.js','./assets/js/nationality.js','./assets/js/history.js','./assets/js/schools.js','./assets/js/schoolData.js','./assets/js/papers.js',
  ...['tesseract.min.js','worker.min.js','tesseract-core-lstm.wasm.js','chi_sim.traineddata','eng.traineddata','pdf.min.js','pdf.worker.min.js'].map(x=>'./assets/offline/'+x),
  './assets/js/entry.js',
  './assets/js/ui.js',
  './assets/js/utils.js',
  './assets/js/icons.js',
  './assets/js/db.js',
  './assets/js/identity.js',
  './assets/js/model.js',
  './assets/js/store.js',
  './assets/js/charts.js',
  './assets/js/seed.js',
  './assets/js/sample.js',
  './assets/js/profile.js',
  './assets/js/eligibility.js',
  './assets/js/views/dashboard.js',
  './assets/js/views/certificates.js',
  './assets/js/views/detail.js',
  './assets/js/views/editor.js',
  './assets/js/views/exams.js','./assets/js/views/examCatalog.js',
  './assets/js/views/catalog.js',
  './assets/js/views/profile.js',
  './assets/js/views/plan.js',
  './assets/js/views/settings.js',
  './assets/js/views/onboarding.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(SHELL).catch(() => {
        // 某个资源 404 不该让整个安装失败
        return Promise.all(SHELL.map((url) => cache.add(url).catch(() => null)));
      }))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => /^certtrail-v[0-9]+$/.test(k) && k !== VERSION).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  const relative=url.href.slice(self.registration.scope.length)
  if (!['','index.html','manifest.webmanifest'].includes(relative) && !relative.startsWith('assets/')) return;
  if (url.search || request.headers.has('Authorization') || request.cache==='no-store') return;
  const cached = key => caches.open(VERSION).then(cache => cache.match(key))
  const cacheable = res => res.ok && !res.redirected && res.status===200 && !/no-store|private/i.test(res.headers.get('cache-control')||'')


  // 导航：网络优先，断网回落缓存
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if(!cacheable(res))return res;
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(request, copy)).catch(() => {});
          return res;
        })
        .catch(() => cached(request).then((hit) => hit || cached('./index.html')))
    );
    return;
  }

  // 静态资源：缓存优先 + 后台更新
  event.respondWith(
    cached(request).then((hit) => {
      const network = fetch(request)
        .then((res) => {
          if (cacheable(res)) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
