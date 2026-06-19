import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';

export default function TeacherAttendanceScreen({ route }) {
    const { course } = route?.params || {};
    const toast = useToast();
    const { theme: T } = useTheme();

    const [students,   setStudents]   = useState([]);
    const [loading,    setLoading]    = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [processing, setProcessing] = useState(null);

    const fetchStudents = useCallback(async () => {
        if (!course?._id) return;
        try {
            const r = await api.get(`/teacher/courses/${course._id}/students`);
            setStudents(r.data.data?.students || []);
        } catch (e) { console.error(e); }
        finally { setLoading(false); setRefreshing(false); }
    }, [course]);

    useEffect(() => { fetchStudents(); }, [fetchStudents]);

    // Only accept/reject pending student requests — teacher cannot directly mark
    const handleAction = async (studentId, action) => {
        setProcessing(studentId + action);
        try {
            await api.post('/teacher/attendance/mark', {
                courseId:  course._id.toString(),
                studentId: studentId.toString(),
                status:    action, // 'approved' or 'rejected'
            });
            toast.success(action === 'approved' ? 'Marked Present!' : 'Marked Absent!');
            setStudents(prev => prev.map(s => {
                if (s._id !== studentId) return s;
                const prevAtt = s.todayAttendance;
                const wasPresent = prevAtt === 'approved';
                const nowPresent = action === 'approved';
                let newPresent = s.attPresent || 0;
                let newTotal = s.attTotal || 0;
                // Adjust counts only if status actually changed
                if (!wasPresent && nowPresent) { newPresent += 1; if (prevAtt !== 'rejected') newTotal += 1; }
                else if (wasPresent && !nowPresent) { newPresent = Math.max(0, newPresent - 1); }
                else if (prevAtt === 'none' || !prevAtt) { newTotal += 1; if (nowPresent) newPresent += 1; }
                const newPercent = newTotal > 0 ? Math.round((newPresent / newTotal) * 100) : 0;
                return { ...s, todayAttendance: action, attPresent: newPresent, attTotal: newTotal, attPercent: newPercent };
            }));
        } catch (e) {
            toast.error(e?.response?.data?.message || 'Action failed');
        } finally { setProcessing(null); }
    };

    const pendingCount = students.filter(s => s.todayAttendance === 'pending').length;

    return (
        <View style={[ss.c, { backgroundColor: T.bg }]}>
            <View style={ss.header}>
                <Text style={ss.title}>{course?.title || 'Attendance'}</Text>
                <Text style={ss.sub}>{students.length} students · {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</Text>
            </View>

            {pendingCount > 0 && (
                <View style={ss.banner}>
                    <Ionicons name="time-outline" size={15} color="#D97706" />
                    <Text style={ss.bannerTxt}>{pendingCount} student(s) waiting for your approval</Text>
                </View>
            )}

            {loading ? <ActivityIndicator style={{ margin: 40 }} size="large" color="#1565C0" /> : (
                <FlatList
                    data={students}
                    keyExtractor={i => i._id}
                    contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchStudents(); }} tintColor="#1565C0" />}
                    ListEmptyComponent={
                        <View style={ss.empty}>
                            <Ionicons name="people-outline" size={48} color={T.textMuted} />
                            <Text style={[ss.emptyTxt, { color: T.textMuted }]}>No students enrolled</Text>
                        </View>
                    }
                    renderItem={({ item }) => {
                        const status = item.todayAttendance || 'none';
                        const isPending   = status === 'pending';
                        const isApproved  = status === 'approved';
                        const isRejected  = status === 'rejected';
                        const isProcessing = processing?.startsWith(item._id);
                        const attColor = (item.attPercent || 0) >= 75 ? '#22C55E' : (item.attPercent || 0) >= 50 ? '#F59E0B' : '#EF4444';
                        const borderColor = isPending ? '#F59E0B' : isApproved ? '#22C55E' : isRejected ? '#EF4444' : T.cardBorder;

                        return (
                            <View style={[ss.card, { backgroundColor: T.card, borderColor, borderLeftColor: borderColor }]}>
                                <View style={[ss.avatar, { backgroundColor: borderColor + '25' }]}>
                                    {isProcessing
                                        ? <ActivityIndicator size="small" color={borderColor} />
                                        : <Ionicons name="person" size={22} color={borderColor} />
                                    }
                                </View>

                                <View style={{ flex: 1 }}>
                                    <Text style={[ss.uname, { color: T.text }]}>{item.name}</Text>
                                    <Text style={[ss.uemail, { color: T.textMuted }]}>{item.email}</Text>
                                    {/* Attendance % bar */}
                                    <View style={ss.attRow}>
                                        <View style={[ss.attBar, { backgroundColor: T.inputBg }]}>
                                            <View style={[ss.attFill, { width: `${item.attPercent || 0}%`, backgroundColor: attColor }]} />
                                        </View>
                                        <Text style={[ss.attPct, { color: attColor }]}>{item.attPercent || 0}%</Text>
                                    </View>
                                    {isPending && (
                                        <View style={ss.pendingBadge}>
                                            <Ionicons name="time-outline" size={11} color="#D97706" />
                                            <Text style={ss.pendingTxt}>Waiting for your approval</Text>
                                        </View>
                                    )}
                                </View>

                                {/* Action — only for pending */}
                                {isPending ? (
                                    <View style={{ flexDirection: 'row', gap: 8 }}>
                                        <TouchableOpacity
                                            style={[ss.rejectBtn, isProcessing && ss.disabled]}
                                            onPress={() => handleAction(item._id, 'rejected')}
                                            disabled={!!isProcessing}>
                                            <Ionicons name="close" size={18} color="#EF4444" />
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[ss.approveBtn, isProcessing && ss.disabled]}
                                            onPress={() => handleAction(item._id, 'approved')}
                                            disabled={!!isProcessing}>
                                            <Ionicons name="checkmark" size={18} color="#FFF" />
                                        </TouchableOpacity>
                                    </View>
                                ) : isApproved ? (
                                    <View style={ss.statusBadge}>
                                        <Ionicons name="checkmark-circle" size={20} color="#22C55E" />
                                        <Text style={[ss.statusTxt, { color: '#22C55E' }]}>Present</Text>
                                    </View>
                                ) : isRejected ? (
                                    <View style={ss.statusBadge}>
                                        <Ionicons name="close-circle" size={20} color="#EF4444" />
                                        <Text style={[ss.statusTxt, { color: '#EF4444' }]}>Absent</Text>
                                    </View>
                                ) : (
                                    <View style={ss.statusBadge}>
                                        <Ionicons name="remove-circle-outline" size={20} color="#94A3B8" />
                                        <Text style={[ss.statusTxt, { color: '#94A3B8' }]}>Not Marked</Text>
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
    c:       { flex: 1 },
    header:  { backgroundColor: '#1565C0', paddingTop: 52, paddingBottom: 22, paddingHorizontal: 20 },
    title:   { fontSize: 22, fontWeight: '900', color: '#FFF' },
    sub:     { fontSize: 13, color: '#BBDEFB', marginTop: 3 },
    banner:  { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#FEF3C7' },
    bannerTxt: { fontSize: 13, fontWeight: '600', color: '#D97706' },
    card:    { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderLeftWidth: 4 },
    avatar:  { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    uname:   { fontSize: 15, fontWeight: '700', marginBottom: 2 },
    uemail:  { fontSize: 11, marginBottom: 4 },
    attRow:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
    attBar:  { flex: 1, height: 4, borderRadius: 2 },
    attFill: { height: 4, borderRadius: 2 },
    attPct:  { fontSize: 11, fontWeight: '700', minWidth: 32 },
    pendingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
    pendingTxt:   { fontSize: 11, color: '#D97706', fontWeight: '600' },
    rejectBtn:  { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: '#EF4444', alignItems: 'center', justifyContent: 'center' },
    approveBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#22C55E', alignItems: 'center', justifyContent: 'center' },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    statusTxt:   { fontSize: 12, fontWeight: '700' },
    disabled:    { opacity: 0.5 },
    empty:   { alignItems: 'center', paddingTop: 60, gap: 12 },
    emptyTxt:{ fontSize: 14 },
});
