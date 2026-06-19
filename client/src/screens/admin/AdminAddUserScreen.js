import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    ScrollView, ActivityIndicator,
} from 'react-native';
import api from '../../services/api';
import { showAlert } from '../../services/crossAlert';

const AdminAddUserScreen = ({ navigation }) => {
    const [name, setName]         = useState('');
    const [email, setEmail]       = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole]         = useState('Student');
    const [saving, setSaving]     = useState(false);

    const handleCreate = async () => {
        if (!name.trim())     return showAlert('Error', 'Full name is required');
        if (!email.trim())    return showAlert('Error', 'Email address is required');
        if (!password.trim()) return showAlert('Error', 'Password is required');
        if (password.length < 6) return showAlert('Error', 'Password must be at least 6 characters');

        setSaving(true);
        try {
            await api.post('/admin/users', {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                password,
                role,
                status: 'active',
                isApproved: true,
            });
            showAlert('Success', `${role} account created!\n\nEmail: ${email.trim()}\nPassword: (as set)`);
            navigation.goBack();
        } catch (err) {
            const msg = err?.response?.data?.message || 'Failed to create user';
            showAlert('Error', msg);
        } finally {
            setSaving(false);
        }
    };

    const RoleBtn = ({ r, label, icon }) => (
        <TouchableOpacity
            style={[styles.roleBtn, role === r && styles.roleBtnActive]}
            onPress={() => setRole(r)}
        >
            <Text style={styles.roleIcon}>{icon}</Text>
            <Text style={[styles.roleLabel, role === r && styles.roleLabelActive]}>{label}</Text>
        </TouchableOpacity>
    );

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

            <View style={styles.header}>
                <Text style={styles.headerTitle}>Add New User</Text>
                <Text style={styles.headerSub}>Accounts created by admin are immediately active</Text>
            </View>

            {/* Role Select */}
            <View style={styles.card}>
                <Text style={styles.label}>Select Role</Text>
                <View style={styles.roleRow}>
                    <RoleBtn r="Student" label="Student" icon="👨‍🎓" />
                    <RoleBtn r="Teacher" label="Teacher" icon="👨‍🏫" />
                </View>
            </View>

            {/* Form */}
            <View style={styles.card}>
                <Text style={styles.label}>Full Name *</Text>
                <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="e.g. Rahul Sharma"
                    placeholderTextColor="#aaa"
                />

                <Text style={styles.label}>Email *</Text>
                <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="e.g. rahul@cryptus.com"
                    placeholderTextColor="#aaa"
                    keyboardType="email-address"
                    autoCapitalize="none"
                />

                <Text style={styles.label}>Password *</Text>
                <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Minimum 6 characters"
                    placeholderTextColor="#aaa"
                    secureTextEntry
                />
                <Text style={styles.hint}>
                    💡 Share this password with the user — they can change it later in Settings
                </Text>
            </View>

            {/* Info box */}
            <View style={styles.infoBox}>
                <Text style={styles.infoTitle}>ℹ️  Note</Text>
                <Text style={styles.infoText}>• Only admin can add Student or Teacher accounts</Text>
                <Text style={styles.infoText}>• Accounts created by admin are immediately Active</Text>
                <Text style={styles.infoText}>• Share the email and password with the user for login</Text>
            </View>

            {/* Submit */}
            <TouchableOpacity
                style={[styles.createBtn, saving && { opacity: 0.7 }]}
                onPress={handleCreate}
                disabled={saving}
            >
                {saving
                    ? <ActivityIndicator color="#FFF" />
                    : <Text style={styles.createBtnText}>✓ Create {role} Account</Text>
                }
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
                <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>

        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F7FA' },
    scroll: { paddingBottom: 48 },

    header: {
        backgroundColor: '#1A237E', paddingTop: 52, paddingBottom: 28, paddingHorizontal: 20,
        borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
    },
    headerTitle: { fontSize: 24, fontWeight: '900', color: '#FFF', marginBottom: 6 },
    headerSub: { fontSize: 13, color: '#9FA8DA' },

    card: {
        backgroundColor: '#FFF', borderRadius: 20, margin: 16, marginBottom: 0,
        padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
    },
    label: { fontSize: 12, fontWeight: '700', color: '#78909C', marginBottom: 8, marginTop: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
    input: {
        backgroundColor: '#F5F7FA', borderRadius: 12, padding: 14,
        fontSize: 14, color: '#263238', borderWidth: 1.5, borderColor: '#E0E0E0', marginBottom: 4,
    },
    hint: { fontSize: 12, color: '#90A4AE', marginTop: 4, marginBottom: 4, fontStyle: 'italic' },

    roleRow: { flexDirection: 'row', gap: 12 },
    roleBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 8, paddingVertical: 14, borderRadius: 14,
        borderWidth: 2, borderColor: '#E0E0E0', backgroundColor: '#F5F7FA',
    },
    roleBtnActive: { backgroundColor: '#1A237E', borderColor: '#1A237E' },
    roleIcon: { fontSize: 22 },
    roleLabel: { fontSize: 15, fontWeight: '700', color: '#607D8B' },
    roleLabelActive: { color: '#FFF' },

    infoBox: {
        backgroundColor: '#E8EAF6', borderRadius: 14, margin: 16,
        marginBottom: 0, padding: 16,
    },
    infoTitle: { fontSize: 14, fontWeight: '700', color: '#3949AB', marginBottom: 8 },
    infoText: { fontSize: 13, color: '#5C6BC0', marginBottom: 4 },

    createBtn: {
        backgroundColor: '#2E7D32', borderRadius: 16, marginHorizontal: 16,
        marginTop: 20, paddingVertical: 16, alignItems: 'center',
    },
    createBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },

    cancelBtn: { alignItems: 'center', marginTop: 12, paddingVertical: 12 },
    cancelText: { color: '#90A4AE', fontSize: 14, fontWeight: '600' },
});

export default AdminAddUserScreen;
