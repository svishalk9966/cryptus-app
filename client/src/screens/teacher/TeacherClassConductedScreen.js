import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';

function todayStr() {
    // IMPORTANT: use LOCAL date parts, not toISOString() (UTC) — otherwise in timezones
    // ahead of UTC (e.g. IST) "today" can appear to be yesterday for part of the day.
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

// Generate dates from courseStart to today (not future)
function getCourseDates(startDate, endDate) {
    if (!startDate) return [];
    const today = todayStr();
    const end = endDate && endDate < today ? endDate : today; // cap at today
    const dates = [];
    const cur = new Date(startDate + 'T00:00:00');
    const endD = new Date(end + 'T00:00:00');
    while (cur <= endD) {
        const y = cur.getFullYear();
        const m = String(cur.getMonth() + 1).padStart(2, '0');
        const day = String(cur.getDate()).padStart(2, '0');
        dates.push(`${y}-${m}-${day}`);
        cur.setDate(cur.getDate() + 1);
    }
    return dates.reverse(); // newest first
}

const STATUS_CFG = {
    scheduled: { color: '#B45309', bg: '#FDE68A', icon: 'time-outline',     label: 'Scheduled'  },
    conducted: { color: '#15803D', bg: '#BBF7D0', icon: 'checkmark-circle', label: 'Conducted'  },
    cancelled: { color: '#B91C1C', bg: '#FECACA', icon: 'close-circle',     label: 'Cancelled'  },
    missed:    { color: '#6B7280', bg: '#E5E7EB', icon: 'alert-circle',     label: 'Missed'     },
};

export default function TeacherClassConductedScreen() {
    const { theme: T } = useTheme();
    const toast = useToast();

    const [courses,    setCourses]    = useState([]);
    const [total,      setTotal]      = useState(0);
    const [loading,    setLoading]    = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [expanded,   setExpanded]   = useState(null);
    const [schedules,  setSchedules]  = useState({});
    const [saving,     setSaving]     = useState(null);

    const fetchData = useCallback(async () => {
        try {
            const r = await api.get('/teacher/classes/conducted');
            setCourses(r.data.data?.courses || []);
            setTotal(r.data.data?.totalClasses || 0);
        } catch (e) { console.error(e); }
        finally { setLoading(false); setRefreshing(false); }
    }, []);

    useEffect(() => { fetchData(); }, []);

    // Re-fetch and clear cached per-course schedules whenever the screen regains focus.
    // This ensures that if a day has rolled over (e.g. 19th -> 20th) while the app was
    // backgrounded, the new date appears immediately without needing app restart.
    useFocusEffect(
        useCallback(() => {
            fetchData();
            setSchedules({});
            setExpanded(null);
        }, [fetchData])
    );

    const loadSchedule = useCallback(async (courseId) => {
        try {
            const r = await api.get(`/teacher/classes/${courseId}/schedule`);
            const map = {};
            (r.data.data?.schedules || []).forEach(s => { map[s.date] = s.status; });
            setSchedules(prev => ({ ...prev, [courseId]: map }));
        } catch (e) { console.error(e); }
    }, []);

    const handleExpand = (courseId) => {
        if (expanded === courseId) { setExpanded(null); return; }
        setExpanded(courseId);
        if (!schedules[courseId]) loadSchedule(courseId);
    };

    const cycleStatus = (cur) => {
        // Only conducted <-> cancelled toggle is allowed, and only for today
        if (cur === 'conducted') return 'cancelled';
        return 'conducted';
    };

    const handleDayTap = async (courseId, date) => {
        if (date !== todayStr()) {
            toast.error('Only today\'s class can be marked. Past classes are locked.');
            return;
        }
        const current = schedules[courseId]?.[date] || 'scheduled';
        const next = cycleStatus(current);
        setSaving(`${courseId}_${date}`);
        try {
            await api.post('/teacher/classes/mark-day', { courseId, date, status: next });
            setSchedules(prev => ({ ...prev, [courseId]: { ...prev[courseId], [date]: next } }));
            toast.success(`${date} → ${STATUS_CFG[next].label}`);
            fetchData();
        } catch (e) {
            toast.error(e?.response?.data?.message || 'Failed to update');
        } finally { setSaving(null); }
    };

    const courseColors = ['#3B82F6','#22C55E','#F59E0B','#A855F7','#EF4444'];
    // Recomputed on every render (component re-renders on focus/refresh), so date rollover
    // (e.g. 19th -> 20th) is picked up automatically without needing an app restart.
    const today = todayStr();

    return (
        <View style={[ss.c, { backgroundColor: T.bg }]}>
            <View style={ss.header}>
                <Text style={ss.title}>Total Class Attendance</Text>
                <View style={ss.totalBadge}>
                    <Ionicons name="school-outline" size={16} color="#FFF" />
                    <Text style={ss.totalTxt}>{total} Classes Conducted</Text>
                </View>
                <View style={ss.legend}>
                    {Object.entries(STATUS_CFG).map(([k, v]) => (
                        <View key={k} style={ss.legendItem}>
                            <Ionicons name={v.icon} size={13} color={v.color} />
                            <Text style={[ss.legendTxt, { color: '#FFF' }]}>{v.label}</Text>
                        </View>
                    ))}
                </View>
            </View>

            {loading ? <ActivityIndicator style={{ margin: 40 }} size="large" color="#1565C0" /> : (
                <FlatList
                    data={courses}
                    keyExtractor={i => i._id.toString()}
                    contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor="#1565C0" />}
                    ListEmptyComponent={
                        <View style={ss.empty}>
                            <Ionicons name="calendar-outline" size={48} color={T.textMuted} />
                            <Text style={[ss.emptyTxt, { color: T.textMuted }]}>No courses assigned yet</Text>
                        </View>
                    }
                    renderItem={({ item, index }) => {
                        const color = courseColors[index % courseColors.length];
                        const isOpen = expanded === item._id.toString();
                        const attRate = (item.totalPresent + item.totalAbsent) > 0
                            ? Math.round((item.totalPresent / (item.totalPresent + item.totalAbsent)) * 100) : 0;
                        const rateColor = attRate >= 75 ? '#22C55E' : attRate >= 50 ? '#F59E0B' : '#EF4444';
                        const courseSchedule = schedules[item._id.toString()] || {};
                        const courseDates = getCourseDates(item.startDate, item.endDate);

                        return (
                            <View style={[ss.card, { backgroundColor: T.card, borderColor: T.cardBorder, borderLeftColor: color }]}>
                                {/* Header */}
                                <TouchableOpacity style={ss.cardHeader} onPress={() => handleExpand(item._id.toString())} activeOpacity={0.8}>
                                    <View style={[ss.iconBox, { backgroundColor: color + '18' }]}>
                                        <Ionicons name="book" size={20} color={color} />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[ss.courseTitle, { color: T.text }]}>{item.title}</Text>
                                        <Text style={[ss.courseSub, { color: T.textMuted }]}>
                                            {item.subject} · {item.studentCount} students
                                        </Text>
                                        {item.startDate && (
                                            <Text style={[ss.courseRange, { color: T.textMuted }]}>
                                                {item.startDate} → {item.endDate || 'ongoing'}
                                            </Text>
                                        )}
                                    </View>
                                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                                        <View style={[ss.classBadge, { backgroundColor: color + '18' }]}>
                                            <Text style={[ss.classBadgeTxt, { color }]}>{item.classesConducted} classes</Text>
                                        </View>
                                        <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} color={T.textMuted} />
                                    </View>
                                </TouchableOpacity>

                                {/* Stats */}
                                <View style={[ss.statsRow, { borderTopColor: T.cardBorder }]}>
                                    {[
                                        { icon: 'checkmark-circle', val: item.totalPresent, lbl: 'Present', c: '#22C55E' },
                                        { icon: 'close-circle',     val: item.totalAbsent,  lbl: 'Absent',  c: '#EF4444' },
                                        { icon: 'bar-chart',        val: `${attRate}%`,     lbl: 'Rate',    c: rateColor },
                                    ].map(s => (
                                        <View key={s.lbl} style={ss.statItem}>
                                            <Ionicons name={s.icon} size={14} color={s.c} />
                                            <Text style={[ss.statVal, { color: s.c }]}>{s.val}</Text>
                                            <Text style={[ss.statLbl, { color: T.textMuted }]}>{s.lbl}</Text>
                                        </View>
                                    ))}
                                </View>

                                {/* Expanded dates */}
                                {isOpen && (
                                    <View style={[ss.datesBox, { borderTopColor: T.cardBorder }]}>
                                        <Text style={[ss.datesTitle, { color: T.textMuted }]}>
                                            TAP A DAY TO CHANGE STATUS
                                        </Text>
                                        {courseDates.length === 0 ? (
                                            <Text style={[ss.noDatesTxt, { color: T.textMuted }]}>
                                                No dates — check course start/end date in Admin panel
                                            </Text>
                                        ) : (
                                            courseDates.map(d => {
                                                const status = courseSchedule[d] || (d < today ? 'missed' : 'scheduled');
                                                const cfg = STATUS_CFG[status] || STATUS_CFG.scheduled;
                                                const isToday = d === today;
                                                const isPast = d < today;
                                                const isSaving = saving === `${item._id}_${d}`;
                                                return (
                                                    <TouchableOpacity
                                                        key={d}
                                                        style={[ss.dayRow, { backgroundColor: cfg.bg, borderColor: cfg.color, opacity: isPast ? 0.7 : 1 }]}
                                                        onPress={() => handleDayTap(item._id.toString(), d)}
                                                        activeOpacity={isToday ? 0.75 : 1}
                                                        disabled={isSaving || isPast}>
                                                        <View style={ss.dayLeft}>
                                                            {isToday && (
                                                                <View style={ss.todayBadge}>
                                                                    <Text style={ss.todayTxt}>TODAY</Text>
                                                                </View>
                                                            )}
                                                            {isPast && (
                                                                <Ionicons name="lock-closed" size={12} color={cfg.color} style={{ marginRight: 2 }} />
                                                            )}
                                                            <Text style={[ss.dayDate, { color: cfg.color, fontWeight: isToday ? '800' : '600' }]}>
                                                                {new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: '2-digit' })}
                                                            </Text>
                                                        </View>
                                                        {isSaving ? (
                                                            <ActivityIndicator size="small" color={cfg.color} />
                                                        ) : (
                                                            <View style={[ss.statusPill, { backgroundColor: cfg.color }]}>
                                                                <Ionicons name={cfg.icon} size={13} color="#FFF" />
                                                                <Text style={ss.statusPillTxt}>{cfg.label}</Text>
                                                            </View>
                                                        )}
                                                    </TouchableOpacity>
                                                );
                                            })
                                        )}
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
    header:  { backgroundColor: '#1565C0', paddingTop: 52, paddingBottom: 16, paddingHorizontal: 20 },
    title:   { fontSize: 22, fontWeight: '900', color: '#FFF', marginBottom: 8 },
    totalBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginBottom: 10 },
    totalTxt:   { color: '#FFF', fontWeight: '700', fontSize: 13 },
    legend:  { flexDirection: 'row', gap: 14 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    legendTxt:  { fontSize: 11, fontWeight: '600' },
    card:    { borderRadius: 16, marginBottom: 12, borderWidth: 1, borderLeftWidth: 4, overflow: 'hidden' },
    cardHeader: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
    iconBox: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    courseTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
    courseSub:   { fontSize: 11 },
    courseRange: { fontSize: 10, marginTop: 2 },
    classBadge:  { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    classBadgeTxt: { fontSize: 11, fontWeight: '700' },
    statsRow:  { flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1 },
    statItem:  { flex: 1, alignItems: 'center', gap: 2 },
    statVal:   { fontSize: 16, fontWeight: '800' },
    statLbl:   { fontSize: 10, fontWeight: '600' },
    datesBox:  { borderTopWidth: 1, padding: 12, gap: 6 },
    datesTitle:{ fontSize: 10, fontWeight: '700', letterSpacing: 1, marginBottom: 6 },
    noDatesTxt:{ fontSize: 13, textAlign: 'center', paddingVertical: 10 },
    dayRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1 },
    dayLeft:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
    todayBadge:{ backgroundColor: '#1565C0', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    todayTxt:  { color: '#FFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
    dayDate:   { fontSize: 13 },
    statusPill:{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
    statusPillTxt: { color: '#FFF', fontSize: 11, fontWeight: '700' },
    empty:   { alignItems: 'center', paddingTop: 60, gap: 12 },
    emptyTxt:{ fontSize: 14, textAlign: 'center' },
});
