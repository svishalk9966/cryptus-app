/**
 * notificationService.js
 * 
 * In-app notification infrastructure for Cryptus.
 * Currently handles local state notifications.
 * Designed to be extended with push notifications (Expo Notifications) in future.
 * 
 * Usage:
 *   import { notificationService } from '../services/notificationService';
 *   notificationService.scheduleLocal('Title', 'Body');
 */

const listeners = new Set();
const notificationQueue = [];

const notificationService = {
    /**
     * Schedule an in-app local notification.
     * In future: call Expo Notifications here.
     */
    scheduleLocal: (title, body, data = {}) => {
        const notification = {
            id: Date.now().toString(),
            title,
            body,
            data,
            timestamp: new Date().toISOString(),
            read: false,
        };
        notificationQueue.unshift(notification);
        // Keep last 50 notifications
        if (notificationQueue.length > 50) notificationQueue.pop();
        // Notify all listeners
        listeners.forEach(fn => fn(notification));
        return notification.id;
    },

    /**
     * Get all notifications (most recent first).
     */
    getAll: () => [...notificationQueue],

    /**
     * Get unread count.
     */
    getUnreadCount: () => notificationQueue.filter(n => !n.read).length,

    /**
     * Mark notification as read.
     */
    markRead: (id) => {
        const n = notificationQueue.find(n => n.id === id);
        if (n) n.read = true;
    },

    /**
     * Mark all as read.
     */
    markAllRead: () => {
        notificationQueue.forEach(n => { n.read = true; });
    },

    /**
     * Subscribe to new notifications.
     * Returns an unsubscribe function.
     */
    subscribe: (fn) => {
        listeners.add(fn);
        return () => listeners.delete(fn);
    },

    /**
     * Clear all notifications.
     */
    clear: () => {
        notificationQueue.length = 0;
        listeners.forEach(fn => fn(null));
    },

    // ── Convenience methods for specific events ──────────────────

    /** Called when student submits an attendance request */
    onStudentSubmittedRequest: (studentName, courseName, date) => {
        return notificationService.scheduleLocal(
            'New Attendance Request',
            `${studentName} requested attendance for ${courseName} on ${date}`,
            { type: 'attendance_request', screen: 'TAttReqTab' }
        );
    },

    /** Called when teacher approves student's request */
    onRequestApproved: (courseName, date) => {
        return notificationService.scheduleLocal(
            'Attendance Request Approved ✅',
            `Your attendance for ${courseName} on ${date} has been approved`,
            { type: 'request_approved', screen: 'SAttReqTab' }
        );
    },

    /** Called when teacher rejects student's request */
    onRequestRejected: (courseName, date) => {
        return notificationService.scheduleLocal(
            'Attendance Request Rejected',
            `Your attendance request for ${courseName} on ${date} was not approved`,
            { type: 'request_rejected', screen: 'SAttReqTab' }
        );
    },
};

export { notificationService };
