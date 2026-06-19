import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const ROLE_CFG = {
    Teacher: { color: '#1565C0', icon: 'school-outline',       demo: 'Set by Admin' },
    Student: { color: '#0277BD', icon: 'person-outline',       demo: 'Set by Admin' },
};

const LoginScreen = ({ navigation, route }) => {
    const role   = route?.params?.role || 'Student';
    const cfg    = ROLE_CFG[role] || ROLE_CFG.Student;
    const { login, isLoading } = useContext(AuthContext);
    const { theme: T } = useTheme();

    const [email,    setEmail]    = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [error,    setError]    = useState('');

    const handleLogin = async () => {
        setError('');
        if (!email.trim() || !password.trim()) { setError('Please enter email and password'); return; }
        const r = await login(email.trim().toLowerCase(), password);
        if (!r.success) setError(r.message);
    };

    return (
        <KeyboardAvoidingView style={[st.container, { backgroundColor: T.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView contentContainerStyle={st.scroll} keyboardShouldPersistTaps="handled">
                <TouchableOpacity style={st.back} onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={22} color={cfg.color} />
                    <Text style={[st.backTxt, { color: cfg.color }]}>Back</Text>
                </TouchableOpacity>

                <View style={st.header}>
                    <View style={[st.iconWrap, { backgroundColor: cfg.color }]}>
                        <Ionicons name={cfg.icon} size={36} color="#FFF" />
                    </View>
                    <Text style={[st.roleTag, { color: cfg.color }]}>{role} Login</Text>
                    <Text style={[st.title, { color: T.text }]}>Welcome Back</Text>
                    <Text style={[st.sub, { color: T.textSub }]}>Sign in to your {role.toLowerCase()} account</Text>
                </View>

                <View style={[st.card, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                    {!!error && (
                        <View style={st.errBanner}>
                            <Ionicons name="alert-circle-outline" size={18} color="#DC2626" />
                            <Text style={st.errTxt}>{error}</Text>
                        </View>
                    )}

                    <Text style={[st.label, { color: T.textSub }]}>Email Address</Text>
                    <TextInput style={[st.input, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                        placeholder="Enter email" placeholderTextColor={T.textMuted}
                        value={email} onChangeText={v => { setEmail(v); setError(''); }}
                        autoCapitalize="none" keyboardType="email-address" />

                    <Text style={[st.label, { color: T.textSub }]}>Password</Text>
                    <View style={st.passRow}>
                        <TextInput style={[st.input, { flex: 1, backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text, marginBottom: 0, paddingRight: 46 }]}
                            placeholder="Enter password" placeholderTextColor={T.textMuted}
                            secureTextEntry={!showPass} value={password}
                            onChangeText={v => { setPassword(v); setError(''); }} />
                        <TouchableOpacity style={st.eyeBtn} onPress={() => setShowPass(!showPass)}>
                            <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color={T.textMuted} />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity style={[st.loginBtn, { backgroundColor: cfg.color }, isLoading && { opacity: 0.7 }]}
                        onPress={handleLogin} disabled={isLoading}>
                        {isLoading ? <ActivityIndicator color="#FFF" size="small" />
                            : <><Text style={st.loginTxt}>Sign In</Text><Ionicons name="arrow-forward" size={18} color="#FFF" /></>}
                    </TouchableOpacity>

                    {role !== 'Admin' && (
                        <View style={st.regRow}>
                            <Text style={[st.regLabel, { color: T.textSub }]}>Don't have an account? </Text>
                            <TouchableOpacity onPress={() => navigation.navigate('Register', { role })}>
                                <Text style={[st.regLink, { color: cfg.color }]}>Create Account</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                <View style={[st.hint, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                    <Ionicons name="information-circle-outline" size={16} color="#D97706" style={{ marginBottom: 4 }} />
                    <Text style={[st.hintTxt, { color: T.textSub }]}>Credentials are set by Admin when your account is created.</Text>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const st = StyleSheet.create({
    container: { flex: 1 },
    scroll:    { flexGrow: 1, paddingHorizontal: 24, paddingTop: 56, paddingBottom: 40 },
    back:      { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 24 },
    backTxt:   { fontSize: 16, fontWeight: '600' },
    header:    { alignItems: 'center', marginBottom: 28 },
    iconWrap:  { width: 76, height: 76, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginBottom: 12, elevation: 6 },
    roleTag:   { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 6 },
    title:     { fontSize: 26, fontWeight: '900', marginBottom: 4 },
    sub:       { fontSize: 14, textAlign: 'center' },
    card:      { borderRadius: 24, padding: 24, borderWidth: 1, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 3 },
    errBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF2F2', borderRadius: 12, padding: 12, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: '#EF4444' },
    errTxt:    { flex: 1, color: '#DC2626', fontSize: 13, fontWeight: '500' },
    label:     { fontSize: 12, fontWeight: '600', marginBottom: 6 },
    input:     { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, borderWidth: 1.5, marginBottom: 14 },
    passRow:   { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    eyeBtn:    { position: 'absolute', right: 14, top: 13 },
    loginBtn:  { borderRadius: 14, paddingVertical: 15, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 4, elevation: 4 },
    loginTxt:  { color: '#FFF', fontSize: 17, fontWeight: '800' },
    regRow:    { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
    regLabel:  { fontSize: 14 },
    regLink:   { fontSize: 14, fontWeight: '700' },
    hint:      { borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1 },
    hintTxt:   { fontSize: 12, textAlign: 'center', lineHeight: 18 },
});

export default LoginScreen;
