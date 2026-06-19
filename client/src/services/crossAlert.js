/**
 * crossAlert.js
 * A cross-platform alert utility that works on both React Native (mobile)
 * and Web (Expo web). On web, Alert.alert() is silent — this uses
 * window.confirm / window.alert as fallback.
 */
import { Alert, Platform } from 'react-native';

/**
 * showAlert(title, message)
 * Simple informational alert — no user choice needed.
 */
export const showAlert = (title, message) => {
    if (Platform.OS === 'web') {
        window.alert(message ? `${title}\n\n${message}` : title);
    } else {
        Alert.alert(title, message);
    }
};

/**
 * showConfirm(title, message, onConfirm, options)
 * Confirmation dialog with Cancel / Confirm buttons.
 *
 * options.confirmText   — label for confirm button (default: 'OK')
 * options.cancelText    — label for cancel button  (default: 'Cancel')
 * options.destructive   — true → confirm button is red on native
 */
export const showConfirm = (title, message, onConfirm, options = {}) => {
    const { confirmText = 'OK', cancelText = 'Cancel', destructive = false } = options;

    if (Platform.OS === 'web') {
        const msg = message ? `${title}\n\n${message}` : title;
        if (window.confirm(msg)) {
            onConfirm();
        }
    } else {
        Alert.alert(title, message, [
            { text: cancelText, style: 'cancel' },
            {
                text: confirmText,
                style: destructive ? 'destructive' : 'default',
                onPress: onConfirm,
            },
        ]);
    }
};
