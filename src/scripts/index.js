import '../style/style.css';
import App from './pages/app';
import { checkAuth } from './utils/auth';
import 'leaflet/dist/leaflet.css';

// ================= BODY CLASS =================
const setBodyClass = () => {
  const isAuthPage =
    location.hash === '#/login' || location.hash === '#/register';

  document.body.classList.toggle('auth-page', isAuthPage);
};

// ================= TOKEN → INDEXEDDB =================
function saveTokenToIDB(token) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('story-app', 7);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains('auth')) {
        db.createObjectStore('auth');
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('auth', 'readwrite');
      const store = tx.objectStore('auth');

      store.put(token, 'token');

      tx.oncomplete = () => {
        console.log('✅ Token disimpan ke IndexedDB');
        resolve();
      };

      tx.onerror = () => reject(tx.error);
    };

    request.onerror = () => reject(request.error);
  });
}

// ================= MAIN =================
document.addEventListener('DOMContentLoaded', async () => {
  checkAuth();

  const content = document.querySelector('#app');
  const app = new App({ content });

  setBodyClass();
  await app.renderPage();

  window.addEventListener('hashchange', async () => {
    setBodyClass();
    await app.renderPage();
  });

  // ================= SERVICE WORKER =================
  let registration = null;

  if ('serviceWorker' in navigator) {
    try {
      registration = await navigator.serviceWorker.register('/sw.js');
      console.log('✅ SW registered');

      await navigator.serviceWorker.ready;
      console.log('✅ SW ready');
    } catch (err) {
      console.error('❌ SW gagal:', err);
    }
  }

  // ================= TOKEN FLOW (FIX UTAMA) =================
  const token = localStorage.getItem('token');

  if (token) {
    try {

      await saveTokenToIDB(token);

      if (registration && registration.active) {
        registration.active.postMessage({
          type: 'SET_TOKEN',
          token,
        });

        console.log('📤 Token dikirim ke SW:', token);
      }

    } catch (err) {
      console.error('❌ Gagal simpan token:', err);
    }
  }

  // ================= ONLINE → TRIGGER SYNC =================
  window.addEventListener('online', async () => {
    console.log('🌐 ONLINE → sync manual jalan');

    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;

      if (reg.active) {
        reg.active.postMessage({ type: 'SYNC_NOW' });
      }
    }
  });
});