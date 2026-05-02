import CONFIG from '../config';
import { getToken } from '../utils/auth';
import Database from '../database';
import { showLocalNotification } from '../utils/notification'; 

export const VAPID_PUBLIC_KEY = 'BCCs2eonMI-6H2ctvFaWg-UYdDv387Vno_bzUzALpB442r2lCnsHmtrx8biyPi_E-1fSGABK_Qs_GlvPoJJqxbk';

const ENDPOINTS = {
  STORIES: `${CONFIG.BASE_URL}/stories`,
  STORIES_GUEST: `${CONFIG.BASE_URL}/stories/guest`,
  NOTIFICATIONS_SUBSCRIBE: `${CONFIG.BASE_URL}/notifications/subscribe`,
};

function buildAuthHeader() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ================= GET ALL STORIES (FIX OFFLINE) =================
export async function getAllStories(options = {}) {
  const headers = buildAuthHeader();
  const url = new URL(ENDPOINTS.STORIES);

  if (options.location === 1) {
    url.searchParams.set('location', 1);
  }

  try {
    const fetchResponse = await fetch(url.toString(), { headers });
    const responseJson = await fetchResponse.json();

    if (!fetchResponse.ok || responseJson.error) {
      throw new Error(responseJson.message);
    }

    await Promise.all(
      responseJson.listStory.map(story =>
        Database.putSavedStory(story)
      )
    );

    return responseJson;

  } catch (error) {
    console.warn('⚠️ Offline → ambil dari IndexedDB');

    const offlineData = await Database.getAllSavedStories();

    return {
      error: false,
      message: 'Offline mode',
      listStory: offlineData,
    };
  }
}

// ================= ADD STORY =================
export async function addNewStory(formData) {
  const headers = buildAuthHeader();

  if (!headers.Authorization) {
    return { error: true, message: 'Anda belum login. Token tidak ditemukan.' };
  }

  try {
    const response = await fetch(ENDPOINTS.STORIES, {
      method: 'POST',
      headers,
      body: formData,
    });

    const responseJson = await response.json();

    if (!response.ok || responseJson.error) {
      const errorMessage = responseJson.message || `Gagal menambah cerita (status: ${response.status}).`;
      return { error: true, message: errorMessage };
    }

    showLocalNotification('Story', 'Story berhasil dikirim 🚀');

    return responseJson;

  } catch (error) {
    console.warn('⚠️ Offline — simpan ke IndexedDB');

    try {
      const description = formData.get('description');
      const photo = formData.get('photo');
      const lat = formData.get('lat');
      const lon = formData.get('lon');

      await Database.putPendingStory({
        description,
        photo,
        lat,
        lon,
        date: Date.now(),
      });

      if ('serviceWorker' in navigator && 'SyncManager' in window) {
        const reg = await navigator.serviceWorker.ready;
        await reg.sync.register('sync-pending-stories');
      }

      showLocalNotification('Offline', 'Story disimpan & akan dikirim saat online 📡');

      return {
        offline: true,
        message: 'Story disimpan offline dan akan dikirim saat online.',
      };

    } catch (dbErr) {
      console.error('❌ Gagal simpan ke IndexedDB:', dbErr);
      return { error: true, message: 'Gagal menyimpan story ke pending.' };
    }
  }
}

// ================= GET DETAIL =================
export async function getStoryById(id) {
  const headers = buildAuthHeader();

  try {
    const response = await fetch(`${ENDPOINTS.STORIES}/${id}`, { headers });
    const responseJson = await response.json();

    if (!response.ok || responseJson.error) {
      const message = responseJson.message || `Gagal mengambil cerita (status: ${response.status}).`;
      return { error: true, message, story: null };
    }

    return responseJson;

  } catch (error) {
    return { error: true, message: error.message || 'Koneksi ke server gagal.', story: null };
  }
}

// ================= GUEST =================
export async function addStoryAsGuest({ description, photo, lat = null, lon = null }) {
  const formData = new FormData();
  formData.append('description', description);
  formData.append('photo', photo);
  if (lat != null) formData.append('lat', lat);
  if (lon != null) formData.append('lon', lon);

  try {
    const response = await fetch(ENDPOINTS.STORIES_GUEST, {
      method: 'POST',
      body: formData,
    });

    const responseJson = await response.json();

    if (!response.ok || responseJson.error) {
      const errorMessage = responseJson.message || `Gagal kirim cerita guest (status: ${response.status}).`;
      return { error: true, message: errorMessage };
    }

    return responseJson;

  } catch (error) {
    return { error: true, message: error.message || 'Koneksi gagal saat kirim cerita guest.' };
  }
}

// ================= NOTIFICATION =================
export async function subscribeNotification(subscriptionData) {
  const headers = {
    ...buildAuthHeader(),
    'Content-Type': 'application/json',
  };

  if (!headers.Authorization) {
    return { error: true, message: 'Anda belum login. Token tidak ditemukan.' };
  }

  try {
    const response = await fetch(ENDPOINTS.NOTIFICATIONS_SUBSCRIBE, {
      method: 'POST',
      headers,
      body: JSON.stringify(subscriptionData),
    });

    const responseJson = await response.json();

    if (!response.ok || responseJson.error) {
      const errorMessage = responseJson.message || `Gagal subscribe (status: ${response.status}).`;
      return { error: true, message: errorMessage };
    }

    return responseJson;

  } catch (error) {
    return { error: true, message: error.message || 'Koneksi gagal saat subscribe notifikasi.' };
  }
}

export async function unsubscribeNotification(endpoint) {
  const headers = {
    ...buildAuthHeader(),
    'Content-Type': 'application/json',
  };

  if (!headers.Authorization) {
    return { error: true, message: 'Anda belum login. Token tidak ditemukan.' };
  }

  try {
    const response = await fetch(ENDPOINTS.NOTIFICATIONS_SUBSCRIBE, {
      method: 'DELETE',
      headers,
      body: JSON.stringify({ endpoint }),
    });

    const responseJson = await response.json();

    if (!response.ok || responseJson.error) {
      const errorMessage = responseJson.message || `Gagal unsubscribe (status: ${response.status}).`;
      return { error: true, message: errorMessage };
    }

    return responseJson;

  } catch (error) {
    return { error: true, message: error.message || 'Koneksi gagal saat unsubscribe notifikasi.' };
  }
}