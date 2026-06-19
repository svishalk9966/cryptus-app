import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';

export default function TeacherClassesScreen({ navigation }) {
    const { theme: T } = useTheme();
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefresh] = useState(false);

    const fetch = async () => {
        try { const r = await api.get('/teacher/my-courses'); setClasses(r.data.data || []); }
        catch { setClasses([]); }
        finally { setLoading(false); setRefresh(false); }
    };
    useEffect(() => { fetch(); }, []);

    const colors = ['#3B82F6','#22C55E','#F59E0B','#A855F7','#EF4444'];
    return (
        <View style={[ss.c, { backgroundColor: T.bg }]}>
            <View style={ss.header}>
                <Text style={ss.title}>My Classes</Text>
                <Text style={ss.sub}>{classes.length} assigned</Text>
            </View>
            {loading ? <ActivityIndicator style={{ margin: 40 }} size="large" color="#1565C0" /> : (
                <FlatList data={classes} keyExtractor={i => i._id} contentContainerStyle={{ padding: 14 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefresh(true); fetch(); }} />}
                    ListEmptyComponent={<View style={ss.empty}><Ionicons name="book-outline" size={52} color={T.textMuted} /><Text style={[ss.emptyTxt, { color: T.textMuted }]}>No classes yet</Text></View>}
                    renderItem={({ item, index }) => {
                        const color = colors[index % colors.length];
                        return (
                            <TouchableOpacity style={[ss.card, { backgroundColor: T.card, borderColor: T.cardBorder, borderLeftColor: color }]}
                                onPress={() => navigation?.navigate?.('TeacherAttendance', { course: item })} activeOpacity={0.85}>
                                <View style={[ss.icon, { backgroundColor: color + '18' }]}><Ionicons name="book" size={22} color={color} /></View>
                                <View style={{ flex: 1 }}>
                                    <Text style={[ss.cardTitle, { color: T.text }]}>{item.title}</Text>
                                    <Text style={[ss.cardSub, { color: T.textMuted }]}>{item.subject || 'General'}</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                                        <Ionicons name="people-outline" size={13} color={T.textMuted} />
                                        <Text style={[{ fontSize: 12 }, { color: T.textMuted }]}>{item.studentCount ?? (item.students?.length ?? 0)} students</Text>
                                    </View>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color={color} />
                            </TouchableOpacity>
                        );
                    }}
                />
            )}
        </View>
    );
}
const ss = StyleSheet.create({
    c: { flex: 1 }, header: { backgroundColor: '#1565C0', paddingTop: 52, paddingBottom: 20, paddingHorizontal: 20 },
    title: { fontSize: 22, fontWeight: '900', color: '#FFF' }, sub: { fontSize: 13, color: '#BBDEFB', marginTop: 3 },
    card: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderLeftWidth: 4 },
    icon: { width: 46, height: 46, borderRadius: 13, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 }, cardSub: { fontSize: 12 },
    empty: { alignItems: 'center', paddingTop: 60, gap: 12 }, emptyTxt: { fontSize: 14 },
});
