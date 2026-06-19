import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, RefreshControl, TextInput, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const STATUS_CYCLE = { none: 'present', present: 'absent', absent: 'none' };
const STATUS_CFG = {
    present: { color: '#22C55E', bg: '#DCFCE7', icon: 'checkmark-circle', label: 'Present' },
    absent:  { color: '#EF4444', bg: '#FEF2F2', icon: 'close-circle',    label: 'Absent' },
    none:    { color: '#94A3B8', bg: '#F1F5F9', icon: 'remove-circle-outline', label: 'Unmarked' },
};

export default function TeacherAttendanceHistoryScreen() {
    const { theme: T } = useTheme();
    const toast = useToast();

    const [courses, setCourses]       = useState([]);
    const [selectedCourse, setSelectedCourse] = useState('');
    const [selectedDate, setSelectedDate]     = useState(todayStr());
    const [historyData, setHistoryData]       = useState(null);
    const [monthData, setMonthData]           = useState(null);
    const [loading, setLoading]               = useState(false);
    const [savingId, setSavingId]             = useState(null);
    const [editMode, setEditMode]             = useState(false);
    const [editedAtt, setEditedAtt]           = useState({});
    const [nameFilter, setNameFilter]         = useState('');
    const [viewMode, setViewMode]             = useState('daily'); // 'daily' | 'monthly'
    const [monthYear, setMonthYear]           = useState(currentMonthYear());
    const [bulkSaving, setBulkSaving]         = useState(false);

    useEffect(() => {
        api.get('/teacher/my-courses').then(r => setCourses(r.data.data || [])).catch(() => {});
    }, []);

    const fetchDailyHistory = useCallback(async () => {
        if (!selectedCourse || !selectedDate) return;
        setLoading(true);
        try {
            const r = await api.get('/attendance/history', { params: { courseId: selectedCourse, date: selectedDate } });
            setHistoryData(r.data.data);
            // Initialize edit state
            const init = {};
            (r.data.data?.records || []).forEach(rec => {
                init[rec.studentID._id] = rec.status === 'approved' ? 'present' : rec.status === 'rejected' ? 'absent' : 'none';
            });
            (r.data.data?.unmarkedStudents || []).forEach(s => { init[s._id] = 'none'; });
            setEditedAtt(init);
        } catch (e) {
            toast.error(e?.response?.data?.message || 'Failed to load attendance');
        } finally {
            setLoading(false);
        }
    }, [selectedCourse, selectedDate]);

    const fetchMonthlyHistory = useCallback(async () => {
        if (!selectedCourse) return;
        setLoading(true);
        try {
            const [y, m] = monthYear.split('-');
            const r = await api.get('/attendance/monthly', { params: { courseId: selectedCourse, year: y, month: m } });
            setMonthData(r.data.data);
        } catch (e) {
            toast.error(e?.response?.data?.message || 'Failed to load monthly data');
        } finally {
            setLoading(false);
        }
    }, [selectedCourse, monthYear]);

    useEffect(() => {
        if (viewMode === 'daily') fetchDailyHistory();
        else fetchMonthlyHistory();
    }, [selectedCourse, selectedDate, viewMode, monthYear]);

    const toggleEdit = (studentId) => {
        if (!editMode) return;
        setEditedAtt(p => ({ ...p, [studentId]: STATUS_CYCLE[p[studentId] || 'none'] }));
    };

    const saveBulk = async () => {
        if (!selectedCourse || !selectedDate) return;
        setBulkSaving(true);
        try {
            const records = Object.entries(editedAtt)
                .filter(([, s]) => s !== 'none')
                .map(([studentId, status]) => ({ studentId, status }));
            await api.post('/teacher/attendance/bulk', { courseId: selectedCourse, records, date: selectedDate });
            toast.success(`Saved ${records.length} records`);
            setEditMode(false);
            fetchDailyHistory();
        } catch {
            toast.error('Bulk save failed');
        } finally {
            setBulkSaving(false);
        }
    };

    const changeDate = (days) => {
        const d = new Date(selectedDate);
        d.setDate(d.getDate() + days);
        const newDateStr = d.toISOString().split('T')[0];
        // Block future dates — can't view attendance history for dates not yet happened
        if (newDateStr > todayStr()) return;
        setSelectedDate(newDateStr);
    };

    // Combine records + unmarked students for the list
    const allStudents = historyData
        ? [
            ...(historyData.records || []).map(r => ({
                _id: r.studentID._id,
                name: r.studentID.name,
                email: r.studentID.email,
                status: r.status === 'approved' ? 'present' : r.status === 'rejected' ? 'absent' : 'none',
            })),
            ...(historyData.unmarkedStudents || []).map(s => ({
                _id: s._id, name: s.name, email: s.email, status: 'none',
            })),
          ]
        : [];

    const filtered = allStudents.filter(s =>
        !nameFilter || s.name.toLowerCase().includes(nameFilter.toLowerCase())
    );

    return (
        <View style={[ss.container, { backgroundColor: T.bg }]}>
            {/* Course Picker */}
            <View style={[ss.pickerWrap, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                <select
                    value={selectedCourse}
                    onChange={e => { setSelectedCourse(e.target.value); setHistoryData(null); setMonthData(null); }}
                    style={{
                        width: '100%',
                        padding: '10px 12px',
                        backgroundColor: T.card,
                        color: T.text,
                        border: 'none',
                        outline: 'none',
                        fontSize: 14,
                        cursor: 'pointer',
                        appearance: 'auto',
                    }}>
                    <option value="" style={{ backgroundColor: T.card, color: T.textMuted }}>-- Select Course --</option>
                    {courses.map(c => (
                        <option key={c._id} value={c._id} style={{ backgroundColor: T.card, color: T.text }}>{c.title}</option>
                    ))}
                </select>
            </View>

            {/* View Mode Toggle */}
            <View style={ss.toggleRow}>
                {['daily', 'monthly'].map(m => (
                    <TouchableOpacity key={m} onPress={() => setViewMode(m)}
                        style={[ss.toggleBtn, { backgroundColor: viewMode === m ? '#1565C0' : T.card, borderColor: T.cardBorder }]}>
                        <Ionicons name={m === 'daily' ? 'calendar-outline' : 'grid-outline'} size={14} color={viewMode === m ? '#FFF' : T.textMuted} />
                        <Text style={[ss.toggleTxt, { color: viewMode === m ? '#FFF' : T.textMuted }]}>
                            {m.charAt(0).toUpperCase() + m.slice(1)}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {viewMode === 'daily' ? (
                <>
                    {/* Date Nav */}
                    <View style={ss.dateRow}>
                        <TouchableOpacity style={[ss.arrowBtn, { backgroundColor: T.card, borderColor: T.cardBorder }]} onPress={() => changeDate(-1)}>
                            <Ionicons name="chevron-back" size={20} color="#1565C0" />
                        </TouchableOpacity>
                        <TextInput
                            style={[ss.dateInput, { backgroundColor: T.inputBg, borderColor: T.cardBorder, color: T.text }]}
                            value={selectedDate} onChangeText={setSelectedDate}
                            placeholder="YYYY-MM-DD" placeholderTextColor={T.textMuted}
                        />
                        <TouchableOpacity
                            style={[ss.arrowBtn, { backgroundColor: T.card, borderColor: T.cardBorder, opacity: selectedDate >= todayStr() ? 0.3 : 1 }]}
                            onPress={() => changeDate(1)}
                            disabled={selectedDate >= todayStr()}>
                            <Ionicons name="chevron-forward" size={20} color="#1565C0" />
                        </TouchableOpacity>
                    </View>

                    {/* Summary Bar */}
                    {historyData && (
                        <View style={ss.summaryRow}>
                            {[
                                { label: 'Present', icon: 'checkmark-circle', value: historyData.summary?.present, color: '#22C55E' },
                                { label: 'Absent',  icon: 'close-circle', value: historyData.summary?.absent,  color: '#EF4444' },
                                { label: 'Unmarked',icon: 'remove-circle-outline', value: (historyData.summary?.total || 0) - (historyData.summary?.present || 0) - (historyData.summary?.absent || 0), color: '#94A3B8' },
                                { label: 'Total',   icon: 'people', value: historyData.summary?.total,   color: '#1565C0' },
                            ].map(item => (
                                <View key={item.label} style={[ss.summaryCard, { backgroundColor: T.card, borderColor: T.cardBorder, borderTopColor: item.color }]}>
                                    <Ionicons name={item.icon} size={16} color={item.color} style={{ marginBottom: 4 }} />
                                    <Text style={[ss.summaryVal, { color: item.color }]}>{item.value ?? 0}</Text>
                                    <Text style={[ss.summaryLbl, { color: T.textMuted }]}>{item.label}</Text>
                                </View>
                            ))}
                        </View>
                    )}

                    {/* Search + Edit toggle */}
                    <View style={ss.toolRow}>
                        <View style={[ss.searchBox, { backgroundColor: T.inputBg, borderColor: T.cardBorder }]}>
                            <Ionicons name="search" size={14} color={T.textMuted} />
                            <TextInput style={[ss.searchInput, { color: T.text }]} placeholder="Search student..." placeholderTextColor={T.textMuted}
                                value={nameFilter} onChangeText={setNameFilter} />
                        </View>
                        <TouchableOpacity style={[ss.editBtn, { backgroundColor: editMode ? '#22C55E' : '#1565C0' }]}
                            onPress={() => { if (editMode) saveBulk(); else setEditMode(true); }}>
                            {bulkSaving ? <ActivityIndicator color="#FFF" size="small" /> :
                                <Text style={ss.editBtnTxt}>{editMode ? 'Save' : 'Edit'}</Text>}
                        </TouchableOpacity>
                        {editMode && (
                            <TouchableOpacity style={[ss.editBtn, { backgroundColor: T.card, borderWidth: 1, borderColor: T.cardBorder }]}
                                onPress={() => setEditMode(false)}>
                                <Text style={[ss.editBtnTxt, { color: T.text }]}>Cancel</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {loading ? (
                        <ActivityIndicator style={{ margin: 40 }} size="large" color="#1565C0" />
                    ) : !selectedCourse ? (
                        <View style={ss.empty}><Ionicons name="book-outline" size={48} color={T.textMuted} />
                            <Text style={[ss.emptyTxt, { color: T.textMuted }]}>Select a course to view attendance</Text></View>
                    ) : (
                        <FlatList
                            data={filtered}
                            keyExtractor={i => i._id}
                            contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
                            ListEmptyComponent={<View style={ss.empty}><Ionicons name="people-outline" size={48} color={T.textMuted} /><Text style={[ss.emptyTxt, { color: T.textMuted }]}>No students found</Text></View>}
                            renderItem={({ item }) => {
                                const s = editMode ? (editedAtt[item._id] || 'none') : item.status;
                                const cfg = STATUS_CFG[s];
                                return (
                                    <TouchableOpacity onPress={() => toggleEdit(item._id)} activeOpacity={editMode ? 0.7 : 1}
                                        style={[ss.studentCard, { backgroundColor: T.card, borderColor: T.cardBorder, borderLeftColor: cfg.color }]}>
                                        <View style={[ss.studentIcon, { backgroundColor: cfg.bg }]}>
                                            <Ionicons name="person" size={16} color={cfg.color} />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={[ss.studentName, { color: T.text }]}>{item.name}</Text>
                                            <Text style={[ss.studentEmail, { color: T.textMuted }]}>{item.email}</Text>
                                        </View>
                                        <View style={[ss.statusBadge, { backgroundColor: cfg.bg }]}>
                                            <Ionicons name={cfg.icon} size={14} color={cfg.color} />
                                            <Text style={[ss.statusTxt, { color: cfg.color }]}>{cfg.label}</Text>
                                        </View>
                                        {editMode && <Ionicons name="swap-horizontal-outline" size={14} color={T.textMuted} style={{ marginLeft: 6 }} />}
                                    </TouchableOpacity>
                                );
                            }}
                        />
                    )}
                </>
            ) : (
                // Monthly view
                <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
                    <View style={ss.monthNavRow}>
                        <TouchableOpacity onPress={() => changeMonth(-1)} style={[ss.arrowBtn, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                            <Ionicons name="chevron-back" size={20} color="#1565C0" />
                        </TouchableOpacity>
                        <TextInput
                            style={[ss.dateInput, { backgroundColor: T.inputBg, borderColor: T.cardBorder, color: T.text }]}
                            value={monthYear} onChangeText={setMonthYear}
                            placeholder="YYYY-MM" placeholderTextColor={T.textMuted}
                        />
                        <TouchableOpacity onPress={() => changeMonth(1)} style={[ss.arrowBtn, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                            <Ionicons name="chevron-forward" size={20} color="#1565C0" />
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <ActivityIndicator style={{ margin: 40 }} size="large" color="#1565C0" />
                    ) : !monthData ? (
                        <View style={ss.empty}><Ionicons name="calendar-outline" size={48} color={T.textMuted} />
                            <Text style={[ss.emptyTxt, { color: T.textMuted }]}>Select a course to view monthly data</Text></View>
                    ) : (
                        Object.entries(monthData.byDate || {}).length === 0 ? (
                            <View style={ss.empty}><Text style={[ss.emptyTxt, { color: T.textMuted }]}>No attendance data this month</Text></View>
                        ) : (
                            Object.entries(monthData.byDate).map(([date, data]) => (
                                <TouchableOpacity key={date}
                                    style={[ss.monthCard, { backgroundColor: T.card, borderColor: T.cardBorder }]}
                                    onPress={() => { setViewMode('daily'); setSelectedDate(date); }}>
                                    <Text style={[ss.monthDate, { color: T.text }]}>{new Date(date).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
                                    <View style={ss.monthStats}>
                                        <StatPill label="P" value={data.present} color="#22C55E" />
                                        <StatPill label="A" value={data.absent}  color="#EF4444" />
                                        {data.pending > 0 && <StatPill label="?" value={data.pending} color="#F59E0B" />}
                                    </View>
                                    <Ionicons name="chevron-forward" size={14} color={T.textMuted} />
                                </TouchableOpacity>
                            ))
                        )
                    )}
                </ScrollView>
            )}
        </View>
    );

    function changeMonth(dir) {
        const [y, m] = monthYear.split('-').map(Number);
        const d = new Date(y, m - 1 + dir, 1);
        setMonthYear(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
    }
}

const StatPill = ({ label, value, color }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
        <Text style={{ fontSize: 12, fontWeight: '600', color }}>{label}: {value}</Text>
    </View>
);

function todayStr() {
    return new Date().toISOString().split('T')[0];
}
function currentMonthYear() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
}

const ss = StyleSheet.create({
    container:   { flex: 1 },
    pickerWrap:  { borderWidth: 1, margin: 12, borderRadius: 12, overflow: 'hidden' },
    toggleRow:   { flexDirection: 'row', paddingHorizontal: 12, gap: 8, marginBottom: 8 },
    toggleBtn:   { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderRadius: 10, padding: 8 },
    toggleTxt:   { fontSize: 13, fontWeight: '600' },
    dateRow:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8, marginBottom: 8 },
    arrowBtn:    { width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
    dateInput:   { flex: 1, borderWidth: 1, borderRadius: 10, padding: 10, textAlign: 'center', fontWeight: '600' },
    summaryRow:  { flexDirection: 'row', marginHorizontal: 12, marginBottom: 8, gap: 8 },
    summaryCard: { flex: 1, alignItems: 'center', borderRadius: 12, borderWidth: 1, borderTopWidth: 3, paddingVertical: 10, paddingHorizontal: 4 },
    summaryVal:  { fontSize: 18, fontWeight: '800' },
    summaryLbl:  { fontSize: 10, fontWeight: '600', marginTop: 2 },
    toolRow:     { flexDirection: 'row', paddingHorizontal: 12, gap: 8, marginBottom: 8, alignItems: 'center' },
    searchBox:   { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, height: 38 },
    searchInput: { flex: 1, fontSize: 13 },
    editBtn:     { paddingHorizontal: 16, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    editBtnTxt:  { color: '#FFF', fontWeight: '700', fontSize: 13 },
    studentCard: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1, borderLeftWidth: 4 },
    studentIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    studentName: { fontSize: 14, fontWeight: '600' },
    studentEmail:{ fontSize: 11 },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
    statusTxt:   { fontSize: 11, fontWeight: '700' },
    empty:       { alignItems: 'center', paddingVertical: 60, gap: 12 },
    emptyTxt:    { fontSize: 14, textAlign: 'center' },
    monthNavRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    monthCard:   { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1 },
    monthDate:   { flex: 1, fontWeight: '600', fontSize: 14 },
    monthStats:  { flexDirection: 'row', gap: 12, marginRight: 8 },
});
