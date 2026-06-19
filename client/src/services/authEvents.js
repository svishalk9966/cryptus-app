/**
 * Lightweight event emitter for cross-module communication.
 * Used to signal AuthContext from api.js without circular imports.
 *
 * Usage:
 *   Emit:    authEvents.emit('logout')
 *   Listen:  const unsub = authEvents.on('logout', handler)
 *   Cleanup: unsub()
 */

const listeners = {};

export const authEvents = {
    on: (event, callback) => {
        if (!listeners[event]) listeners[event] = [];
        listeners[event].push(callback);
        // Return unsubscribe function
        return () => {
            listeners[event] = listeners[event].filter(fn => fn !== callback);
        };
    },
    emit: (event, ...args) => {
        (listeners[event] || []).forEach(fn => fn(...args));
    },
};
