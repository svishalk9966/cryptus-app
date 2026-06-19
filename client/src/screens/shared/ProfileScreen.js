import React, { useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { showConfirm } from '../../services/crossAlert';
import { AuthContext } from '../../context/AuthContext';

const ROLE_CONFIG = {
    Admin:   { color: '#1A237E', bg: '#E8EAF6', icon: '👑' },
    Teacher: { color: '#1565C0', bg: '#E3F2FD', icon: '👨‍🏫' },
    Student: { color: '#0277BD', bg: '#E1F5FE', icon: '👨‍🎓' },
};

const ProfileScreen = () => {
    const { userName, userRole, userEmail, logout } = useContext(AuthContext);
    const config = ROLE_CONFIG[userRole] || ROLE_CONFIG.Student;

    const handleLogout = () => {
        showConfirm('Sign Out', 'Are you sure you want to sign out?', logout,
            { confirmText: 'Sign Out', destructive: true }
        );
    };

    const InfoRow = ({ icon, label, value }) => (
        <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>{icon}</Text>
            <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue}>{value || '—'}</Text>
            </View>
        </View>
    );

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
            {/* Avatar Card */}
            <View style={[styles.avatarCard, { backgroundColor: config.color }]}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{config.icon}</Text>
                </View>
                <Text style={styles.avatarName}>{userName || 'User'}</Text>
                <View style={styles.rolePill}>
                    <Text style={[styles.roleText, { color: config.color }]}>{userRole}</Text>
                </View>
            </View>

            {/* Info Card */}
            <View style={styles.card}>
                <Text style={styles.sectionTitle}>Account Information</Text>
                <InfoRow icon="👤" label="Full Name" value={userName} />
                <InfoRow icon="🎭" label="Role" value={userRole} />
                <InfoRow icon="✅" label="Status" value="Active & Approved" />
            </View>

            {/* Security Card */}
            <View style={styles.card}>
                <Text style={styles.sectionTitle}>Security</Text>
                <TouchableOpacity style={styles.menuItem}>
                    <Text style={styles.menuIcon}>🔐</Text>
                    <Text style={styles.menuLabel}>Change Password</Text>
                    <Text style={styles.menuArrow}>›</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.menuItem}>
                    <Text style={styles.menuIcon}>🔔</Text>
                    <Text style={styles.menuLabel}>Notifications</Text>
                    <Text style={styles.menuArrow}>›</Text>
                </TouchableOpacity>
            </View>

            {/* Logout */}
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.85}>
                <Text style={styles.logoutIcon}>🚪</Text>
                <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>

            <Text style={styles.version}>Cryptus Cyber Security v2.0</Text>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F7FA' },
    scroll: { paddingBottom: 40 },

    avatarCard: {
        alignItems: 'center',
        paddingTop: 50,
        paddingBottom: 36,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    avatar: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: 'rgba(255,255,255,0.25)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 14,
        borderWidth: 3,
        borderColor: 'rgba(255,255,255,0.5)',
    },
    avatarText: { fontSize: 42 },
    avatarName: { fontSize: 22, fontWeight: '800', color: '#FFF', marginBottom: 8 },
    rolePill: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        paddingHorizontal: 18,
        paddingVertical: 5,
    },
    roleText: { fontSize: 13, fontWeight: '700' },

    card: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        margin: 16,
        marginBottom: 0,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 3,
    },
    sectionTitle: { fontSize: 12, fontWeight: '700', color: '#90A4AE', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 },

    infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F4F8' },
    infoIcon: { fontSize: 20, marginRight: 12 },
    infoContent: { flex: 1 },
    infoLabel: { fontSize: 12, color: '#90A4AE', fontWeight: '600', marginBottom: 2 },
    infoValue: { fontSize: 15, color: '#263238', fontWeight: '600' },

    menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F4F8' },
    menuIcon: { fontSize: 20, marginRight: 12 },
    menuLabel: { flex: 1, fontSize: 15, color: '#37474F', fontWeight: '500' },
    menuArrow: { fontSize: 22, color: '#B0BEC5', fontWeight: '700' },

    logoutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFEBEE',
        margin: 16,
        marginTop: 20,
        borderRadius: 16,
        paddingVertical: 16,
        borderWidth: 1,
        borderColor: '#FFCDD2',
    },
    logoutIcon: { fontSize: 20, marginRight: 8 },
    logoutText: { fontSize: 16, fontWeight: '700', color: '#C62828' },

    version: { textAlign: 'center', color: '#B0BEC5', fontSize: 12, marginTop: 8 },
});

export default ProfileScreen;
