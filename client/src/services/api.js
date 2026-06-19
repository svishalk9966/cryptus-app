import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { authEvents } from './authEvents';

/**
 * BASE URL CONFIG
 * - Web (Expo web / browser): always localhost
 * - Android emulator: 10.0.2.2 (maps to host machine localhost)
 * - Physical device / iOS: set LAN_IP to your machine's local IP
 *   Windows: ipconfig → IPv4 Address
 *   Mac/Linux: ifconfig
 */
const LAN_IP = '192.168.1.96'; // <-- update for physical device testing
const PORT   = 3000;

const BASE_URL =
    Platform.OS === 'web'
        ? `http://localhost:${PORT}/api`
        : Platform.OS === 'android'
            ? `http://10.0.2.2:${PORT}/api`       // Android emulator
            : `http://${LAN_IP}:${PORT}/api`;      // iOS / physical device

const api = axios.create({
    baseURL: BASE_URL,
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor — attach JWT token ────────────────────────
api.interceptors.request.use(async (config) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        if (token) config.headers.Authorization = `Bearer ${token}`;
    } catch (e) {
        console.warn('api: could not read token from storage:', e);
    }
    return config;
}, (error) => Promise.reject(error));

// ── Response interceptor — handle expired/invalid tokens ──────────
// Only log out on 401 (truly unauthorized / token expired).
// Do NOT log out on 403 (forbidden — wrong role, inactive account).
// Do NOT log out on auth endpoints themselves (login returns 401 for wrong password).
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const status = error?.response?.status;
        const url    = error?.config?.url || '';
        const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');

        if (status === 401 && !isAuthEndpoint) {
            try {
                const storedToken = await AsyncStorage.getItem('userToken');
                if (storedToken) {
                    // Token exists but server rejected it — clear everything and redirect to login
                    await AsyncStorage.removeItem('userToken');
                    await AsyncStorage.removeItem('userRole');
                    await AsyncStorage.removeItem('userName');
                    await AsyncStorage.removeItem('userId');
                    await AsyncStorage.removeItem('userAvatar');
                    await AsyncStorage.removeItem('userEmail');
                    authEvents.emit('logout');
                }
            } catch (e) {
                console.error('api: failed to clear session on 401:', e);
            }
        }
        return Promise.reject(error);
    }
);

export default api;
