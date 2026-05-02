const AUTH_KEY = 'authData';

export function setAuth(loginResult) {
    if (!loginResult || !loginResult.token) {
        console.error('setAuth requires a loginResult object with a token.');
        return;
    }

    localStorage.setItem(AUTH_KEY, JSON.stringify(loginResult));
    window.dispatchEvent(new CustomEvent('auth:change'));

    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
            type: 'SET_TOKEN',
            token: loginResult.token,
        });
        console.log('[Auth] Token dikirim ke Service Worker');
    } else {
        console.warn('[Auth] Tidak ada service worker aktif, token tidak terkirim.');
    }
}


export function getToken() {
    const authData = localStorage.getItem(AUTH_KEY);
    if (!authData) return null;

    try {
        const data = JSON.parse(authData);
        return data.token;
    } catch (e) {
        return null;
    }
}

export function getUser() {
    const authData = localStorage.getItem(AUTH_KEY);
    if (!authData) return null;

    try {
        const data = JSON.parse(authData);
        return { id: data.id || data.userId || null, name: data.name || 'User' };
    } catch (e) {
        return null;
    }
}

export function clearAuth() {
    localStorage.removeItem(AUTH_KEY);
    window.dispatchEvent(new CustomEvent('auth:change'));
}

export function checkAuth() {
    return !!getToken();
}
