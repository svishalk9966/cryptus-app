import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const ROLE_CFG = {
    Teacher: { color: '#1565C0', icon: 'school-outline' },
    Student: { color: '#0277BD', icon: 'person-outline' },
};

const RegisterScreen = ({ navigation, route }) => {
    const role = route?.params?.role || 'Student';
    const cfg  = ROLE_CFG[role] || ROLE_CFG.Student;
    const { register, isLoading } = useContext(AuthContext);
    const { theme: T } = useTheme();

    const [name,     setName]    = useState('');
    const [email,    setEmail]   = useState('');
    const [password, setPass]    = useState('');
    const [confirm,  setConfirm] = useState('');
    const [error,    setError]   = useState('');
    const [success,  setSuccess] = useState(false);

    const submit = async () => {
        setError('');
        if (!name.trim())              return setError('Full name required');
        if (!/\S+@\S+\.\S+/.test(email)) return setError('Valid email required');
        if (password.length < 6)       return setError('Password min 6 characters');
        if (password !== confirm)       return setError('Passwords do not match');
        const r = await register(name.trim(), email.trim().toLowerCase(), password, role);
        if (r.success) setSuccess(true); else setError(r.message);
    };

    if (success) return (
        <View style={[st.successWrap, { backgroundColor: T.bg }]}>
            <View style={[st.successCard, { backgroundColor: T.card }]}>
                <Ionicons name="checkmark-circle" size={64} color="#22C55E" style={{ marginBottom: 16 }} />
                <Text style={[st.successTitle, { color: T.text }]}>Registered!</Text>
                <Text style={[st.successMsg, { color: T.textSub }]}>Your account is pending admin approval. You can login once approved.</Text>
                <View style={st.pendingBadge}>
                    <Ionicons name="time-outline" size={16} color="#D97706" />
                    <Text style={st.pendingTxt}>Awaiting Admin Approval</Text>
                </View>
                <TouchableOpacity style={[st.backBtn, { backgroundColor: cfg.color }]} onPress={() => navigation.navigate('Login', { role })}>
                    <Text style={st.backBtnTxt}>Back to Login</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <KeyboardAvoidingView style={[st.container, { backgroundColor: T.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView contentContainerStyle={st.scroll} keyboardShouldPersistTaps="handled">
                <TouchableOpacity style={st.back} onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={22} color={cfg.color} />
                    <Text style={[st.backTxt, { color: cfg.color }]}>Back</Text>
                </TouchableOpacity>
                <View style={st.header}>
                    <View style={[st.iconWrap, { backgroundColor: cfg.color }]}>
                        <Ionicons name={cfg.icon} size={34} color="#FFF" />
                    </View>
                    <Text style={[st.title, { color: T.text }]}>Create Account</Text>
                    <Text style={[st.sub, { color: T.textSub }]}>Register as {role}</Text>
                </View>
                <View style={[st.card, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                    {!!error && (
                        <View style={st.errBanner}>
                            <Ionicons name="alert-circle-outline" size={18} color="#DC2626" />
                            <Text style={st.errTxt}>{error}</Text>
                        </View>
                    )}
                    <View style={st.infoBanner}>
                        <Ionicons name="information-circle-outline" size={16} color="#1D4ED8" />
                        <Text style={st.infoTxt}>Admin must approve your account before login.</Text>
                    </View>
                    {[
                        { label: 'Full Name', value: name, set: setName, placeholder: 'Your full name', cap: 'words' },
                        { label: 'Email',     value: email, set: setEmail, placeholder: 'your@email.com', keyboard: 'email-address' },
                        { label: 'Password',  value: password, set: setPass, placeholder: 'Min 6 characters', secure: true },
                        { label: 'Confirm Password', value: confirm, set: setConfirm, placeholder: 'Re-enter password', secure: true },
                    ].map(f => (
                        <View key={f.label} style={{ marginBottom: 14 }}>
                            <Text style={[st.label, { color: T.textSub }]}>{f.label}</Text>
                            <TextInput style={[st.input, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                                placeholder={f.placeholder} placeholderTextColor={T.textMuted}
                                value={f.value} onChangeText={v => { f.set(v); setError(''); }}
                                autoCapitalize={f.cap || 'none'} keyboardType={f.keyboard || 'default'}
                                secureTextEntry={f.secure} />
                        </View>
                    ))}
                    <TouchableOpacity style={[st.submitBtn, { backgroundColor: cfg.color }, isLoading && { opacity: 0.7 }]} onPress={submit} disabled={isLoading}>
                        {isLoading ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={st.submitTxt}>Create Account</Text>}
                    </TouchableOpacity>
                    <View style={st.loginRow}>
                        <Text style={[{ fontSize: 14 }, { color: T.textSub }]}>Have an account? </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Login', { role })}>
                            <Text style={[{ fontSize: 14, fontWeight: '700' }, { color: cfg.color }]}>Sign In</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const st = StyleSheet.create({
    container: { flex: 1 },
    scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 56, paddingBottom: 40 },
    back:   { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 20 },
    backTxt:{ fontSize: 16, fontWeight: '600' },
    header: { alignItems: 'center', marginBottom: 24 },
    iconWrap:{ width: 72, height: 72, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginBottom: 12, elevation: 6 },
    title:  { fontSize: 24, fontWeight: '900', marginBottom: 4 },
    sub:    { fontSize: 14 },
    card:   { borderRadius: 24, padding: 24, borderWidth: 1, marginBottom: 16 },
    errBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF2F2', borderRadius: 12, padding: 12, marginBottom: 14, borderLeftWidth: 4, borderLeftColor: '#EF4444' },
    errTxt: { flex: 1, color: '#DC2626', fontSize: 13, fontWeight: '500' },
    infoBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#EFF6FF', borderRadius: 12, padding: 12, marginBottom: 16 },
    infoTxt:{ flex: 1, color: '#1D4ED8', fontSize: 12 },
    label:  { fontSize: 12, fontWeight: '600', marginBottom: 6 },
    input:  { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, borderWidth: 1.5 },
    submitBtn: { borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 6, elevation: 4 },
    submitTxt: { color: '#FFF', fontSize: 16, fontWeight: '800' },
    loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 18 },
    successWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28 },
    successCard: { borderRadius: 24, padding: 32, alignItems: 'center', width: '100%', elevation: 4 },
    successTitle: { fontSize: 24, fontWeight: '800', marginBottom: 12 },
    successMsg: { fontSize: 14, textAlign: 'center', lineHeight: 22, marginBottom: 20 },
    pendingBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF3C7', borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10, marginBottom: 24 },
    pendingTxt: { color: '#D97706', fontWeight: '700', fontSize: 13 },
    backBtn: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 40, width: '100%', alignItems: 'center' },
    backBtnTxt: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});
export default RegisterScreen;
