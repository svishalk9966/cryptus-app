import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const useSettings = () => {
    const { userName, userEmail, userAvatar, updateProfile, changePassword } = useAuth();
    const toast = useToast();
    const [saving, setSaving] = useState(false);

    const saveProfile = async (data) => {
        setSaving(true);
        const r = await updateProfile(data);
        setSaving(false);
        if (r.success) toast.success('Profile updated!');
        else toast.error(r.message);
        return r;
    };

    const savePassword = async (current, next) => {
        if (!current || !next) { toast.warning('Both fields required'); return { success: false }; }
        if (next.length < 6)   { toast.warning('Min 6 characters');    return { success: false }; }
        setSaving(true);
        const r = await changePassword(current, next);
        setSaving(false);
        if (r.success) toast.success('Password changed!');
        else toast.error(r.message || 'Wrong current password');
        return r;
    };

    return { saving, saveProfile, savePassword, userName, userEmail, userAvatar };
};
