import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Modal, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

const ROLES = [
    { key: 'Teacher', label: 'Teacher', icon: 'school-outline',            desc: 'Manage classes & students',      color: '#1565C0', bg: '#EFF6FF' },
    { key: 'Student', label: 'Student', icon: 'person-outline',            desc: 'Access courses & attendance',    color: '#0277BD', bg: '#E0F2FE' },
];

const WelcomeScreen = ({ navigation }) => {
    const [modal, setModal] = useState(false);
    const { isDark } = useTheme();

    const goLogin = (role) => { setModal(false); navigation.navigate('Login', { role }); };

    return (
        <SafeAreaView style={[st.container, { backgroundColor: isDark ? '#0F172A' : '#0A1628' }]}>
            <View style={st.content}>
                {/* Logo */}
                <View style={st.logo}>
                    <Ionicons name="shield-checkmark" size={52} color="#FFF" />
                </View>
                <Text style={st.title}>Cryptus</Text>
                <Text style={st.subtitle}>Cyber Security Platform</Text>
                <Text style={st.desc}>Secure, manage and track your educational journey in cybersecurity.</Text>

                <View style={st.pills}>
                    {['🔐 Secure', '📚 Learn', '🚀 Grow'].map(p => (
                        <View key={p} style={st.pill}><Text style={st.pillTxt}>{p}</Text></View>
                    ))}
                </View>

                <TouchableOpacity style={st.btn} onPress={() => setModal(true)} activeOpacity={0.88}>
                    <Text style={st.btnTxt}>Get Started</Text>
                    <Ionicons name="arrow-forward" size={20} color="#FFF" />
                </TouchableOpacity>
            </View>

            {/* Role Selection Modal */}
            <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}>
                <Pressable style={st.overlay} onPress={() => setModal(false)}>
                    <Pressable style={[st.sheet, { backgroundColor: isDark ? '#1E293B' : '#FFF' }]} onPress={() => {}}>
                        <View style={st.handle} />
                        <Text style={[st.sheetTitle, { color: isDark ? '#F1F5F9' : '#1E293B' }]}>Login as</Text>
                        <Text style={[st.sheetSub,   { color: isDark ? '#94A3B8' : '#64748B' }]}>Select your role to continue</Text>

                        {ROLES.map(r => (
                            <TouchableOpacity
                                key={r.key}
                                style={[st.roleBtn, { backgroundColor: isDark ? r.color + '22' : r.bg, borderColor: r.color + '50' }]}
                                onPress={() => goLogin(r.key)}
                                activeOpacity={0.8}>
                                <View style={[st.roleIconWrap, { backgroundColor: r.color }]}>
                                    <Ionicons name={r.icon} size={24} color="#FFF" />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={[st.roleLabel, { color: r.color }]}>{r.label}</Text>
                                    <Text style={[st.roleDesc,  { color: isDark ? '#94A3B8' : '#64748B' }]}>{r.desc}</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color={r.color} />
                            </TouchableOpacity>
                        ))}

                        <TouchableOpacity style={st.cancel} onPress={() => setModal(false)}>
                            <Text style={st.cancelTxt}>Cancel</Text>
                        </TouchableOpacity>
                    </Pressable>
                </Pressable>
            </Modal>
        </SafeAreaView>
    );
};

const st = StyleSheet.create({
    container:    { flex: 1 },
    content:      { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 30 },
    logo:         { width: 110, height: 110, backgroundColor: '#2563EB', borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 24, shadowColor: '#2563EB', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 12 },
    title:        { fontSize: 38, fontWeight: '900', color: '#FFF', letterSpacing: 1 },
    subtitle:     { fontSize: 16, fontWeight: '600', color: '#60A5FA', marginBottom: 14 },
    desc:         { fontSize: 14, color: '#94A3B8', textAlign: 'center', lineHeight: 22, marginBottom: 28 },
    pills:        { flexDirection: 'row', gap: 10, marginBottom: 40 },
    pill:         { backgroundColor: '#1E3A5F', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#2563EB40' },
    pillTxt:      { color: '#93C5FD', fontSize: 13, fontWeight: '600' },
    btn:          { backgroundColor: '#2563EB', paddingVertical: 18, paddingHorizontal: 50, borderRadius: 16, width: '100%', alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 10, shadowColor: '#2563EB', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
    btnTxt:       { color: '#FFF', fontSize: 18, fontWeight: '800' },
    overlay:      { flex: 1, backgroundColor: '#00000080', justifyContent: 'flex-end' },
    sheet:        { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, paddingBottom: 44 },
    handle:       { width: 40, height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
    sheetTitle:   { fontSize: 24, fontWeight: '800', textAlign: 'center', marginBottom: 4 },
    sheetSub:     { fontSize: 14, textAlign: 'center', marginBottom: 24 },
    roleBtn:      { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1.5, gap: 14 },
    roleIconWrap: { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
    roleLabel:    { fontSize: 17, fontWeight: '700', marginBottom: 2 },
    roleDesc:     { fontSize: 12 },
    cancel:       { marginTop: 8, alignItems: 'center', paddingVertical: 12 },
    cancelTxt:    { fontSize: 16, color: '#94A3B8', fontWeight: '600' },
});

export default WelcomeScreen;
