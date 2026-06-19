import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';

const AdminDashboard = ({ navigation }) => {
    const { userName } = useAuth();
    const { theme: T } = useTheme();
    const [stats, setStats]     = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchStats = useCallback(async () => {
        try { const r = await api.get('/admin/stats'); setStats(r.data.data); }
        catch { }
        finally { setLoading(false); setRefreshing(false); }
    }, []);

    useEffect(() => { fetchStats(); }, []);

    const STAT_CARDS = [
        { icon: 'people',   label: 'Active Students', value: stats?.activeStudents, color: '#22C55E', onPress: null },
        { icon: 'school',   label: 'Active Teachers', value: stats?.activeTeachers, color: '#3B82F6', onPress: null },
        { icon: 'book',     label: 'Total Courses',   value: stats?.totalCourses,   color: '#F59E0B', onPress: null },
        { icon: 'person-circle', label: 'See User Details', value: null, color: '#A855F7', onPress: () => navigation.navigate('AdminUserDetails'), isAction: true },
    ];

    const attReq = stats?.attendanceRequests || {};
    const ACTIONS = [
        { icon: 'person-add',     label: 'Add User',         screen: 'AdminUserList',              badge: null },
        { icon: 'people',         label: 'All Users',        screen: 'AdminUserList',              badge: null },
        { icon: 'time',           label: 'Approvals',        screen: 'AdminApprovalTab',           badge: stats?.pendingUsers },
        { icon: 'book',           label: 'Courses',          screen: 'AdminCourseList',            badge: null },
        { icon: 'clipboard',      label: 'Requests',         screen: 'AdminCourseRequests',        badge: stats?.pendingRequests },
        { icon: 'git-network',    label: 'Mappings',         screen: 'AdminStudentTeacherMapping', badge: null },
    ];

    return (
        <ScrollView style={[ss.container, { backgroundColor: T.bg }]}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchStats(); }} tintColor="#7C83FD" />}>

            {/* Header */}
            <View style={ss.header}>
                <View>
                    <Text style={ss.greeting}>Welcome back,</Text>
                    <Text style={ss.name}>{userName || 'Admin'}</Text>
                </View>
                <TouchableOpacity style={ss.refreshBtn} onPress={fetchStats}>
                    <Ionicons name="refresh-outline" size={22} color="#FFF" />
                </TouchableOpacity>
            </View>

            {/* Pending Banner */}
            {stats?.pendingUsers > 0 && (
                <TouchableOpacity style={ss.banner} onPress={() => navigation.navigate('AdminApprovalTab')} activeOpacity={0.85}>
                    <Ionicons name="notifications" size={18} color="#FFF" />
                    <Text style={ss.bannerTxt}>{stats.pendingUsers} pending approval{stats.pendingUsers > 1 ? 's' : ''} — tap to review</Text>
                    <Ionicons name="chevron-forward" size={18} color="#FFF" />
                </TouchableOpacity>
            )}

            {/* Stats Grid */}
            {loading ? (
                <View style={ss.loadBox}><ActivityIndicator size="large" color="#7C83FD" /></View>
            ) : (
                <View style={ss.statsGrid}>
                    {STAT_CARDS.map(c => (
                        <TouchableOpacity key={c.label}
                            style={[ss.statCard, { backgroundColor: T.card, borderColor: T.cardBorder, borderTopColor: c.color }]}
                            onPress={c.onPress || undefined}
                            activeOpacity={c.onPress ? 0.75 : 1}
                            disabled={!c.onPress}>
                            <View style={[ss.statIconWrap, { backgroundColor: c.color + '20' }]}>
                                <Ionicons name={c.icon} size={22} color={c.color} />
                            </View>
                            {c.isAction ? (
                                <View style={[ss.actionChip, { borderColor: c.color }]}>
                                    <Text style={[ss.actionChipTxt, { color: c.color }]}>View →</Text>
                                </View>
                            ) : (
                                <Text style={[ss.statValue, { color: c.color }]}>{c.value ?? '0'}</Text>
                            )}
                            <Text style={[ss.statLabel, { color: T.textMuted }]}>{c.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {/* Quick Actions */}
            <Text style={[ss.sectionTitle, { color: T.textMuted }]}>Quick Actions</Text>
            <View style={ss.actionsGrid}>
                {ACTIONS.map(a => (
                    <TouchableOpacity key={a.label}
                        style={[ss.actionCard, { backgroundColor: T.card, borderColor: T.cardBorder }]}
                        onPress={() => navigation.navigate(a.screen)} activeOpacity={0.8}>
                        {a.badge > 0 && (
                            <View style={ss.badge}><Text style={ss.badgeTxt}>{a.badge}</Text></View>
                        )}
                        <Ionicons name={a.icon} size={28} color="#7C83FD" style={{ marginBottom: 8 }} />
                        <Text style={[ss.actionLabel, { color: T.textSub }]}>{a.label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Summary */}
            <View style={[ss.summaryCard, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                <Text style={[ss.summaryTitle, { color: T.text }]}>System Overview</Text>
                {[
                    { label: 'Total Active Users',       value: (stats?.activeStudents || 0) + (stats?.activeTeachers || 0) },
                    { label: 'Pending Approvals',         value: stats?.pendingUsers || 0, warn: true },
                    { label: 'Course Requests',           value: stats?.pendingRequests || 0, warn: true },
                    { label: 'Att. Requests (Pending)',   value: attReq.pending || 0, warn: true },
                    { label: 'Att. Requests (Approved)',  value: attReq.approved || 0 },
                ].map(r => (
                    <View key={r.label} style={[ss.row, { borderBottomColor: T.divider }]}>
                        <Text style={[ss.rowLabel, { color: T.textSub }]}>{r.label}</Text>
                        <Text style={[ss.rowValue, { color: r.warn && r.value > 0 ? '#F97316' : T.text }]}>{r.value}</Text>
                    </View>
                ))}
            </View>
        </ScrollView>
    );
};

const ss = StyleSheet.create({
    container: { flex: 1 },
    header:    { backgroundColor: '#1A237E', paddingTop: 54, paddingBottom: 26, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    greeting:  { fontSize: 13, color: '#9FA8DA' },
    name:      { fontSize: 24, fontWeight: '900', color: '#FFF' },
    refreshBtn:{ backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 24, width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
    banner:    { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#EA580C', marginHorizontal: 16, marginTop: 14, borderRadius: 14, padding: 14 },
    bannerTxt: { flex: 1, color: '#FFF', fontSize: 13, fontWeight: '600' },
    loadBox:   { alignItems: 'center', paddingVertical: 40 },
    statsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 10 },
    statCard:  { width: '47%', margin: '1.5%', borderRadius: 18, padding: 16, borderWidth: 1, borderTopWidth: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
    statIconWrap: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
    statValue: { fontSize: 28, fontWeight: '900', marginBottom: 4 },
    statLabel: { fontSize: 11, fontWeight: '600' },
    sectionTitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginHorizontal: 16, marginBottom: 10, marginTop: 6 },
    actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10 },
    actionCard:  { width: '30%', margin: '1.5%', borderRadius: 16, padding: 14, alignItems: 'center', borderWidth: 1, position: 'relative' },
    badge:       { position: 'absolute', top: 8, right: 8, backgroundColor: '#EF4444', borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
    badgeTxt:    { color: '#FFF', fontSize: 10, fontWeight: '800' },
    actionLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
    summaryCard: { borderRadius: 18, margin: 16, padding: 20, borderWidth: 1, marginBottom: 32 },
    summaryTitle:{ fontSize: 14, fontWeight: '700', marginBottom: 16 },
    row:         { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1 },
    actionChip:  { borderWidth: 1.5, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 4 },
    actionChipTxt: { fontSize: 13, fontWeight: '700' },
    rowLabel:    { fontSize: 14 },
    rowValue:    { fontSize: 14, fontWeight: '700' },
});

export default AdminDashboard;
