import React, { useState } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, StyleSheet,
    ScrollView, Switch, ActivityIndicator, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '../hooks/useSettings';
import { useAuth }     from '../context/AuthContext';
import { useTheme }    from '../context/ThemeContext';
import { showAlert, showConfirm } from '../services/crossAlert';

const SettingsModule = ({ accentColor = '#1A237E', roleIcon = 'person', extraSections }) => {
    const { saving, saveProfile, savePassword, userName, userEmail, userAvatar } = useSettings();
    const { userRole, logout } = useAuth();
    const { theme, isDark, toggleTheme } = useTheme();
    const T = theme;

    const [tab,      setTab]      = useState('profile');
    const [name,     setName]     = useState(userName || '');
    const [phone,    setPhone]    = useState('');
    const [bio,      setBio]      = useState('');
    const [currPass, setCurrPass] = useState('');
    const [newPass,  setNewPass]  = useState('');
    const [confPass, setConfPass] = useState('');

    const TABS = [
        { key: 'profile',    label: 'Profile',    icon: 'person-outline'       },
        { key: 'password',   label: 'Security',   icon: 'lock-closed-outline'  },
        { key: 'appearance', label: 'Appearance', icon: 'color-palette-outline' },
    ];

    const handleSaveProfile = () => saveProfile({ name: name.trim(), phone, bio });

    const handleSavePassword = async () => {
        if (!currPass)             { showAlert('Error', 'Please enter your current password.');  return; }
        if (!newPass)              { showAlert('Error', 'Please enter a new password.');         return; }
        if (newPass.length < 6)   { showAlert('Error', 'New password must be at least 6 characters.'); return; }
        if (newPass !== confPass)  { showAlert('Error', 'New passwords do not match.');          return; }
        const r = await savePassword(currPass, newPass);
        if (r.success) { setCurrPass(''); setNewPass(''); setConfPass(''); }
    };

    const handleLogout = () => {
        showConfirm(
            'Sign Out',
            'Are you sure you want to sign out?',
            () => { logout(); },
            { confirmText: 'Sign Out', destructive: true }
        );
    };

    const s = makeStyles(T, accentColor);

    return (
        <ScrollView style={s.container} contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps="handled">

            {/* Profile Header */}
            <View style={s.headerCard}>
                <View style={s.avatarWrap}>
                    {userAvatar
                        ? <Image source={{ uri: userAvatar }} style={s.avatarImg} />
                        : <Ionicons name={roleIcon} size={40} color="#FFF" />
                    }
                </View>
                <Text style={s.headerName}>{userName || 'User'}</Text>
                <Text style={s.headerEmail}>{userEmail || ''}</Text>
                <View style={s.rolePill}>
                    <Text style={[s.roleText, { color: accentColor }]}>{userRole}</Text>
                </View>
            </View>

            {/* Tab Bar */}
            <View style={s.tabRow}>
                {TABS.map(t => (
                    <TouchableOpacity
                        key={t.key}
                        style={[s.tab, tab === t.key && s.tabActive]}
                        onPress={() => setTab(t.key)}
                    >
                        <Ionicons
                            name={t.icon}
                            size={18}
                            color={tab === t.key ? accentColor : T.textMuted}
                        />
                        <Text style={[s.tabText, tab === t.key && { color: accentColor, fontWeight: '700' }]}>
                            {t.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Profile Tab */}
            {tab === 'profile' && (
                <View style={s.card}>
                    <SectionLabel text="PROFILE INFORMATION" color={T.textMuted} />
                    <Field label="Full Name"     value={name}          onChange={setName}  placeholder="Your full name"       theme={T} />
                    <Field label="Email Address" value={userEmail || ''} editable={false}                                    theme={T} />
                    <Field label="Phone Number"  value={phone}         onChange={setPhone} placeholder="+91 XXXXX XXXXX"     keyboardType="phone-pad" theme={T} />
                    <Field label="Bio"           value={bio}           onChange={setBio}   placeholder="Short bio..."         multiline theme={T} />
                    <ActionBtn label="Save Profile" color={accentColor} loading={saving} onPress={handleSaveProfile} />
                </View>
            )}

            {/* Security Tab */}
            {tab === 'password' && (
                <View style={s.card}>
                    <SectionLabel text="CHANGE PASSWORD" color={T.textMuted} />
                    <Field label="Current Password"     value={currPass} onChange={setCurrPass} secureTextEntry placeholder="Enter current password"    theme={T} />
                    <Field label="New Password"         value={newPass}  onChange={setNewPass}  secureTextEntry placeholder="Minimum 6 characters"      theme={T} />
                    <Field label="Confirm New Password" value={confPass} onChange={setConfPass} secureTextEntry placeholder="Re-enter new password"     theme={T} />
                    <ActionBtn label="Update Password" color={accentColor} loading={saving} onPress={handleSavePassword} />
                </View>
            )}

            {/* Appearance Tab */}
            {tab === 'appearance' && (
                <View style={s.card}>
                    <SectionLabel text="APPEARANCE" color={T.textMuted} />
                    <View style={s.themeRow}>
                        <ThemeOption
                            label="Light Mode" icon="sunny-outline"
                            active={!isDark} onPress={() => toggleTheme(false)}
                            theme={T} accentColor={accentColor}
                        />
                        <ThemeOption
                            label="Dark Mode" icon="moon-outline"
                            active={isDark}  onPress={() => toggleTheme(true)}
                            theme={T} accentColor={accentColor}
                        />
                    </View>
                    <View style={s.switchRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={[s.switchLabel, { color: T.text }]}>Dark Mode</Text>
                            <Text style={[s.switchSub, { color: T.textMuted }]}>Toggle between light and dark theme</Text>
                        </View>
                        <Switch
                            value={isDark}
                            onValueChange={toggleTheme}
                            trackColor={{ false: '#CBD5E1', true: accentColor }}
                            thumbColor="#FFF"
                        />
                    </View>
                </View>
            )}

            {/* Extra sections from parent */}
            {extraSections}

            {/* Account Status */}
            <View style={[s.statusCard, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                <Ionicons name="checkmark-circle" size={26} color="#22C55E" />
                <View style={{ marginLeft: 14 }}>
                    <Text style={[s.statusLabel, { color: T.textMuted }]}>ACCOUNT STATUS</Text>
                    <Text style={[s.statusValue, { color: '#22C55E' }]}>Active & Approved</Text>
                </View>
            </View>

            {/* Sign Out */}
            <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={20} color="#DC2626" />
                <Text style={s.logoutText}>Sign Out</Text>
            </TouchableOpacity>

            <Text style={[s.version, { color: T.textMuted }]}>Cryptus Cyber Security v4.0</Text>
        </ScrollView>
    );
};

// ── Sub-components ────────────────────────────────────────────────
const SectionLabel = ({ text, color }) => (
    <Text style={{ fontSize: 10, fontWeight: '700', color, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 16 }}>
        {text}
    </Text>
);

const Field = ({ label, value, onChange, placeholder, multiline, editable = true, secureTextEntry, keyboardType, theme: T }) => (
    <View style={{ marginBottom: 14 }}>
        <Text style={{ fontSize: 12, fontWeight: '600', color: T.textSub, marginBottom: 6 }}>{label}</Text>
        <TextInput
            style={{
                backgroundColor: T.inputBg,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                fontSize: 15,
                color: T.text,
                borderWidth: 1.5,
                borderColor: T.inputBorder,
                height: multiline ? 80 : undefined,
                textAlignVertical: multiline ? 'top' : undefined,
                opacity: editable ? 1 : 0.6,
            }}
            value={value}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor={T.textMuted}
            editable={editable}
            secureTextEntry={secureTextEntry}
            multiline={multiline}
            keyboardType={keyboardType || 'default'}
            autoCapitalize="none"
        />
    </View>
);

const ActionBtn = ({ label, color, loading, onPress }) => (
    <TouchableOpacity
        style={{ borderRadius: 13, paddingVertical: 14, alignItems: 'center', marginTop: 8, backgroundColor: color, opacity: loading ? 0.7 : 1 }}
        onPress={onPress}
        disabled={loading}
    >
        {loading
            ? <ActivityIndicator color="#FFF" size="small" />
            : <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '800' }}>{label}</Text>
        }
    </TouchableOpacity>
);

const ThemeOption = ({ label, icon, active, onPress, theme: T, accentColor }) => (
    <TouchableOpacity
        onPress={onPress}
        style={{
            flex: 1,
            alignItems: 'center',
            padding: 16,
            borderRadius: 14,
            marginHorizontal: 4,
            borderWidth: 2,
            borderColor: active ? accentColor : T.cardBorder,
            backgroundColor: active ? accentColor + '15' : T.inputBg,
        }}
    >
        <Ionicons name={icon} size={28} color={active ? accentColor : T.textMuted} style={{ marginBottom: 8 }} />
        <Text style={{ fontSize: 12, fontWeight: '700', color: active ? accentColor : T.textMuted }}>{label}</Text>
        {active && <Ionicons name="checkmark-circle" size={16} color={accentColor} style={{ marginTop: 6 }} />}
    </TouchableOpacity>
);

const makeStyles = (T, accent) => StyleSheet.create({
    container:   { flex: 1, backgroundColor: T.bg },
    headerCard:  { alignItems: 'center', paddingTop: 52, paddingBottom: 30, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, backgroundColor: accent },
    avatarWrap:  { width: 86, height: 86, borderRadius: 43, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 12, borderWidth: 3, borderColor: 'rgba(255,255,255,0.4)', overflow: 'hidden' },
    avatarImg:   { width: 86, height: 86 },
    headerName:  { fontSize: 22, fontWeight: '800', color: '#FFF', marginBottom: 3 },
    headerEmail: { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginBottom: 10 },
    rolePill:    { backgroundColor: '#FFF', borderRadius: 20, paddingHorizontal: 18, paddingVertical: 5 },
    roleText:    { fontSize: 12, fontWeight: '700' },
    tabRow:      { flexDirection: 'row', backgroundColor: T.card, marginHorizontal: 16, marginTop: 16, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: T.cardBorder },
    tab:         { flex: 1, paddingVertical: 12, alignItems: 'center', gap: 3, borderBottomWidth: 2, borderBottomColor: 'transparent' },
    tabActive:   { borderBottomWidth: 2, borderBottomColor: accent },
    tabText:     { fontSize: 10, color: T.textMuted, fontWeight: '600' },
    card:        { backgroundColor: T.card, borderRadius: 18, margin: 16, marginTop: 12, padding: 20, borderWidth: 1, borderColor: T.cardBorder },
    themeRow:    { flexDirection: 'row', marginBottom: 16 },
    switchRow:   { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
    switchLabel: { fontSize: 15, fontWeight: '600' },
    switchSub:   { fontSize: 12, marginTop: 2 },
    statusCard:  { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1 },
    statusLabel: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
    statusValue: { fontSize: 14, fontWeight: '700', marginTop: 2 },
    logoutBtn:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#FEF2F2', marginHorizontal: 16, borderRadius: 14, paddingVertical: 15, borderWidth: 1, borderColor: '#FECACA' },
    logoutText:  { color: '#DC2626', fontSize: 15, fontWeight: '700' },
    version:     { textAlign: 'center', fontSize: 11, marginTop: 16 },
});

export default SettingsModule;
