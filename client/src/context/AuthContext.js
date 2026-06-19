import React, { createContext, useState, useEffect, useRef, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';
import { authEvents } from '../services/authEvents';

export const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

const KEYS = {
    token:  'userToken',
    role:   'userRole',
    name:   'userName',
    id:     'userId',
    avatar: 'userAvatar',
    email:  'userEmail',
};

// ── Safe AsyncStorage wrappers (compatible with v1, v2, v3) ──────
// v3 changed the export shape on some bundlers; always call via the
// default export object to avoid "multiGet is not a function" errors.
const Storage = {
    get: (key) => AsyncStorage.getItem(key),

    set: (key, value) => AsyncStorage.setItem(key, value ?? ''),

    // multiGet / multiSet / multiRemove may not exist in v3 web builds —
    // fall back to sequential getItem / setItem / removeItem calls.
    getMany: async (keys) => {
        if (typeof AsyncStorage.multiGet === 'function') {
            return AsyncStorage.multiGet(keys);           // [[key, val], ...]
        }
        // Fallback: sequential reads
        const results = await Promise.all(keys.map(async k => [k, await AsyncStorage.getItem(k)]));
        return results;
    },

    setMany: async (pairs) => {
        if (typeof AsyncStorage.multiSet === 'function') {
            return AsyncStorage.multiSet(pairs);          // pairs: [[key, val], ...]
        }
        await Promise.all(pairs.map(([k, v]) => AsyncStorage.setItem(k, v ?? '')));
    },

    removeMany: async (keys) => {
        if (typeof AsyncStorage.multiRemove === 'function') {
            return AsyncStorage.multiRemove(keys);
        }
        await Promise.all(keys.map(k => AsyncStorage.removeItem(k)));
    },
};

export const AuthProvider = ({ children }) => {
    const [isLoading,  setIsLoading]  = useState(true);
    const [userToken,  setUserToken]  = useState(null);
    const [userRole,   setUserRole]   = useState(null);
    const [userName,   setUserName]   = useState(null);
    const [userId,     setUserId]     = useState(null);
    const [userAvatar, setUserAvatar] = useState(null);
    const [userEmail,  setUserEmail]  = useState(null);

    const isMounted = useRef(true);

    useEffect(() => {
        isMounted.current = true;
        restoreSession();
        const unsubscribe = authEvents.on('logout', _clearState);
        return () => {
            isMounted.current = false;
            unsubscribe();
        };
    }, []);

    // ── Restore session from storage on app start ─────────────────
    const restoreSession = async () => {
        try {
            const pairs = await Storage.getMany(Object.values(KEYS));
            // pairs = [['userToken', 'abc'], ['userRole', 'Admin'], ...]
            const data = {};
            for (const [key, val] of pairs) data[key] = val;

            if (data[KEYS.token] && data[KEYS.role] && isMounted.current) {
                setUserToken(data[KEYS.token]);
                setUserRole(data[KEYS.role]);
                setUserName(data[KEYS.name]   || null);
                setUserId(data[KEYS.id]       || null);
                setUserAvatar(data[KEYS.avatar] || null);
                setUserEmail(data[KEYS.email]  || null);
            }
        } catch (e) {
            console.error('AuthContext: restoreSession error:', e);
        } finally {
            if (isMounted.current) setIsLoading(false);
        }
    };

    // ── Persist all auth data to storage ─────────────────────────
    const _persistSession = async (userData) => {
        if (isMounted.current) {
            setUserToken(userData.token);
            setUserRole(userData.role);
            setUserName(userData.name   || null);
            setUserId(userData._id      || null);
            setUserAvatar(userData.avatar || null);
            setUserEmail(userData.email  || null);
        }
        await Storage.setMany([
            [KEYS.token,  userData.token   || ''],
            [KEYS.role,   userData.role    || ''],
            [KEYS.name,   userData.name    || ''],
            [KEYS.id,     userData._id     || ''],
            [KEYS.avatar, userData.avatar  || ''],
            [KEYS.email,  userData.email   || ''],
        ]);
    };

    // ── Clear React state (called on logout or forced 401) ────────
    const _clearState = () => {
        if (!isMounted.current) return;
        setUserToken(null);
        setUserRole(null);
        setUserName(null);
        setUserId(null);
        setUserAvatar(null);
        setUserEmail(null);
    };

    // ── Login ─────────────────────────────────────────────────────
    const login = async (email, password) => {
        setIsLoading(true);
        try {
            const response = await api.post('/auth/login', { email, password });
            await _persistSession(response.data.data);
            return { success: true };
        } catch (e) {
            return {
                success: false,
                message: e?.response?.data?.message || 'Login failed. Please try again.',
                status:  e?.response?.data?.status,
            };
        } finally {
            if (isMounted.current) setIsLoading(false);
        }
    };

    // ── Register ──────────────────────────────────────────────────
    const register = async (name, email, password, role) => {
        setIsLoading(true);
        try {
            const response = await api.post('/auth/register', { name, email, password, role });
            return { success: true, message: response.data.message };
        } catch (e) {
            return {
                success: false,
                message: e?.response?.data?.message || 'Registration failed. Please try again.',
            };
        } finally {
            if (isMounted.current) setIsLoading(false);
        }
    };

    // ── Update Profile ────────────────────────────────────────────
    const updateProfile = async (updates) => {
        try {
            const response = await api.patch('/auth/profile', updates);
            const user = response.data.data;
            if (isMounted.current) {
                setUserName(user.name   || null);
                setUserAvatar(user.avatar || null);
            }
            await Storage.setMany([
                [KEYS.name,   user.name   || ''],
                [KEYS.avatar, user.avatar || ''],
            ]);
            return { success: true, data: user };
        } catch (e) {
            return { success: false, message: e?.response?.data?.message || 'Update failed.' };
        }
    };

    // ── Change Password ───────────────────────────────────────────
    const changePassword = async (currentPassword, newPassword) => {
        try {
            await api.patch('/auth/change-password', { currentPassword, newPassword });
            return { success: true };
        } catch (e) {
            return { success: false, message: e?.response?.data?.message || 'Password change failed.' };
        }
    };

    // ── Logout ────────────────────────────────────────────────────
    const logout = async () => {
        _clearState();
        try {
            await Storage.removeMany(Object.values(KEYS));
        } catch (e) {
            console.error('AuthContext: logout storage clear error:', e);
        }
    };

    return (
        <AuthContext.Provider value={{
            login, logout, register, updateProfile, changePassword,
            isLoading, userToken, userRole, userName, userId, userAvatar, userEmail,
        }}>
            {children}
        </AuthContext.Provider>
    );
};
