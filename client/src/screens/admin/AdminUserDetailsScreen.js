import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, TextInput, RefreshControl, Platform, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

// ─── helpers ────────────────────────────────────────────────────────────────
const fmt = dateStr => {
    if (!dateStr) return '—';
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch { return String(dateStr); }
};

const fmtDateTime = dateStr => {
    if (!dateStr) return '—';
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch { return String(dateStr); }
};

const pctColor = pct => {
    if (pct >= 75) return '#22C55E';
    if (pct >= 50) return '#F59E0B';
    return '#EF4444';
};

// ─── sub-components ──────────────────────────────────────────────────────────
const SectionHeader = ({ title, count, T }) => (
    <View style={[sec.header, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
        <Text style={[sec.title, { color: T.text }]}>{title}</Text>
        {count !== undefined && (
            <View style={sec.badge}><Text style={sec.badgeTxt}>{count}</Text></View>
        )}
    </View>
);

const FilterRow = ({ label, options, value, onChange, T }) => (
    <View style={fil.wrap}>
        <Text style={[fil.label, { color: T.textMuted }]}>{label}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={fil.chips}>
            {options.map(opt => (
                <TouchableOpacity key={opt.value}
                    style={[fil.chip, { backgroundColor: value === opt.value ? '#7C83FD' : T.card, borderColor: value === opt.value ? '#7C83FD' : T.cardBorder }]}
                    onPress={() => onChange(opt.value)} activeOpacity={0.8}>
                    <Text style={[fil.chipTxt, { color: value === opt.value ? '#FFF' : T.textSub }]}>{opt.label}</Text>
                </TouchableOpacity>
            ))}
        </ScrollView>
    </View>
);

const EmptyState = ({ message, T }) => (
    <View style={emp.wrap}>
        <Ionicons name="search-outline" size={36} color={T.textMuted} style={{ marginBottom: 8 }} />
        <Text style={[emp.txt, { color: T.textMuted }]}>{message}</Text>
    </View>
);

// ─── main screen ─────────────────────────────────────────────────────────────
const AdminUserDetailsScreen = () => {
    const { theme: T } = useTheme();
    const toast = useToast();

    const [data, setData]           = useState(null);
    const [loading, setLoading]     = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError]         = useState(null);
    const [activeTab, setActiveTab] = useState('teachers'); // 'teachers' | 'students'
    const [deletingId, setDeletingId] = useState(null);
    const [bulkDeleting, setBulkDeleting] = useState(false);

    // ── filters / search ──
    const [teacherSearch, setTeacherSearch] = useState('');
    const [studentSearch, setStudentSearch] = useState('');
    const [courseFilter, setCourseFilter]   = useState('all');
    const [dateFilter, setDateFilter]       = useState('all');

    const fetchData = useCallback(async () => {
        setError(null);
        try {
            const res = await api.get('/admin/user-details');
            setData(res.data.data);
        } catch (e) {
            setError(e?.response?.data?.message || 'Failed to load data. Please try again.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, []);

    const handleDeleteOrphan = useCallback((logId) => {
        const doDelete = async () => {
            setDeletingId(logId);
            try {
                await api.delete(`/admin/user-details/orphan-log/${logId}`);
                toast.success('Orphaned log deleted');
                await fetchData();
            } catch (e) {
                console.error('Delete orphan log failed:', e?.response?.status, e?.response?.data, e.message);
                toast.error(e?.response?.data?.message || 'Failed to delete log');
            } finally { setDeletingId(null); }
        };

        if (Platform.OS === 'web') {
            // Alert.alert does NOT work on web — use native browser confirm
            const confirmed = window.confirm(
                'Delete Orphaned Log\n\nThis class log belongs to a course that has been deleted. Remove it from the activity log?'
            );
            if (confirmed) doDelete();
        } else {
            Alert.alert(
                'Delete Orphaned Log',
                'This class log belongs to a course that has been deleted. Remove it from the activity log?',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: doDelete },
                ]
            );
        }
    }, [fetchData, toast]);

    const handleDeleteAllOrphans = useCallback((count) => {
        const doDeleteAll = async () => {
            setBulkDeleting(true);
            try {
                const res = await api.delete('/admin/user-details/orphan-logs');
                toast.success(res.data?.message || 'Orphaned logs deleted');
                await fetchData();
            } catch (e) {
                console.error('Bulk delete orphan logs failed:', e?.response?.status, e?.response?.data, e.message);
                toast.error(e?.response?.data?.message || 'Failed to delete logs');
            } finally { setBulkDeleting(false); }
        };

        if (Platform.OS === 'web') {
            // Alert.alert does NOT work on web — use native browser confirm
            const confirmed = window.confirm(
                `Clean Up Orphaned Logs\n\n${count} class log${count !== 1 ? 's' : ''} belong to deleted courses. Remove all of them?`
            );
            if (confirmed) doDeleteAll();
        } else {
            Alert.alert(
                'Clean Up Orphaned Logs',
                `${count} class log${count !== 1 ? 's' : ''} belong to deleted courses. Remove all of them?`,
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete All', style: 'destructive', onPress: doDeleteAll },
                ]
            );
        }
    }, [fetchData, toast]);

    // ── derived course list for filter ──
    const orphanCount = useMemo(() => {
        if (!data) return 0;
        return data.teacherLogs.filter(l => l.isOrphaned).length;
    }, [data]);

    const courseOptions = useMemo(() => {
        if (!data) return [{ label: 'All Courses', value: 'all' }];
        const set = new Set();
        data.teacherLogs.forEach(l => l.courseName && l.courseName !== 'Deleted Course' && set.add(l.courseName));
        data.studentOverview.forEach(s => s.courseName && set.add(s.courseName));
        const hasOrphans = data.teacherLogs.some(l => l.isOrphaned);
        const base = [{ label: 'All Courses', value: 'all' }, ...[...set].map(c => ({ label: c, value: c }))];
        if (hasOrphans) base.push({ label: 'Deleted Course', value: 'Deleted Course' });
        return base;
    }, [data]);

    const dateOptions = [
        { label: 'All Time', value: 'all' },
        { label: 'Today',    value: 'today' },
        { label: 'This Week',value: 'week' },
        { label: 'This Month', value: 'month' },
    ];

    const inDateRange = useCallback((dateStr, range) => {
        if (range === 'all' || !dateStr) return true;
        const d     = new Date(dateStr);
        const now   = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (range === 'today') {
            return d >= today;
        }
        if (range === 'week') {
            const weekAgo = new Date(today); weekAgo.setDate(today.getDate() - 7);
            return d >= weekAgo;
        }
        if (range === 'month') {
            const monthAgo = new Date(today); monthAgo.setMonth(today.getMonth() - 1);
            return d >= monthAgo;
        }
        return true;
    }, []);

    // ── filtered teacher logs ──
    const filteredTeacherLogs = useMemo(() => {
        if (!data) return [];
        return data.teacherLogs.filter(log => {
            const matchTeacher = !teacherSearch.trim() ||
                log.teacherName.toLowerCase().includes(teacherSearch.toLowerCase());
            const matchCourse = courseFilter === 'all' || log.courseName === courseFilter;
            const matchDate   = inDateRange(log.date, dateFilter);
            return matchTeacher && matchCourse && matchDate;
        });
    }, [data, teacherSearch, courseFilter, dateFilter, inDateRange]);

    // ── filtered student overview ──
    const filteredStudentOverview = useMemo(() => {
        if (!data) return [];
        return data.studentOverview.filter(row => {
            const matchStudent = !studentSearch.trim() ||
                row.studentName.toLowerCase().includes(studentSearch.toLowerCase()) ||
                row.studentEmail.toLowerCase().includes(studentSearch.toLowerCase());
            const matchCourse = courseFilter === 'all' || row.courseName === courseFilter;
            return matchStudent && matchCourse;
        });
    }, [data, studentSearch, courseFilter]);

    // ─────────────────────────────────────────────────────────────────────────
    if (loading) return (
        <View style={[ss.center, { backgroundColor: T.bg }]}>
            <ActivityIndicator size="large" color="#7C83FD" />
            <Text style={[ss.loadTxt, { color: T.textMuted }]}>Loading user details…</Text>
        </View>
    );

    if (error) return (
        <View style={[ss.center, { backgroundColor: T.bg }]}>
            <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
            <Text style={[ss.errTxt, { color: T.text }]}>{error}</Text>
            <TouchableOpacity style={ss.retryBtn} onPress={() => { setLoading(true); fetchData(); }}>
                <Text style={ss.retryTxt}>Retry</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={[ss.root, { backgroundColor: T.bg }]}>

            {/* ── Tab Bar ── */}
            <View style={[ss.tabBar, { backgroundColor: T.card, borderBottomColor: T.divider }]}>
                {[
                    { key: 'teachers', label: 'Teacher Logs', icon: 'school-outline' },
                    { key: 'students', label: 'Student Attendance', icon: 'people-outline' },
                ].map(tab => (
                    <TouchableOpacity key={tab.key}
                        style={[ss.tab, activeTab === tab.key && ss.tabActive]}
                        onPress={() => setActiveTab(tab.key)} activeOpacity={0.8}>
                        <Ionicons name={tab.icon} size={16} color={activeTab === tab.key ? '#7C83FD' : T.textMuted} />
                        <Text style={[ss.tabTxt, { color: activeTab === tab.key ? '#7C83FD' : T.textMuted }]}>
                            {tab.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingBottom: 32 }}
                refreshControl={<RefreshControl refreshing={refreshing}
                    onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor="#7C83FD" />}>

                {/* ── TEACHER LOGS TAB ── */}
                {activeTab === 'teachers' && (
                    <View>
                        {/* Search */}
                        <View style={[ss.searchWrap, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                            <Ionicons name="search-outline" size={18} color={T.textMuted} />
                            <TextInput
                                style={[ss.searchInput, { color: T.text }]}
                                placeholder="Search by teacher name…"
                                placeholderTextColor={T.textMuted}
                                value={teacherSearch}
                                onChangeText={setTeacherSearch}
                            />
                            {teacherSearch.length > 0 && (
                                <TouchableOpacity onPress={() => setTeacherSearch('')}>
                                    <Ionicons name="close-circle" size={18} color={T.textMuted} />
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Filters */}
                        <FilterRow label="Course" options={courseOptions} value={courseFilter} onChange={setCourseFilter} T={T} />
                        <FilterRow label="Date" options={dateOptions} value={dateFilter} onChange={setDateFilter} T={T} />

                        <SectionHeader title="Teacher Class Activity Log" count={filteredTeacherLogs.length} T={T} />

                        {orphanCount > 0 && (
                            <View style={[orph.banner, { backgroundColor: '#EF444415', borderColor: '#EF4444' }]}>
                                <Ionicons name="warning" size={18} color="#EF4444" />
                                <Text style={orph.bannerTxt}>
                                    {orphanCount} log{orphanCount !== 1 ? 's' : ''} belong to deleted course{orphanCount !== 1 ? 's' : ''}
                                </Text>
                                <TouchableOpacity
                                    style={orph.bannerBtn}
                                    disabled={bulkDeleting}
                                    onPress={() => handleDeleteAllOrphans(orphanCount)}>
                                    {bulkDeleting
                                        ? <ActivityIndicator size="small" color="#FFF" />
                                        : <Text style={orph.bannerBtnTxt}>Clean Up</Text>}
                                </TouchableOpacity>
                            </View>
                        )}

                        {filteredTeacherLogs.length === 0 ? (
                            <EmptyState message="No class logs found for the selected filters." T={T} />
                        ) : (
                            filteredTeacherLogs.map((log, idx) => (
                                <View key={log._id || idx}
                                    style={[
                                        ss.card,
                                        { backgroundColor: T.card, borderColor: log.isOrphaned ? '#EF4444' : T.cardBorder },
                                        log.isOrphaned && { borderStyle: 'dashed', borderWidth: 1.5 },
                                    ]}>
                                    {/* Orphaned warning strip */}
                                    {log.isOrphaned && (
                                        <View style={orph.tag}>
                                            <Ionicons name="warning-outline" size={12} color="#EF4444" />
                                            <Text style={orph.tagTxt}>Course Deleted — log no longer linked</Text>
                                        </View>
                                    )}

                                    {/* Teacher row */}
                                    <View style={ss.cardRow}>
                                        <View style={[ss.iconBadge, { backgroundColor: '#3B82F620' }]}>
                                            <Ionicons name="school" size={16} color="#3B82F6" />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={[ss.cardTitle, { color: T.text }]}>{log.teacherName}</Text>
                                            {log.teacherEmail ? (
                                                <Text style={[ss.cardSub, { color: T.textMuted }]}>{log.teacherEmail}</Text>
                                            ) : null}
                                        </View>
                                        <View style={[ss.dateBadge, { backgroundColor: '#1A237E30' }]}>
                                            <Text style={ss.dateTxt}>{fmt(log.date)}</Text>
                                        </View>
                                    </View>

                                    <View style={[ss.divider, { backgroundColor: T.divider }]} />

                                    {/* Course row */}
                                    <View style={ss.metaRow}>
                                        <Ionicons name="book-outline" size={14} color={log.isOrphaned ? '#EF4444' : '#F59E0B'} />
                                        <Text style={[ss.metaTxt, { color: log.isOrphaned ? '#EF4444' : T.textSub }]}>
                                            {log.courseName}{log.subject ? ` — ${log.subject}` : ''}
                                        </Text>
                                    </View>

                                    {/* Students present */}
                                    <View style={ss.metaRow}>
                                        <Ionicons name="people-outline" size={14} color="#22C55E" />
                                        <Text style={[ss.metaTxt, { color: T.textSub }]}>
                                            {log.studentsPresent != null
                                                ? `${log.studentsPresent} student${log.studentsPresent !== 1 ? 's' : ''} present`
                                                : 'Presence data unavailable'}
                                            {log.totalStudents != null
                                                ? <Text style={{ color: T.textMuted }}>{` / ${log.totalStudents} enrolled`}</Text>
                                                : null}
                                        </Text>
                                    </View>

                                    {/* Status + Created At */}
                                    <View style={ss.metaRow}>
                                        <Ionicons name="checkmark-circle-outline" size={14} color="#7C83FD" />
                                        <Text style={[ss.metaTxt, { color: T.textSub }]}>
                                            Status: <Text style={{ fontWeight: '700', color: '#22C55E', textTransform: 'capitalize' }}>{log.status || 'conducted'}</Text>
                                        </Text>
                                    </View>
                                    {log.createdAt ? (
                                        <View style={ss.metaRow}>
                                            <Ionicons name="time-outline" size={14} color="#9FA8DA" />
                                            <Text style={[ss.metaTxt, { color: T.textMuted }]}>
                                                Logged: {fmtDateTime(log.createdAt)}
                                            </Text>
                                        </View>
                                    ) : null}

                                    {/* Delete button for orphaned logs */}
                                    {log.isOrphaned && (
                                        <TouchableOpacity
                                            style={orph.deleteBtn}
                                            disabled={deletingId === log._id}
                                            onPress={() => handleDeleteOrphan(log._id)}>
                                            {deletingId === log._id
                                                ? <ActivityIndicator size="small" color="#EF4444" />
                                                : (
                                                    <>
                                                        <Ionicons name="trash-outline" size={14} color="#EF4444" />
                                                        <Text style={orph.deleteBtnTxt}>Delete Log</Text>
                                                    </>
                                                )}
                                        </TouchableOpacity>
                                    )}
                                </View>
                            ))
                        )}
                    </View>
                )}

                {/* ── STUDENT ATTENDANCE TAB ── */}
                {activeTab === 'students' && (
                    <View>
                        {/* Search */}
                        <View style={[ss.searchWrap, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                            <Ionicons name="search-outline" size={18} color={T.textMuted} />
                            <TextInput
                                style={[ss.searchInput, { color: T.text }]}
                                placeholder="Search by student name or email…"
                                placeholderTextColor={T.textMuted}
                                value={studentSearch}
                                onChangeText={setStudentSearch}
                            />
                            {studentSearch.length > 0 && (
                                <TouchableOpacity onPress={() => setStudentSearch('')}>
                                    <Ionicons name="close-circle" size={18} color={T.textMuted} />
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Course filter */}
                        <FilterRow label="Course" options={courseOptions} value={courseFilter} onChange={setCourseFilter} T={T} />

                        <SectionHeader title="Student Attendance Overview" count={filteredStudentOverview.length} T={T} />

                        {filteredStudentOverview.length === 0 ? (
                            <EmptyState message="No student records found for the selected filters." T={T} />
                        ) : (
                            filteredStudentOverview.map((row, idx) => {
                                const pc = row.percentage;
                                const col = pctColor(pc);
                                return (
                                    <View key={`${row.studentId}-${row.courseId}-${idx}`}
                                        style={[ss.card, { backgroundColor: T.card, borderColor: T.cardBorder, borderLeftColor: col, borderLeftWidth: 3 }]}>

                                        {/* Student name + email */}
                                        <View style={ss.cardRow}>
                                            <View style={[ss.iconBadge, { backgroundColor: '#22C55E20' }]}>
                                                <Ionicons name="person" size={16} color="#22C55E" />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={[ss.cardTitle, { color: T.text }]}>{row.studentName}</Text>
                                                {row.studentEmail ? (
                                                    <Text style={[ss.cardSub, { color: T.textMuted }]}>{row.studentEmail}</Text>
                                                ) : null}
                                            </View>
                                            {/* Percentage pill */}
                                            <View style={[ss.pctPill, { backgroundColor: col + '25', borderColor: col }]}>
                                                <Text style={[ss.pctTxt, { color: col }]}>{pc}%</Text>
                                            </View>
                                        </View>

                                        <View style={[ss.divider, { backgroundColor: T.divider }]} />

                                        {/* Course */}
                                        <View style={ss.metaRow}>
                                            <Ionicons name="book-outline" size={14} color="#F59E0B" />
                                            <Text style={[ss.metaTxt, { color: T.textSub }]}>
                                                {row.courseName}{row.subject ? ` — ${row.subject}` : ''}
                                            </Text>
                                        </View>

                                        {/* Stats row */}
                                        <View style={ss.statsRow}>
                                            <View style={ss.statBox}>
                                                <Text style={[ss.statNum, { color: T.text }]}>{row.totalConducted}</Text>
                                                <Text style={[ss.statLbl, { color: T.textMuted }]}>Classes Held</Text>
                                            </View>
                                            <View style={[ss.statSep, { backgroundColor: T.divider }]} />
                                            <View style={ss.statBox}>
                                                <Text style={[ss.statNum, { color: '#22C55E' }]}>{row.totalAttended}</Text>
                                                <Text style={[ss.statLbl, { color: T.textMuted }]}>Attended</Text>
                                            </View>
                                            <View style={[ss.statSep, { backgroundColor: T.divider }]} />
                                            <View style={ss.statBox}>
                                                <Text style={[ss.statNum, { color: col }]}>{pc}%</Text>
                                                <Text style={[ss.statLbl, { color: T.textMuted }]}>Attendance</Text>
                                            </View>
                                        </View>

                                        {/* Progress bar */}
                                        <View style={[ss.barTrack, { backgroundColor: T.divider }]}>
                                            <View style={[ss.barFill, { width: `${Math.min(pc, 100)}%`, backgroundColor: col }]} />
                                        </View>
                                    </View>
                                );
                            })
                        )}
                    </View>
                )}
            </ScrollView>
        </View>
    );
};

// ─── styles ──────────────────────────────────────────────────────────────────
const ss = StyleSheet.create({
    root:       { flex: 1 },
    center:     { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
    loadTxt:    { marginTop: 12, fontSize: 14 },
    errTxt:     { marginTop: 12, fontSize: 15, textAlign: 'center', lineHeight: 22 },
    retryBtn:   { marginTop: 18, backgroundColor: '#7C83FD', borderRadius: 12, paddingHorizontal: 28, paddingVertical: 12 },
    retryTxt:   { color: '#FFF', fontWeight: '700', fontSize: 14 },

    tabBar:     { flexDirection: 'row', borderBottomWidth: 1 },
    tab:        { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14 },
    tabActive:  { borderBottomWidth: 2, borderBottomColor: '#7C83FD' },
    tabTxt:     { fontSize: 13, fontWeight: '600' },

    searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: 12, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: Platform.OS === 'ios' ? 12 : 8 },
    searchInput:{ flex: 1, fontSize: 14, padding: 0 },

    card:       { marginHorizontal: 12, marginBottom: 10, borderRadius: 16, padding: 16, borderWidth: 1 },
    cardRow:    { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
    iconBadge:  { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    cardTitle:  { fontSize: 15, fontWeight: '700' },
    cardSub:    { fontSize: 12, marginTop: 1 },
    dateBadge:  { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    dateTxt:    { fontSize: 11, fontWeight: '600', color: '#9FA8DA' },
    divider:    { height: 1, marginBottom: 10 },
    metaRow:    { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 5 },
    metaTxt:    { fontSize: 13 },

    pctPill:    { borderRadius: 10, borderWidth: 1.5, paddingHorizontal: 10, paddingVertical: 3 },
    pctTxt:     { fontSize: 13, fontWeight: '800' },

    statsRow:   { flexDirection: 'row', alignItems: 'center', marginTop: 4, marginBottom: 10 },
    statBox:    { flex: 1, alignItems: 'center' },
    statSep:    { width: 1, height: 32 },
    statNum:    { fontSize: 18, fontWeight: '900' },
    statLbl:    { fontSize: 10, fontWeight: '500', marginTop: 2 },

    barTrack:   { height: 5, borderRadius: 4, overflow: 'hidden' },
    barFill:    { height: 5, borderRadius: 4 },
});

const sec = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 12, marginTop: 6, marginBottom: 8, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1 },
    title:  { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
    badge:  { backgroundColor: '#7C83FD', borderRadius: 10, minWidth: 22, height: 22, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 5 },
    badgeTxt: { color: '#FFF', fontSize: 11, fontWeight: '800' },
});

const fil = StyleSheet.create({
    wrap:  { marginHorizontal: 12, marginBottom: 4 },
    label: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 6 },
    chips: { gap: 8, paddingBottom: 4 },
    chip:  { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
    chipTxt: { fontSize: 12, fontWeight: '600' },
});

const emp = StyleSheet.create({
    wrap: { alignItems: 'center', paddingVertical: 48 },
    txt:  { fontSize: 14, textAlign: 'center' },
});

const orph = StyleSheet.create({
    banner:      { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginBottom: 10, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', paddingHorizontal: 12, paddingVertical: 10 },
    bannerTxt:   { flex: 1, fontSize: 12, fontWeight: '600', color: '#EF4444' },
    bannerBtn:   { backgroundColor: '#EF4444', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, minWidth: 76, alignItems: 'center' },
    bannerBtnTxt:{ color: '#FFF', fontSize: 12, fontWeight: '700' },
    tag:         { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#EF444415', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, marginBottom: 10, alignSelf: 'flex-start' },
    tagTxt:      { fontSize: 10, fontWeight: '700', color: '#EF4444' },
    deleteBtn:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderWidth: 1, borderColor: '#EF4444', borderRadius: 10, paddingVertical: 8, marginTop: 10 },
    deleteBtnTxt:{ fontSize: 12, fontWeight: '700', color: '#EF4444' },
});

export default AdminUserDetailsScreen;
