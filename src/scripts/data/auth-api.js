import CONFIG from '../config';
import { setAuth } from '../utils/auth';

const cleanBaseUrl = CONFIG.BASE_URL.replace(/\/+$/, '');
const ENDPOINTS = {
    REGISTER: `${cleanBaseUrl}/register`,
    LOGIN: `${cleanBaseUrl}/login`,
};

async function safeFetchJson(url, options) {
    const response = await fetch(url, options);
    const contentType = response.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
        try {
            const json = await response.json();
            return { ok: response.ok, status: response.status, data: json };
        } catch (err) {
            console.error(`[API] JSON parse error dari ${url}:`, err);
            throw new Error('Server mengembalikan JSON tidak valid.');
        }
    } else {
        const text = await response.text();
        console.warn(
            `[API] Response bukan JSON dari ${url} (status ${response.status}):`,
            text.slice(0, 300)
        );
        throw new Error(
            'Server tidak mengembalikan JSON (kemungkinan halaman error atau method tidak diizinkan).'
        );
    }
}

export async function register({ name, email, password }) {
    try {
        console.log(`[API] Register → ${ENDPOINTS.REGISTER}`);
        const { ok, status, data } = await safeFetchJson(ENDPOINTS.REGISTER, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password }),
        });

        if (!ok || data.error) {
            throw new Error(data.message || `Pendaftaran gagal: ${status}`);
        }

        return data;
    } catch (error) {
        console.error('API Error (register):', error);
        return { error: true, message: error.message };
    }
}

export async function login({ email, password }) {
    try {
        console.log(`[API] Login → ${ENDPOINTS.LOGIN}`);
        const { ok, status, data } = await safeFetchJson(ENDPOINTS.LOGIN, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });

        if (!ok || data.error) {
            throw new Error(data.message || `Login gagal: ${status}`);
        }

        if (data.loginResult?.token) {
            setAuth(data.loginResult);
            console.log('[Auth] Token tersimpan oleh setAuth()');
        } else {
            console.warn('[Auth] Token tidak ditemukan di respons login!');
        }

        return data;
    } catch (error) {
        console.error('API Error (login):', error);
        return { error: true, message: error.message };
    }
}
