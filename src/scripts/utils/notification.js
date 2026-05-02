import { getToken } from './auth';
import {
  VAPID_PUBLIC_KEY,
  subscribeNotification,
  unsubscribeNotification
} from '../data/story-api';

// ================= HELPER =================
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)));
}

// ================= SAFE SW =================
async function getSWRegistration() {
  if (!('serviceWorker' in navigator)) return null;

  try {
    const reg = await navigator.serviceWorker.ready;
    return reg?.active ? reg : null;
  } catch {
    return null;
  }
}

// ================= LOCAL NOTIFICATION (FIX TOTAL) =================
export async function showLocalNotification(title, options = {}) {
  try {
    if (!('Notification' in window)) return;

    let permission = Notification.permission;

    if (permission !== 'granted') {
      permission = await Notification.requestPermission();
    }

    if (permission !== 'granted') return;

    const registration = await getSWRegistration();

    if (!registration) {
      new Notification(title, {
        body: options.body || '',
        icon: options.icon || '/favicon.png',
      });
      return;
    }

    registration.showNotification(title, {
      body: options.body || '',
      icon: options.icon || '/favicon.png',
      badge: '/favicon.png',
      data: options.data || {},
    });

  } catch (err) {
    console.warn('Notif gagal:', err);
  }
}

// ================= CHECK STATUS =================
export async function checkSubscriptionStatus() {
  try {
    const registration = await getSWRegistration();
    if (!registration) return null;
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

// ================= SUBSCRIBE =================
export async function subscribe() {
  const token = getToken();
  if (!token) {
    return { success: false, message: 'Harus login dulu' };
  }

  try {
    const registration = await getSWRegistration();
    if (!registration) throw new Error('SW belum ready');

    await Notification.requestPermission();

    if (Notification.permission !== 'granted') {
      return { success: false, message: 'Permission ditolak' };
    }

    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      const key = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);

      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      });
    }

    const subData = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey('p256dh')))),
        auth: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey('auth')))),
      },
    };

    const res = await subscribeNotification(subData);
    if (res.error) throw new Error(res.message);

    showLocalNotification('Subscribe berhasil 🎉', {
      body: 'Kamu akan dapat update story',
    });

    return { success: true, message: res.message };

  } catch (err) {
    return { success: false, message: err.message };
  }
}

// ================= UNSUBSCRIBE =================
export async function unsubscribe() {
  try {
    const registration = await getSWRegistration();
    if (!registration) return { success: false, message: 'SW belum ready' };

    const sub = await registration.pushManager.getSubscription();
    if (!sub) return { success: true, message: 'Sudah unsubscribe' };

    await unsubscribeNotification(sub.endpoint);
    await sub.unsubscribe();

    showLocalNotification('Unsubscribe', {
      body: 'Kamu berhenti menerima notif',
    });

    return { success: true, message: 'Berhasil unsubscribe' };

  } catch (err) {
    return { success: false, message: err.message };
  }
}