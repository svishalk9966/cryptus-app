import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';

export default function TeacherSubjectRequestScreen() {
    const toast = useToast();
    const { theme: T } = useTheme();
    const [tab, setTab]         = useState('available');
    const [data, setData]       = useState([]);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy]       = useState(null);

    useEffect(() => {
        setLoading(true);
        const ep = tab === 'available' ? '/teacher/available-courses' : '/teacher/my-requests';
        api.get(ep).then(r => setData(r.data.data || [])).catch(() => setData([])).finally(() => setLoading(false));
    }, [tab]);

    const request = async (courseId) => {
        setBusy(courseId);
        try {
            await api.post('/teacher/request-course', { courseId });
            toast.success('Request submitted!');
            setData(p => p.map(c => c._id === courseId ? { ...c, requestStatus: 'pending' } : c));
        } catch (e) { toast.error(e?.response?.data?.message || 'Failed'); }
        finally { setBusy(null); }
    };

    const sc = { pending: '#F97316', approved: '#22C55E', rejected: '#EF4444' };

    return (
        <View style={[ss.c, { backgroundColor: T.bg }]}>
            <View style={ss.header}><Text style={ss.title}>Subject Requests</Text></View>
            <View style={[ss.tabs, { backgroundColor: T.card, borderBottomColor: T.divider }]}>
                {[['available','📚 Available'],['my-requests','📋 My Requests']].map(([k,l]) => (
                    <TouchableOpacity key={k} style={[ss.tab, tab === k && { borderBottomColor: '#1565C0' }]} onPress={() => setTab(k)}>
                        <Text style={[ss.tabTxt, { color: tab === k ? '#1565C0' : T.textMuted }]}>{l}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            {loading ? <ActivityIndicator style={{ margin: 40 }} size="large" color="#1565C0" /> : (
                <FlatList data={data} keyExtractor={i => i._id} contentContainerStyle={{ padding: 14 }}
                    ListEmptyComponent={<View style={ss.empty}><Ionicons name="clipboard-outline" size={48} color={T.textMuted} /><Text style={[ss.emptyTxt, { color: T.textMuted }]}>No items found</Text></View>}
                    renderItem={({ item }) => (
                        <View style={[ss.card, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                            <View style={[ss.iconWrap, { backgroundColor: '#1565C018' }]}><Ionicons name="book-outline" size={22} color="#1565C0" /></View>
                            <View style={{ flex: 1 }}>
                                <Text style={[ss.cardTitle, { color: T.text }]}>{tab === 'available' ? item.title : item.course?.title}</Text>
                                <Text style={[ss.cardSub, { color: T.textMuted }]}>{tab === 'available' ? (item.subject || 'General') : (item.course?.subject || '')}</Text>
                                {tab === 'my-requests' && item.status && (
                                    <View style={[ss.statusBadge, { backgroundColor: (sc[item.status] || '#94A3B8') + '20' }]}>
                                        <Text style={[ss.statusTxt, { color: sc[item.status] || '#94A3B8' }]}>{item.status.toUpperCase()}</Text>
                                    </View>
                                )}
                            </View>
                            {tab === 'available' && (
                                <TouchableOpacity
                                    style={[ss.reqBtn, item.requestStatus && { backgroundColor: T.inputBg }, busy === item._id && { opacity: 0.6 }]}
                                    onPress={() => !item.requestStatus && request(item._id)}
                                    disabled={!!item.requestStatus || busy === item._id}>
                                    {busy === item._id ? <ActivityIndicator size="small" color="#1565C0" />
                                        : <Text style={[ss.reqTxt, item.requestStatus && { color: T.textMuted }]}>{item.requestStatus || 'Request'}</Text>}
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                />
            )}
        </View>
    );
}
const ss = StyleSheet.create({
    c: { flex: 1 }, header: { backgroundColor: '#1565C0', paddingTop: 52, paddingBottom: 20, paddingHorizontal: 20 },
    title: { fontSize: 22, fontWeight: '900', color: '#FFF' },
    tabs: { flexDirection: 'row', borderBottomWidth: 1 },
    tab: { flex: 1, paddingVertical: 13, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
    tabTxt: { fontSize: 13, fontWeight: '600' },
    card: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1 },
    iconWrap: { width: 46, height: 46, borderRadius: 13, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 }, cardSub: { fontSize: 12, marginBottom: 6 },
    statusBadge: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    statusTxt: { fontSize: 10, fontWeight: '800' },
    reqBtn: { backgroundColor: '#1565C0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 9 },
    reqTxt: { color: '#FFF', fontWeight: '700', fontSize: 13 },
    empty: { alignItems: 'center', paddingTop: 60, gap: 12 }, emptyTxt: { fontSize: 14 },
});
