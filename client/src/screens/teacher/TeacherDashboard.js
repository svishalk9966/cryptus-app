import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';

export default function TeacherDashboard({ navigation }) {
    const { userName } = useAuth();
    const { theme: T } = useTheme();
    const [stats, setStats]     = useState(null);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            const [sR, cR] = await Promise.all([api.get('/teacher/dashboard'), api.get('/teacher/my-courses')]);
            setStats(sR.data.data);
            setCourses(cR.data.data || []);
        } catch {} finally { setLoading(false); setRefreshing(false); }
    }, []);

    useEffect(() => { fetchData(); }, []);

    const attReq = stats?.attendanceRequests || {};

    const PILLS = [
        { icon: 'book',      label: 'Subjects',    value: stats?.assignedCourses,  color: '#3B82F6' },
        { icon: 'people',    label: 'Students',    value: stats?.totalStudents,    color: '#22C55E' },
        { icon: 'bar-chart', label: 'Total Class Attendance',  value: stats?.totalClassesConducted ?? '0', color: '#F59E0B' },
        { icon: 'time',      label: 'Pending Att', value: stats?.pendingAttendance, color: '#EF4444' },
    ];

    return (
        <ScrollView style={[ss.c, { backgroundColor: T.bg }]}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor="#1565C0" />}>
            <View style={ss.header}>
                <View>
                    <Text style={ss.greeting}>Good day,</Text>
                    <Text style={ss.name}>{userName}</Text>
                </View>
                {stats?.pendingRequests > 0 && (
                    <TouchableOpacity style={ss.badge} onPress={() => navigation.navigate('TeacherSubjectRequest')}>
                        <Ionicons name="notifications" size={14} color="#FFF" />
                        <Text style={ss.badgeTxt}>{stats.pendingRequests} pending</Text>
                    </TouchableOpacity>
                )}
            </View>

            {loading ? <ActivityIndicator style={{ margin: 40 }} size="large" color="#1565C0" /> : <>
                <View style={ss.pillsRow}>
                    {PILLS.map(p => (
                        <TouchableOpacity key={p.label}
                            style={[ss.pill, { backgroundColor: T.card, borderColor: T.cardBorder, borderTopColor: p.color }]}
                            onPress={() => p.label === 'Total Class Attendance' ? navigation.navigate('TeacherClassConducted') : null}
                            activeOpacity={p.label === 'Total Class Attendance' ? 0.7 : 1}>
                            <Ionicons name={p.icon} size={20} color={p.color} style={{ marginBottom: 8 }} />
                            <Text style={[ss.pillVal, { color: p.color }]}>{p.value ?? '0'}</Text>
                            <Text style={[ss.pillLbl, { color: T.textMuted }]}>{p.label}</Text>
                            {p.label === 'Total Class Attendance' && <Ionicons name="chevron-forward-outline" size={10} color={p.color} style={{marginTop:2}} />}
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Attendance Requests Summary */}
                {(attReq.pending > 0 || attReq.total > 0) && (
                    <>
                        <Text style={[ss.secTitle, { color: T.textMuted }]}>STUDENT ATTENDANCE REQUESTS</Text>
                        <TouchableOpacity style={[ss.reqCard, { backgroundColor: T.card, borderColor: T.cardBorder }]}
                            onPress={() => navigation.navigate('TAttReqTab')}>
                            <View style={ss.reqRow}>
                                {[
                                    { label: 'Pending',  value: attReq.pending,  color: '#F59E0B' },
                                    { label: 'Approved', value: attReq.approved, color: '#22C55E' },
                                    { label: 'Rejected', value: attReq.rejected, color: '#EF4444' },
                                ].map(r => (
                                    <View key={r.label} style={ss.reqItem}>
                                        <Text style={[ss.reqVal, { color: r.color }]}>{r.value ?? 0}</Text>
                                        <Text style={[ss.reqLbl, { color: T.textMuted }]}>{r.label}</Text>
                                    </View>
                                ))}
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <Text style={{ color: '#1565C0', fontWeight: '700', fontSize: 13 }}>Review Requests</Text>
                                <Ionicons name="chevron-forward" size={14} color="#1565C0" />
                            </View>
                        </TouchableOpacity>
                    </>
                )}

                {/* Quick Actions */}
                <Text style={[ss.secTitle, { color: T.textMuted }]}>QUICK ACTIONS</Text>
                <View style={ss.actionsRow}>
                    {[
                        { icon: 'calendar', label: 'Attendance\nHistory', screen: 'TeacherAttendanceHistory', color: '#1565C0' },
                        { icon: 'clipboard', label: 'Att. Requests', screen: 'TAttReqTab', color: '#F59E0B', badge: attReq.pending },
                    ].map(a => (
                        <TouchableOpacity key={a.screen} style={[ss.actionBtn, { backgroundColor: T.card, borderColor: T.cardBorder }]}
                            onPress={() => navigation.navigate(a.screen)}>
                            <View style={{ position: 'relative' }}>
                                <Ionicons name={a.icon} size={26} color={a.color} />
                                {a.badge > 0 && <View style={ss.actionBadge}><Text style={{ color: '#FFF', fontSize: 9, fontWeight: '800' }}>{a.badge}</Text></View>}
                            </View>
                            <Text style={[ss.actionLbl, { color: T.text }]}>{a.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <Text style={[ss.secTitle, { color: T.textMuted }]}>MY SUBJECTS</Text>
                {courses.length === 0 ? (
                    <View style={ss.empty}>
                        <Ionicons name="book-outline" size={48} color={T.textMuted} />
                        <Text style={[ss.emptyTxt, { color: T.textMuted }]}>No subjects assigned yet</Text>
                        <TouchableOpacity style={[ss.reqBtn, { backgroundColor: '#1565C0' }]} onPress={() => navigation.navigate('TeacherSubjectRequest')}>
                            <Text style={ss.reqTxt}>Request a Subject</Text>
                        </TouchableOpacity>
                    </View>
                ) : courses.map((c, i) => {
                    const colors = ['#3B82F6','#22C55E','#F59E0B','#A855F7','#EF4444'];
                    const color = colors[i % colors.length];
                    return (
                        <TouchableOpacity key={c._id} style={[ss.courseCard, { backgroundColor: T.card, borderColor: T.cardBorder, borderLeftColor: color }]}
                            onPress={() => navigation.navigate('TeacherAttendance', { course: c })} activeOpacity={0.85}>
                            <View style={[ss.courseIcon, { backgroundColor: color + '18' }]}>
                                <Ionicons name="book" size={22} color={color} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={[ss.courseTitle, { color: T.text }]}>{c.title}</Text>
                                <Text style={[ss.courseSub, { color: T.textMuted }]}>{c.subject || 'General'} · {c.studentCount} students</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end', gap: 4 }}>
                                <TouchableOpacity style={[ss.histBtn, { borderColor: color }]}
                                    onPress={(e) => { e.stopPropagation(); navigation.navigate('TeacherAttendanceHistory'); }}>
                                    <Text style={{ fontSize: 10, color, fontWeight: '700' }}>History</Text>
                                </TouchableOpacity>
                                <Ionicons name="chevron-forward" size={16} color={T.textMuted} />
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </>}
        </ScrollView>
    );
}
const ss = StyleSheet.create({
    c:       { flex: 1 },
    header:  { backgroundColor: '#1565C0', paddingTop: 54, paddingBottom: 26, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    greeting:{ fontSize: 13, color: '#BFDBFE' },
    name:    { fontSize: 22, fontWeight: '900', color: '#FFF' },
    badge:   { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, gap: 4 },
    badgeTxt:{ color: '#FFF', fontSize: 11, fontWeight: '700' },
    pillsRow:{ flexDirection: 'row', flexWrap: 'wrap', padding: 10 },
    pill:    { width: '47%', margin: '1.5%', borderRadius: 16, padding: 14, borderWidth: 1, borderTopWidth: 3 },
    pillVal: { fontSize: 24, fontWeight: '900', marginBottom: 2 },
    pillLbl: { fontSize: 11, fontWeight: '600' },
    secTitle:{ fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginHorizontal: 16, marginBottom: 10, marginTop: 4 },
    reqCard: { marginHorizontal: 14, marginBottom: 14, borderRadius: 14, padding: 14, borderWidth: 1 },
    reqRow:  { flexDirection: 'row', marginBottom: 10 },
    reqItem: { flex: 1, alignItems: 'center' },
    reqVal:  { fontSize: 20, fontWeight: '800' },
    reqLbl:  { fontSize: 11, marginTop: 2 },
    actionsRow: { flexDirection: 'row', paddingHorizontal: 14, gap: 10, marginBottom: 6 },
    actionBtn:  { flex: 1, alignItems: 'center', padding: 16, borderRadius: 14, borderWidth: 1, gap: 8 },
    actionBadge:{ position: 'absolute', top: -4, right: -6, width: 16, height: 16, borderRadius: 8, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center' },
    actionLbl:  { fontSize: 12, fontWeight: '600', textAlign: 'center' },
    courseCard:{ flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 14, marginHorizontal: 14, marginBottom: 10, borderWidth: 1, borderLeftWidth: 4 },
    courseIcon:{ width: 46, height: 46, borderRadius: 13, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    courseTitle:{ fontSize: 14, fontWeight: '700', marginBottom: 3 },
    courseSub: { fontSize: 12 },
    histBtn:   { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    empty:   { alignItems: 'center', paddingVertical: 40, gap: 12 },
    emptyTxt:{ fontSize: 14, textAlign: 'center' },
    reqBtn:  { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
    reqTxt:  { color: '#FFF', fontWeight: '700' },
});
