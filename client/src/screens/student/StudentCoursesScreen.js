import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';

export default function StudentCoursesScreen() {
    const toast = useToast();
    const { theme: T } = useTheme();
    const [courses, setCourses]   = useState([]);
    const [loading, setLoading]   = useState(true);
    const [refreshing, setRefresh]= useState(false);
    const [marking, setMarking]   = useState(null);

    const fetchCourses = useCallback(async () => {
        try { const r = await api.get('/student/courses'); setCourses(r.data.data || []); }
        catch { setCourses([]); }
        finally { setLoading(false); setRefresh(false); }
    }, []);

    useEffect(() => { fetchCourses(); }, []);

    // Aaj ka attendance — direct mark, no date selection
    const markAtt = async (courseID) => {
        setMarking(courseID);
        try {
            await api.post('/student/mark-attendance', { courseID: courseID.toString() });
            toast.success('Attendance marked! Awaiting teacher approval.');
            setCourses(p => p.map(c => c._id === courseID ? { ...c, attendanceStatus: 'pending' } : c));
        } catch (e) {
            toast.error(e?.response?.data?.message || 'Failed to mark attendance');
        } finally {
            setMarking(null);
        }
    };

    const colors = ['#3B82F6','#22C55E','#F59E0B','#A855F7','#EF4444'];
    const attCfg = {
        none:     { color: '#94A3B8', icon: 'add-circle-outline', label: 'Mark' },
        pending:  { color: '#F97316', icon: 'time-outline',        label: 'Pending' },
        approved: { color: '#22C55E', icon: 'checkmark-circle',    label: 'Present' },
        rejected: { color: '#EF4444', icon: 'close-circle',        label: 'Absent' },
    };

    return (
        <View style={[ss.c, { backgroundColor: T.bg }]}>
            <View style={ss.header}>
                <Text style={ss.title}>My Courses</Text>
                <Text style={ss.sub}>{courses.length} enrolled</Text>
            </View>

            {loading ? <ActivityIndicator style={{ margin: 40 }} size="large" color="#0277BD" /> : (
                <FlatList
                    data={courses}
                    keyExtractor={i => i._id}
                    contentContainerStyle={{ padding: 14 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefresh(true); fetchCourses(); }} />}
                    ListEmptyComponent={
                        <View style={ss.empty}>
                            <Ionicons name="book-outline" size={52} color={T.textMuted} />
                            <Text style={[ss.emptyTxt, { color: T.textMuted }]}>No courses yet{'\n'}Admin will enroll you.</Text>
                        </View>
                    }
                    renderItem={({ item, index }) => {
                        const color = colors[index % colors.length];
                        const cfg = attCfg[item.attendanceStatus] || attCfg.none;
                        const isLoading = marking === item._id;
                        return (
                            <View style={[ss.card, { backgroundColor: T.card, borderColor: T.cardBorder, borderLeftColor: color }]}>
                                <View style={[ss.icon, { backgroundColor: color + '18' }]}>
                                    <Ionicons name="book" size={22} color={color} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={[ss.cardTitle, { color: T.text }]}>{item.title}</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 }}>
                                        <Ionicons name="person-outline" size={12} color={T.textMuted} />
                                        <Text style={{ fontSize: 12, color: T.textMuted }}>{item.teacher}</Text>
                                    </View>
                                    <View style={ss.progRow}>
                                        <View style={[ss.progBg, { backgroundColor: T.inputBg }]}>
                                            <View style={[ss.progFill, { width: `${item.attendancePercent}%`, backgroundColor: color }]} />
                                        </View>
                                        <Text style={[ss.progTxt, { color }]}>{item.attendancePercent}%</Text>
                                    </View>
                                </View>

                                {item.attendanceStatus === 'none' ? (
                                    <TouchableOpacity
                                        style={[ss.markBtn, { backgroundColor: color }, isLoading && { opacity: 0.6 }]}
                                        onPress={() => markAtt(item._id)}
                                        disabled={isLoading}>
                                        {isLoading
                                            ? <ActivityIndicator size="small" color="#FFF" />
                                            : <><Ionicons name="checkmark" size={14} color="#FFF" /><Text style={ss.markTxt}>Mark</Text></>
                                        }
                                    </TouchableOpacity>
                                ) : (
                                    <View style={[ss.statusBadge, { backgroundColor: cfg.color + '18' }]}>
                                        <Ionicons name={cfg.icon} size={14} color={cfg.color} />
                                        <Text style={[ss.statusTxt, { color: cfg.color }]}>{cfg.label}</Text>
                                    </View>
                                )}
                            </View>
                        );
                    }}
                />
            )}
        </View>
    );
}

const ss = StyleSheet.create({
    c: { flex: 1 },
    header: { backgroundColor: '#0277BD', paddingTop: 52, paddingBottom: 20, paddingHorizontal: 20 },
    title:  { fontSize: 22, fontWeight: '900', color: '#FFF' },
    sub:    { fontSize: 13, color: '#BAE6FD', marginTop: 3 },
    card:   { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderLeftWidth: 4 },
    icon:   { width: 46, height: 46, borderRadius: 13, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    cardTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
    progRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    progBg:  { flex: 1, height: 5, borderRadius: 3 },
    progFill:{ height: 5, borderRadius: 3 },
    progTxt: { fontSize: 11, fontWeight: '700', minWidth: 32 },
    markBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginLeft: 8 },
    markTxt: { color: '#FFF', fontSize: 12, fontWeight: '700' },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, marginLeft: 8 },
    statusTxt: { fontSize: 11, fontWeight: '700' },
    empty:  { alignItems: 'center', paddingTop: 60, gap: 12 },
    emptyTxt: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
});
