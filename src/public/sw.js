const CACHE_STATIC = 'story-app-static-v6';
const CACHE_API = 'story-api-cache-v6';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/app.css',
  '/app.bundle.js',
  '/img/favicon.png',
];

// ================= INDEXED DB =================
const idb = (() => {
  function promisify(request) {
    return new Promise((res, rej) => {
      request.onsuccess = () => res(request.result);
      request.onerror = () => rej(request.error);
    });
  }

  function openDB(name, version, upgrade) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(name, version);

      req.onupgradeneeded = (e) => {
        upgrade(req.result);
      };

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  return { openDB, promisify };
})();

const DB_NAME = 'story-app';
const DB_VERSION = 7;

let dbPromise = idb.openDB(DB_NAME, DB_VERSION, (db) => {
  if (!db.objectStoreNames.contains('pending-stories')) {
    db.createObjectStore('pending-stories', { keyPath: 'id' });
  }
  if (!db.objectStoreNames.contains('auth')) {
    db.createObjectStore('auth', { keyPath: 'key' });
  }
});

let authToken = null;

// ================= INSTALL =================
self.addEventListener('install', (event) => {
  console.log('[SW] Installing...');

  self.skipWaiting();

  event.waitUntil(
    caches.open(CACHE_STATIC).then(async (cache) => {
      for (const url of STATIC_ASSETS) {
        try {
          const res = await fetch(url);
          if (res.ok) {
            await cache.put(url, res);
          }
        } catch (err) {
          console.warn('❌ Cache gagal:', url);
        }
      }
    })
  );
});

// ================= ACTIVATE =================
self.addEventListener('activate', (event) => {
  console.log('[SW] Activated');

  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys.map((key) => {
          if (key !== CACHE_STATIC && key !== CACHE_API) {
            return caches.delete(key);
          }
        })
      );

      const db = await dbPromise;
      const tx = db.transaction('auth');
      const store = tx.objectStore('auth');
      const req = store.get('token');

      const token = await idb.promisify(req);
      if (token) authToken = token.value;
    })()
  );

  self.clients.claim();
});

// ================= MESSAGE =================
self.addEventListener('message', async (event) => {
  if (!event.data) return;

  if (event.data.type === 'SET_TOKEN') {
    authToken = event.data.token;

    const db = await dbPromise;
    const tx = db.transaction('auth', 'readwrite');
    tx.objectStore('auth').put({ key: 'token', value: authToken });

    console.log('[SW] Token disimpan');
  }

  if (event.data.type === 'SYNC_NOW') {
    console.log('[SW] Manual sync');
    syncPendingStories();
  }
});

// ================= FETCH =================
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (url.pathname.includes('/login') || url.pathname.includes('/register')) {
    return;
  }

  // ================= POST STORY =================
  if (
    url.origin === 'https://story-api.dicoding.dev' &&
    url.pathname.includes('/v1/stories') &&
    request.method === 'POST'
  ) {
    event.respondWith(handlePostStory(request));
    return;
  }

  // ================= API CACHE =================
  if (url.origin === 'https://story-api.dicoding.dev') {
    event.respondWith(
      caches.open(CACHE_API).then(async (cache) => {
        try {
          const res = await fetch(request);
          if (res.ok) cache.put(request, res.clone());
          return res;
        } catch {
          return (
            (await cache.match(request)) ||
            new Response(JSON.stringify({ listStory: [] }), {
              headers: { 'Content-Type': 'application/json' },
            })
          );
        }
      })
    );
    return;
  }

  // ================= STATIC =================
  event.respondWith(
    caches.match(request).then((res) => res || fetch(request))
  );
});

// ================= HANDLE POST =================
async function handlePostStory(request) {
  try {
    return await fetch(request.clone());
  } catch (err) {
    console.log('[SW] Offline → simpan');

    const formData = await request.formData();

    const db = await dbPromise;
    const tx = db.transaction('pending-stories', 'readwrite');

    tx.objectStore('pending-stories').add({
      id: Date.now(),
      description: formData.get('description'),
      lat: formData.get('lat'),
      lon: formData.get('lon'),
      photo: await fileToBase64(formData.get('photo')),
    });

    return new Response(
      JSON.stringify({ offline: true }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// ================= SYNC =================
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-pending-stories') {
    event.waitUntil(syncPendingStories());
  }
});

async function syncPendingStories() {
  console.log('[SW] Sync jalan...');

  const db = await dbPromise;
  const tx = db.transaction('pending-stories', 'readonly');
  const store = tx.objectStore('pending-stories');

  const all = await idb.promisify(store.getAll());

  if (!all.length) return;

  if (!authToken) {
    const tx2 = db.transaction('auth');
    const token = await idb.promisify(
      tx2.objectStore('auth').get('token')
    );
    authToken = token?.value;
  }

  for (const story of all) {
    try {
      const formData = new FormData();
      formData.append('description', story.description);
      if (story.lat) formData.append('lat', story.lat);
      if (story.lon) formData.append('lon', story.lon);

      const blob = base64ToBlob(story.photo);
      formData.append('photo', blob, 'offline.jpg');

      const res = await fetch(
        'https://story-api.dicoding.dev/v1/stories',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
          body: formData,
        }
      );

      if (res.ok) {
        const delTx = db.transaction('pending-stories', 'readwrite');
        delTx.objectStore('pending-stories').delete(story.id);

        console.log('[SW] ✅ berhasil sync:', story.id);
      }
    } catch (err) {
      console.error('[SW] ❌ gagal sync:', err);
    }
  }
}

// ================= HELPER =================
function fileToBase64(file) {
  return new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onload = () => res(reader.result);
    reader.onerror = rej;
    reader.readAsDataURL(file);
  });
}

function base64ToBlob(base64) {
  const [meta, data] = base64.split(',');
  const mime = meta.match(/:(.*?);/)[1];
  const bin = atob(data);
  const arr = new Uint8Array(bin.length);

  for (let i = 0; i < bin.length; i++) {
    arr[i] = bin.charCodeAt(i);
  }

  return new Blob([arr], { type: mime });
}