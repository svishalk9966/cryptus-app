import React, { useEffect, useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';

const TABS = ['Weekly Attendance', 'Att. Requests', 'Course Stats'];

export default function AdminReportsList() {
    const { theme: T } = useTheme();
    const [activeTab, setActiveTab] = useState(0);
    const [weeklyReport, setWeeklyReport]   = useState([]);
    const [attReqReport, setAttReqReport]   = useState(null);
    const [courseStats, setCourseStats]     = useState([]);
    const [loading, setLoading]             = useState(true);
    const [refreshing, setRefreshing]       = useState(false);

    const fetchAll = useCallback(async () => {
        try {
            const [wRes, rRes] = await Promise.all([
                api.get('/admin/weekly-report'),
                api.get('/attendance-requests/admin'),
            ]);
            setWeeklyReport(wRes.data.data?.report || []);
            setAttReqReport(rRes.data.data?.summary || {});
        } catch (e) {
            console.error('fetchReports error:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { fetchAll(); }, []);

    const onRefresh = () => { setRefreshing(true); fetchAll(); };

    return (
        <View style={[ss.container, { backgroundColor: T.bg }]}>
            {/* Tab Bar */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
                style={{ maxHeight: 50 }} contentContainerStyle={ss.tabRow}>
                {TABS.map((tab, i) => (
                    <TouchableOpacity key={tab} onPress={() => setActiveTab(i)}
                        style={[ss.tab, { borderBottomColor: activeTab === i ? '#7C83FD' : 'transparent' }]}>
                        <Text style={[ss.tabTxt, { color: activeTab === i ? '#7C83FD' : T.textMuted }]}>{tab}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {loading ? (
                <ActivityIndicator style={{ margin: 40 }} size="large" color="#7C83FD" />
            ) : (
                <ScrollView
                    contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7C83FD" />}>

                    {/* ── Tab 0: Weekly Attendance ── */}
                    {activeTab === 0 && (
                        weeklyReport.length === 0 ? (
                            <EmptyState icon="bar-chart-outline" text="No attendance records in the past 7 days" />
                        ) : (
                            weeklyReport.map(item => (
                                <View key={item._id} style={[ss.card, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                                    <View style={ss.cardHeader}>
                                        <Text style={[ss.dateText, { color: T.text }]}>
                                            {new Date(item._id).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}
                                        </Text>
                                        <View style={[ss.pctBadge, { backgroundColor: item.attendancePercentage >= 75 ? '#DCFCE7' : '#FEF2F2' }]}>
                                            <Text style={[ss.pctTxt, { color: item.attendancePercentage >= 75 ? '#16A34A' : '#DC2626' }]}>
                                                {(item.attendancePercentage || 0).toFixed(1)}%
                                            </Text>
                                        </View>
                                    </View>
                                    <View style={ss.statsRow}>
                                        {[
                                            { label: 'Total',    value: item.totalAttendance, color: '#7C83FD' },
                                            { label: 'Present',  value: item.approvedCount,   color: '#22C55E' },
                                            { label: 'Pending',  value: item.pendingCount,    color: '#F59E0B' },
                                            { label: 'Absent',   value: item.rejectedCount,   color: '#EF4444' },
                                        ].map(s => (
                                            <View key={s.label} style={[ss.statBox, { backgroundColor: s.color + '15' }]}>
                                                <Text style={[ss.statLbl, { color: T.textMuted }]}>{s.label}</Text>
                                                <Text style={[ss.statVal, { color: s.color }]}>{s.value}</Text>
                                            </View>
                                        ))}
                                    </View>
                                    {/* Mini progress bar */}
                                    <View style={[ss.progBg, { backgroundColor: T.inputBg, marginTop: 10 }]}>
                                        <View style={[ss.progFill, { width: `${Math.min(item.attendancePercentage || 0, 100)}%`, backgroundColor: item.attendancePercentage >= 75 ? '#22C55E' : '#EF4444' }]} />
                                    </View>
                                </View>
                            ))
                        )
                    )}

                    {/* ── Tab 1: Attendance Requests ── */}
                    {activeTab === 1 && (
                        <>
                            <View style={[ss.summaryCard, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                                <Text style={[ss.summaryTitle, { color: T.text }]}>Attendance Request Summary</Text>
                                {[
                                    { label: 'Total Requests',   value: (attReqReport?.total || 0), color: '#7C83FD' },
                                    { label: 'Pending Review',   value: (attReqReport?.pending || 0), color: '#F59E0B', warn: true },
                                    { label: 'Approved',         value: (attReqReport?.approved || 0), color: '#22C55E' },
                                    { label: 'Rejected',         value: (attReqReport?.rejected || 0), color: '#EF4444' },
                                ].map(r => (
                                    <View key={r.label} style={[ss.summRow, { borderBottomColor: T.divider }]}>
                                        <View style={ss.summLeft}>
                                            <View style={[ss.dot, { backgroundColor: r.color }]} />
                                            <Text style={[ss.summLabel, { color: T.textSub }]}>{r.label}</Text>
                                        </View>
                                        <Text style={[ss.summVal, { color: r.warn && r.value > 0 ? '#F59E0B' : r.color }]}>{r.value}</Text>
                                    </View>
                                ))}
                                {attReqReport?.total > 0 && (
                                    <View style={{ marginTop: 14 }}>
                                        <Text style={[{ fontSize: 11, marginBottom: 6 }, { color: T.textMuted }]}>Approval Rate</Text>
                                        <View style={[ss.progBg, { backgroundColor: T.inputBg }]}>
                                            <View style={[ss.progFill, {
                                                width: `${Math.round(((attReqReport?.approved || 0) / attReqReport.total) * 100)}%`,
                                                backgroundColor: '#22C55E',
                                            }]} />
                                        </View>
                                        <Text style={[{ fontSize: 12, fontWeight: '700', marginTop: 4 }, { color: '#22C55E' }]}>
                                            {Math.round(((attReqReport?.approved || 0) / attReqReport.total) * 100)}% approval rate
                                        </Text>
                                    </View>
                                )}
                            </View>

                            <View style={[ss.infoCard, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }]}>
                                <Ionicons name="information-circle" size={18} color="#4F46E5" />
                                <Text style={[ss.infoTxt, { color: '#4F46E5' }]}>
                                    Attendance requests allow students to submit manual attendance for missed classes. Teachers review and approve/reject each request individually.
                                </Text>
                            </View>
                        </>
                    )}

                    {/* ── Tab 2: Course Stats placeholder ── */}
                    {activeTab === 2 && (
                        <View style={[ss.infoCard, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                            <Ionicons name="construct-outline" size={32} color={T.textMuted} />
                            <Text style={[ss.infoTxt, { color: T.textMuted, textAlign: 'center' }]}>
                                Course-wise analytics coming in a future update.{'\n'}Use the Course Summary API (GET /api/attendance/summary?courseId=...) for per-course stats.
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
}

const EmptyState = ({ icon, text }) => (
    <View style={{ alignItems: 'center', paddingVertical: 60, gap: 12 }}>
        <Ionicons name={icon} size={52} color="#94A3B8" />
        <Text style={{ fontSize: 14, color: '#94A3B8', textAlign: 'center' }}>{text}</Text>
    </View>
);

const ss = StyleSheet.create({
    container:  { flex: 1 },
    tabRow:     { paddingHorizontal: 16, gap: 4 },
    tab:        { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 2, marginRight: 4 },
    tabTxt:     { fontSize: 13, fontWeight: '700' },
    card:       { borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    dateText:   { fontSize: 15, fontWeight: '700' },
    pctBadge:   { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
    pctTxt:     { fontSize: 12, fontWeight: '800' },
    statsRow:   { flexDirection: 'row', gap: 8 },
    statBox:    { flex: 1, borderRadius: 10, padding: 8, alignItems: 'center' },
    statLbl:    { fontSize: 10, fontWeight: '600', marginBottom: 4 },
    statVal:    { fontSize: 16, fontWeight: '800' },
    progBg:     { height: 6, borderRadius: 3, overflow: 'hidden' },
    progFill:   { height: 6, borderRadius: 3 },
    summaryCard:{ borderRadius: 16, padding: 18, marginBottom: 14, borderWidth: 1 },
    summaryTitle:{ fontSize: 15, fontWeight: '800', marginBottom: 16 },
    summRow:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1 },
    summLeft:   { flexDirection: 'row', alignItems: 'center', gap: 10 },
    dot:        { width: 10, height: 10, borderRadius: 5 },
    summLabel:  { fontSize: 14 },
    summVal:    { fontSize: 16, fontWeight: '800' },
    infoCard:   { borderRadius: 14, padding: 16, flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderWidth: 1, marginBottom: 12 },
    infoTxt:    { flex: 1, fontSize: 13, lineHeight: 20 },
});
