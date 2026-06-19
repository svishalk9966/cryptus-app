import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';

export default function StudentDashboard({ navigation }) {
    const { userName } = useAuth();
    const { theme: T } = useTheme();
    const [stats, setStats]     = useState(null);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            const [sR, cR] = await Promise.all([api.get('/student/dashboard'), api.get('/student/courses')]);
            setStats(sR.data.data); setCourses(cR.data.data || []);
        } catch {} finally { setLoading(false); setRefreshing(false); }
    }, []);

    useEffect(() => { fetchData(); }, []);

    const attReq = stats?.attendanceRequests || {};
    const PILLS = [
        { icon: 'book',             label: 'Courses',    value: stats?.enrolledCourses,  color: '#3B82F6' },
        { icon: 'bar-chart',        label: 'Attendance', value: stats?.attendanceRate != null ? `${stats.attendanceRate}%` : '—', color: '#22C55E' },
        { icon: 'checkmark-circle', label: 'Attended',   value: stats?.attendedClasses,  color: '#F59E0B' },
        { icon: 'time',             label: 'Pending',    value: stats?.pendingAttendance, color: '#EF4444' },
    ];

    const colors = ['#3B82F6','#22C55E','#F59E0B','#A855F7','#EF4444'];

    return (
        <ScrollView style={[ss.c, { backgroundColor: T.bg }]}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor="#0277BD" />}>
            <View style={ss.header}>
                <View>
                    <Text style={ss.greeting}>Hello,</Text>
                    <Text style={ss.name}>{userName}</Text>
                </View>
                {attReq.pending > 0 && (
                    <TouchableOpacity style={ss.reqBadge} onPress={() => navigation.navigate('SAttReqTab')}>
                        <Ionicons name="notifications" size={14} color="#FFF" />
                        <Text style={ss.reqBadgeTxt}>{attReq.pending} request{attReq.pending > 1 ? 's' : ''}</Text>
                    </TouchableOpacity>
                )}
            </View>
            {loading ? <ActivityIndicator style={{ margin: 40 }} size="large" color="#0277BD" /> : <>
                <View style={ss.pillsRow}>
                    {PILLS.map(p => (
                        <View key={p.label} style={[ss.pill, { backgroundColor: T.card, borderColor: T.cardBorder, borderTopColor: p.color }]}>
                            <Ionicons name={p.icon} size={20} color={p.color} style={{ marginBottom: 8 }} />
                            <Text style={[ss.pillVal, { color: p.color }]}>{p.value ?? '0'}</Text>
                            <Text style={[ss.pillLbl, { color: T.textMuted }]}>{p.label}</Text>
                        </View>
                    ))}
                </View>

                {/* Attendance Requests Summary */}
                {(attReq.total > 0) && (
                    <>
                        <Text style={[ss.secTitle, { color: T.textMuted }]}>ATTENDANCE REQUESTS</Text>
                        <TouchableOpacity style={[ss.reqSummary, { backgroundColor: T.card, borderColor: T.cardBorder }]}
                            onPress={() => navigation.navigate('SAttReqTab')}>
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
                            <Ionicons name="chevron-forward" size={16} color={T.textMuted} />
                        </TouchableOpacity>
                    </>
                )}

                <Text style={[ss.secTitle, { color: T.textMuted }]}>MY COURSES</Text>
                {courses.length === 0 ? (
                    <View style={ss.empty}>
                        <Ionicons name="book-outline" size={48} color={T.textMuted} />
                        <Text style={[ss.emptyTxt, { color: T.textMuted }]}>No courses enrolled yet{'\n'}Contact your admin.</Text>
                    </View>
                ) : courses.map((c, i) => {
                    const color = colors[i % colors.length];
                    const req = c.attendanceRequirementPercentage || 75;
                    const pct = c.attendancePercent || 0;
                    const isLow = pct < req;
                    return (
                        <View key={c._id} style={[ss.card, { backgroundColor: T.card, borderColor: T.cardBorder, borderLeftColor: color }]}>
                            <View style={[ss.icon, { backgroundColor: color + '18' }]}>
                                <Ionicons name="book" size={22} color={color} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <Text style={[ss.cardTitle, { color: T.text }]}>{c.title}</Text>
                                    {isLow && <View style={ss.warningBadge}><Ionicons name="warning" size={10} color="#DC2626" /><Text style={ss.warningTxt}>Low</Text></View>}
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 }}>
                                    <Ionicons name="person-outline" size={12} color={T.textMuted} />
                                    <Text style={[{ fontSize: 12 }, { color: T.textMuted }]}>{c.teacher}</Text>
                                </View>
                                <View style={ss.progRow}>
                                    <View style={[ss.progBg, { backgroundColor: T.inputBg }]}>
                                        <View style={[ss.progFill, { width: `${pct}%`, backgroundColor: isLow ? '#EF4444' : color }]} />
                                        {/* Requirement marker */}
                                        <View style={[ss.reqMarker, { left: `${req}%` }]} />
                                    </View>
                                    <Text style={[ss.progTxt, { color: isLow ? '#EF4444' : color }]}>{pct}%</Text>
                                </View>
                                <Text style={[ss.reqLabel, { color: T.textMuted }]}>Required: {req}% · {c.attendedClasses || 0}/{c.totalClasses || 0} classes</Text>
                            </View>
                        </View>
                    );
                })}
            </>}
        </ScrollView>
    );
}
const ss = StyleSheet.create({
    c:       { flex: 1 },
    header:  { backgroundColor: '#0277BD', paddingTop: 54, paddingBottom: 26, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    greeting:{ fontSize: 13, color: '#BAE6FD' },
    name:    { fontSize: 22, fontWeight: '900', color: '#FFF' },
    reqBadge:{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, gap: 4 },
    reqBadgeTxt: { color: '#FFF', fontSize: 11, fontWeight: '700' },
    pillsRow:{ flexDirection: 'row', flexWrap: 'wrap', padding: 10 },
    pill:    { width: '47%', margin: '1.5%', borderRadius: 16, padding: 14, borderWidth: 1, borderTopWidth: 3 },
    pillVal: { fontSize: 24, fontWeight: '900', marginBottom: 2 },
    pillLbl: { fontSize: 11, fontWeight: '600' },
    secTitle:{ fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginHorizontal: 16, marginBottom: 10, marginTop: 4 },
    reqSummary: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 14, marginBottom: 14, borderRadius: 14, padding: 14, borderWidth: 1 },
    reqRow:  { flex: 1, flexDirection: 'row' },
    reqItem: { flex: 1, alignItems: 'center' },
    reqVal:  { fontSize: 20, fontWeight: '800' },
    reqLbl:  { fontSize: 11, marginTop: 2 },
    card:    { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 14, marginHorizontal: 14, marginBottom: 10, borderWidth: 1, borderLeftWidth: 4 },
    icon:    { width: 46, height: 46, borderRadius: 13, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    cardTitle:{ fontSize: 14, fontWeight: '700', marginBottom: 3 },
    warningBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEE2E2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, gap: 2 },
    warningTxt:   { fontSize: 10, color: '#DC2626', fontWeight: '700' },
    progRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    progBg:  { flex: 1, height: 6, borderRadius: 3, position: 'relative' },
    progFill:{ height: 6, borderRadius: 3 },
    reqMarker:{ position: 'absolute', top: -2, width: 2, height: 10, backgroundColor: '#94A3B8', borderRadius: 1 },
    progTxt: { fontSize: 11, fontWeight: '700', minWidth: 36 },
    reqLabel:{ fontSize: 10, marginTop: 4 },
    empty:   { alignItems: 'center', paddingVertical: 40, gap: 12 },
    emptyTxt:{ fontSize: 14, textAlign: 'center', lineHeight: 22 },
});
