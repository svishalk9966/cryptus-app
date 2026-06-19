import React, { useState, useContext } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    TextInput, Switch, ActivityIndicator,
} from 'react-native';
import { AuthContext } from '../../context/AuthContext';
import { showAlert, showConfirm } from '../../services/crossAlert';

const ROLE_CONFIG = {
    Admin:   { color: '#1A237E', badge: '👑', label: 'System Administrator' },
    Teacher: { color: '#1565C0', badge: '👨‍🏫', label: 'Teacher' },
    Student: { color: '#0277BD', badge: '👨‍🎓', label: 'Student' },
};

const SectionTitle = ({ title }) => (
    <Text style={styles.sectionTitle}>{title.toUpperCase()}</Text>
);

const SettingsScreen = () => {
    const {
        userName, userRole, userEmail, userStatus,
        darkMode, notifications, updateProfile, changePassword, saveSettings, logout,
    } = useContext(AuthContext);

    const config = ROLE_CONFIG[userRole] || ROLE_CONFIG.Student;

    // Profile form
    const [editingProfile, setEditingProfile] = useState(false);
    const [profileName, setProfileName] = useState(userName || '');
    const [profileUsername, setProfileUsername] = useState('');
    const [profileSaving, setProfileSaving] = useState(false);

    // Password form
    const [editingPassword, setEditingPassword] = useState(false);
    const [currentPwd, setCurrentPwd] = useState('');
    const [newPwd, setNewPwd] = useState('');
    const [confirmPwd, setConfirmPwd] = useState('');
    const [pwdSaving, setPwdSaving] = useState(false);

    // Settings
    const [notifEnabled, setNotifEnabled] = useState(notifications);
    const [darkModeEnabled, setDarkModeEnabled] = useState(darkMode);

    const handleSaveProfile = async () => {
        if (!profileName.trim()) return showAlert('Error', 'Name cannot be empty');
        setProfileSaving(true);
        const result = await updateProfile({ name: profileName.trim(), username: profileUsername.trim() });
        setProfileSaving(false);
        if (result.success) {
            showAlert('Success', 'Profile updated successfully ✓');
            setEditingProfile(false);
        } else {
            showAlert('Error', result.message);
        }
    };

    const handleChangePassword = async () => {
        if (!currentPwd || !newPwd || !confirmPwd) return showAlert('Error', 'All fields are required');
        if (newPwd !== confirmPwd) return showAlert('Error', 'New passwords do not match');
        if (newPwd.length < 6) return showAlert('Error', 'Password must be at least 6 characters');
        setPwdSaving(true);
        const result = await changePassword(currentPwd, newPwd);
        setPwdSaving(false);
        if (result.success) {
            showAlert('Success', 'Password changed successfully ✓');
            setEditingPassword(false);
            setCurrentPwd(''); setNewPwd(''); setConfirmPwd('');
        } else {
            showAlert('Error', result.message);
        }
    };

    const handleToggleNotifications = async (value) => {
        setNotifEnabled(value);
        await saveSettings({ notifications: value });
    };

    const handleToggleDarkMode = async (value) => {
        setDarkModeEnabled(value);
        await saveSettings({ darkMode: value });
        showAlert('Note', 'Dark mode will fully apply after restart.');
    };

    const handleLogout = () => {
        showConfirm('Sign Out', 'Are you sure you want to sign out?', logout,
            { confirmText: 'Sign Out', destructive: true }
        );
    };

    const StatusBadge = ({ status }) => {
        const map = {
            active:   { color: '#2E7D32', bg: '#E8F5E9', label: '● Active' },
            pending:  { color: '#E65100', bg: '#FFF3E0', label: '⏳ Pending Approval' },
            rejected: { color: '#C62828', bg: '#FFEBEE', label: '✕ Rejected' },
            disabled: { color: '#546E7A', bg: '#ECEFF1', label: '◉ Disabled' },
        };
        const s = map[status] || map.active;
        return (
            <View style={[styles.statusBadge, { backgroundColor: s.bg }]}>
                <Text style={[styles.statusBadgeText, { color: s.color }]}>{s.label}</Text>
            </View>
        );
    };

    return (
        <ScrollView style={[styles.container, darkModeEnabled && styles.darkBg]} contentContainerStyle={styles.scroll}>

            {/* Profile Header */}
            <View style={[styles.profileHeader, { backgroundColor: config.color }]}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarEmoji}>{config.badge}</Text>
                </View>
                <Text style={styles.headerName}>{userName || 'User'}</Text>
                <Text style={styles.headerRole}>{config.label}</Text>
                <StatusBadge status={userStatus || 'active'} />
            </View>

            {/* Account Info */}
            <View style={styles.card}>
                <SectionTitle title="Account Information" />
                <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Email</Text>
                    <Text style={styles.infoValue}>{userEmail || '—'}</Text>
                </View>
                <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Role</Text>
                    <Text style={styles.infoValue}>{userRole}</Text>
                </View>
                <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                    <Text style={styles.infoLabel}>Account Status</Text>
                    <StatusBadge status={userStatus || 'active'} />
                </View>
            </View>

            {/* Profile Update */}
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <SectionTitle title="Profile" />
                    <TouchableOpacity onPress={() => setEditingProfile(!editingProfile)}>
                        <Text style={[styles.editBtn, { color: config.color }]}>
                            {editingProfile ? 'Cancel' : 'Edit'}
                        </Text>
                    </TouchableOpacity>
                </View>

                {editingProfile ? (
                    <>
                        <Text style={styles.inputLabel}>Full Name</Text>
                        <TextInput
                            style={styles.input}
                            value={profileName}
                            onChangeText={setProfileName}
                            placeholder="Your full name"
                        />
                        <Text style={styles.inputLabel}>Username (optional)</Text>
                        <TextInput
                            style={styles.input}
                            value={profileUsername}
                            onChangeText={setProfileUsername}
                            placeholder="@username"
                            autoCapitalize="none"
                        />
                        <TouchableOpacity
                            style={[styles.saveBtn, { backgroundColor: config.color }]}
                            onPress={handleSaveProfile}
                            disabled={profileSaving}
                        >
                            {profileSaving
                                ? <ActivityIndicator color="#FFF" size="small" />
                                : <Text style={styles.saveBtnText}>Save Profile</Text>}
                        </TouchableOpacity>
                    </>
                ) : (
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Display Name</Text>
                        <Text style={styles.infoValue}>{userName || '—'}</Text>
                    </View>
                )}
            </View>

            {/* Change Password */}
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <SectionTitle title="Security" />
                    <TouchableOpacity onPress={() => setEditingPassword(!editingPassword)}>
                        <Text style={[styles.editBtn, { color: config.color }]}>
                            {editingPassword ? 'Cancel' : 'Change Password'}
                        </Text>
                    </TouchableOpacity>
                </View>

                {editingPassword && (
                    <>
                        <TextInput
                            style={styles.input}
                            value={currentPwd}
                            onChangeText={setCurrentPwd}
                            placeholder="Current Password"
                            secureTextEntry
                        />
                        <TextInput
                            style={styles.input}
                            value={newPwd}
                            onChangeText={setNewPwd}
                            placeholder="New Password (min 6 chars)"
                            secureTextEntry
                        />
                        <TextInput
                            style={styles.input}
                            value={confirmPwd}
                            onChangeText={setConfirmPwd}
                            placeholder="Confirm New Password"
                            secureTextEntry
                        />
                        <TouchableOpacity
                            style={[styles.saveBtn, { backgroundColor: config.color }]}
                            onPress={handleChangePassword}
                            disabled={pwdSaving}
                        >
                            {pwdSaving
                                ? <ActivityIndicator color="#FFF" size="small" />
                                : <Text style={styles.saveBtnText}>Update Password</Text>}
                        </TouchableOpacity>
                    </>
                )}
                {!editingPassword && (
                    <Text style={styles.infoHint}>Tap "Change Password" to update your credentials</Text>
                )}
            </View>

            {/* Preferences */}
            <View style={styles.card}>
                <SectionTitle title="Preferences" />
                <View style={styles.toggleRow}>
                    <View style={styles.toggleLeft}>
                        <Text style={styles.toggleIcon}>🔔</Text>
                        <View>
                            <Text style={styles.toggleLabel}>Push Notifications</Text>
                            <Text style={styles.toggleSub}>Receive alerts and updates</Text>
                        </View>
                    </View>
                    <Switch
                        value={notifEnabled}
                        onValueChange={handleToggleNotifications}
                        trackColor={{ false: '#E0E0E0', true: config.color + '88' }}
                        thumbColor={notifEnabled ? config.color : '#9E9E9E'}
                    />
                </View>
                <View style={[styles.toggleRow, { borderBottomWidth: 0 }]}>
                    <View style={styles.toggleLeft}>
                        <Text style={styles.toggleIcon}>🌙</Text>
                        <View>
                            <Text style={styles.toggleLabel}>Dark Mode</Text>
                            <Text style={styles.toggleSub}>Switch to dark theme</Text>
                        </View>
                    </View>
                    <Switch
                        value={darkModeEnabled}
                        onValueChange={handleToggleDarkMode}
                        trackColor={{ false: '#E0E0E0', true: config.color + '88' }}
                        thumbColor={darkModeEnabled ? config.color : '#9E9E9E'}
                    />
                </View>
            </View>

            {/* App Info */}
            <View style={styles.infoCard}>
                <Text style={styles.infoCardTitle}>ℹ️  Cryptus v2.1.0</Text>
                <Text style={styles.infoCardText}>Cyber Security Learning Platform</Text>
                <Text style={styles.infoCardText}>Role: {userRole} · Status: {userStatus || 'active'}</Text>
            </View>

            {/* Logout */}
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                <Text style={styles.logoutIcon}>🚪</Text>
                <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>

        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F7FA' },
    darkBg: { backgroundColor: '#121212' },
    scroll: { paddingBottom: 48 },

    profileHeader: {
        alignItems: 'center',
        paddingTop: 52,
        paddingBottom: 30,
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
    },
    avatar: {
        width: 84, height: 84, borderRadius: 42,
        backgroundColor: 'rgba(255,255,255,0.22)',
        justifyContent: 'center', alignItems: 'center',
        marginBottom: 12, borderWidth: 3,
        borderColor: 'rgba(255,255,255,0.45)',
    },
    avatarEmoji: { fontSize: 40 },
    headerName: { fontSize: 22, fontWeight: '800', color: '#FFF', marginBottom: 4 },
    headerRole: { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginBottom: 10 },
    statusBadge: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4 },
    statusBadgeText: { fontSize: 12, fontWeight: '700' },

    card: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        margin: 16, marginBottom: 0,
        padding: 18,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
    },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    sectionTitle: { fontSize: 11, fontWeight: '700', color: '#90A4AE', letterSpacing: 1, marginBottom: 14 },
    editBtn: { fontSize: 14, fontWeight: '700' },

    infoRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#F0F4F8',
    },
    infoLabel: { fontSize: 13, color: '#78909C', fontWeight: '600' },
    infoValue: { fontSize: 14, color: '#263238', fontWeight: '600' },
    infoHint: { fontSize: 13, color: '#B0BEC5', fontStyle: 'italic', marginTop: 4 },

    inputLabel: { fontSize: 12, color: '#78909C', fontWeight: '600', marginBottom: 4, marginTop: 10 },
    input: {
        backgroundColor: '#F5F7FA', borderRadius: 12, padding: 13,
        fontSize: 14, color: '#263238', marginBottom: 4,
        borderWidth: 1, borderColor: '#E0E0E0',
    },
    saveBtn: {
        borderRadius: 12, paddingVertical: 13, alignItems: 'center',
        marginTop: 12,
    },
    saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },

    toggleRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F4F8',
    },
    toggleLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    toggleIcon: { fontSize: 22, marginRight: 12 },
    toggleLabel: { fontSize: 14, fontWeight: '600', color: '#263238', marginBottom: 2 },
    toggleSub: { fontSize: 12, color: '#90A4AE' },

    infoCard: {
        backgroundColor: '#E8EAF6', borderRadius: 14,
        margin: 16, marginTop: 20, padding: 16,
    },
    infoCardTitle: { fontSize: 14, fontWeight: '700', color: '#3949AB', marginBottom: 6 },
    infoCardText: { fontSize: 12, color: '#5C6BC0', marginBottom: 3 },

    logoutBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        backgroundColor: '#FFEBEE', marginHorizontal: 16, marginTop: 16,
        borderRadius: 16, paddingVertical: 16,
        borderWidth: 1, borderColor: '#FFCDD2',
    },
    logoutIcon: { fontSize: 20, marginRight: 8 },
    logoutText: { fontSize: 16, fontWeight: '700', color: '#C62828' },
});

export default SettingsScreen;
