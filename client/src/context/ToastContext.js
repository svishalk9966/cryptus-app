import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { View, Text, Animated, StyleSheet, Platform } from 'react-native';

const ToastContext = createContext();
export const useToast = () => useContext(ToastContext);

const ICONS = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
const COLORS = {
    success: { bg: '#1B5E20', border: '#4CAF50', text: '#E8F5E9' },
    error:   { bg: '#B71C1C', border: '#EF5350', text: '#FFEBEE' },
    warning: { bg: '#E65100', border: '#FF9800', text: '#FFF3E0' },
    info:    { bg: '#0D47A1', border: '#2196F3', text: '#E3F2FD' },
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const idRef = useRef(0);

    const show = useCallback((message, type = 'info', duration = 3000) => {
        const id = ++idRef.current;
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration);
    }, []);

    const toast = {
        success: (msg, dur) => show(msg, 'success', dur),
        error:   (msg, dur) => show(msg, 'error',   dur),
        warning: (msg, dur) => show(msg, 'warning', dur),
        info:    (msg, dur) => show(msg, 'info',    dur),
    };

    return (
        <ToastContext.Provider value={toast}>
            {children}
            <View style={styles.container} pointerEvents="none">
                {toasts.map(t => {
                    const c = COLORS[t.type] || COLORS.info;
                    return (
                        <View key={t.id} style={[styles.toast, { backgroundColor: c.bg, borderLeftColor: c.border }]}>
                            <Text style={styles.icon}>{ICONS[t.type]}</Text>
                            <Text style={[styles.msg, { color: c.text }]} numberOfLines={2}>{t.message}</Text>
                        </View>
                    );
                })}
            </View>
        </ToastContext.Provider>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute', top: Platform.OS === 'ios' ? 60 : 40,
        left: 16, right: 16, zIndex: 9999,
    },
    toast: {
        flexDirection: 'row', alignItems: 'center',
        padding: 14, borderRadius: 14, marginBottom: 8,
        borderLeftWidth: 4, shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3,
        shadowRadius: 8, elevation: 10,
    },
    icon: { fontSize: 16, marginRight: 10 },
    msg:  { flex: 1, fontSize: 14, fontWeight: '600', lineHeight: 20 },
});
