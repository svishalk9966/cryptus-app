import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    TextInput, ActivityIndicator, RefreshControl, Modal,
    Platform, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { notificationService } from '../../services/notificationService';

const STATUS_CONFIG = {
    Pending:  { color: '#F59E0B', bg: '#FEF3C7', icon: 'time-outline' },
    Approved: { color: '#22C55E', bg: '#DCFCE7', icon: 'checkmark-circle-outline' },
    Rejected: { color: '#EF4444', bg: '#FEF2F2', icon: 'close-circle-outline' },
};

export default function StudentAttendanceRequestScreen() {
    const { theme: T } = useTheme();
    const toast = useToast();

    const [courses, setCourses]     = useState([]);
    const [requests, setRequests]   = useState([]);
    const [summary, setSummary]     = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });
    const [loading, setLoading]     = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter]       = useState('All');
    const [showModal, setShowModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Form state
    const [selectedCourse, setSelectedCourse] = useState('');
    const [selectedDate, setSelectedDate]     = useState('');
    const [reason, setReason]                 = useState('');

    const fetchData = useCallback(async () => {
        try {
            const [cRes, rRes] = await Promise.all([
                api.get('/student/courses'),
                api.get('/attendance-requests/student'),
            ]);
            setCourses(cRes.data.data || []);
            setRequests(rRes.data.data?.requests || []);
            setSummary(rRes.data.data?.summary || {});
        } catch (e) {
            console.error('fetchData error:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, []);

    const handleSubmit = async () => {
        if (!selectedCourse) { toast.error('Please select a course'); return; }
        if (!selectedDate)   { toast.error('Please enter a date'); return; }

        // Validate date format (YYYY-MM-DD)
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(selectedDate)) { toast.error('Date format must be YYYY-MM-DD'); return; }

        const d = new Date(selectedDate);
        const today = new Date(); today.setHours(0,0,0,0);
        if (d > today) { toast.error('Cannot request for a future date'); return; }

        setSubmitting(true);
        try {
            await api.post('/attendance-requests', {
                courseId: selectedCourse,
                attendanceDate: selectedDate,
                reason,
            });
            toast.success('Request submitted!');
            notificationService.scheduleLocal('Request Sent', 'Your attendance request has been submitted for teacher review.');
            setShowModal(false);
            setSelectedCourse(''); setSelectedDate(''); setReason('');
            fetchData();
        } catch (e) {
            toast.error(e?.response?.data?.message || 'Submit failed');
        } finally {
            setSubmitting(false);
        }
    };

    const filteredRequests = filter === 'All'
        ? requests
        : requests.filter(r => r.status === filter);

    const FILTERS = ['All', 'Pending', 'Approved', 'Rejected'];

    return (
        <View style={[ss.container, { backgroundColor: T.bg }]}>
            {/* Header */}
            <View style={ss.header}>
                <Text style={[ss.title, { color: T.text }]}>Attendance Requests</Text>
                <TouchableOpacity style={ss.newBtn} onPress={() => setShowModal(true)}>
                    <Ionicons name="add" size={18} color="#FFF" />
                    <Text style={ss.newBtnTxt}>New</Text>
                </TouchableOpacity>
            </View>

            {/* Summary Cards */}
            <View style={ss.summaryRow}>
                {[
                    { label: 'Pending',  value: summary.pending,  color: '#F59E0B' },
                    { label: 'Approved', value: summary.approved, color: '#22C55E' },
                    { label: 'Rejected', value: summary.rejected, color: '#EF4444' },
                ].map(item => (
                    <View key={item.label} style={[ss.summaryCard, { backgroundColor: T.card, borderTopColor: item.color, borderColor: T.cardBorder }]}>
                        <Text style={[ss.summaryVal, { color: item.color }]}>{item.value ?? 0}</Text>
                        <Text style={[ss.summaryLbl, { color: T.textMuted }]}>{item.label}</Text>
                    </View>
                ))}
            </View>

            {/* Filter Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={ss.filterScroll} contentContainerStyle={ss.filterRow}>
                {FILTERS.map(f => (
                    <TouchableOpacity key={f} onPress={() => setFilter(f)}
                        style={[ss.chip, { backgroundColor: filter === f ? '#0277BD' : T.card, borderColor: T.cardBorder }]}>
                        <Text style={[ss.chipTxt, { color: filter === f ? '#FFF' : T.textMuted }]}>{f}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* Requests List */}
            {loading ? (
                <ActivityIndicator style={{ margin: 40 }} size="large" color="#0277BD" />
            ) : (
                <ScrollView
                    contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor="#0277BD" />}>

                    {filteredRequests.length === 0 ? (
                        <View style={ss.empty}>
                            <Ionicons name="clipboard-outline" size={52} color={T.textMuted} />
                            <Text style={[ss.emptyTxt, { color: T.textMuted }]}>No {filter !== 'All' ? filter.toLowerCase() : ''} requests</Text>
                            <TouchableOpacity style={[ss.emptyBtn, { backgroundColor: '#0277BD' }]} onPress={() => setShowModal(true)}>
                                <Text style={{ color: '#FFF', fontWeight: '700' }}>Submit New Request</Text>
                            </TouchableOpacity>
                        </View>
                    ) : filteredRequests.map(req => {
                        const cfg = STATUS_CONFIG[req.status] || STATUS_CONFIG.Pending;
                        return (
                            <View key={req._id} style={[ss.card, { backgroundColor: T.card, borderColor: T.cardBorder, borderLeftColor: cfg.color }]}>
                                <View style={ss.cardTop}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[ss.cardCourse, { color: T.text }]}>{req.courseId?.title || 'Course'}</Text>
                                        <Text style={[ss.cardSub, { color: T.textMuted }]}>
                                            {req.courseId?.subject || ''} · {new Date(req.attendanceDate).toLocaleDateString()}
                                        </Text>
                                    </View>
                                    <View style={[ss.badge, { backgroundColor: cfg.bg }]}>
                                        <Ionicons name={cfg.icon} size={12} color={cfg.color} />
                                        <Text style={[ss.badgeTxt, { color: cfg.color }]}>{req.status}</Text>
                                    </View>
                                </View>
                                {req.reason ? (
                                    <Text style={[ss.reason, { color: T.textMuted }]}>
                                        <Text style={{ fontWeight: '600' }}>Reason: </Text>{req.reason}
                                    </Text>
                                ) : null}
                                {req.teacherNote ? (
                                    <Text style={[ss.reason, { color: T.textMuted }]}>
                                        <Text style={{ fontWeight: '600' }}>Teacher note: </Text>{req.teacherNote}
                                    </Text>
                                ) : null}
                                <Text style={[ss.cardDate, { color: T.textMuted }]}>
                                    Submitted {new Date(req.createdAt).toLocaleDateString()}
                                    {req.teacherId?.name ? ` · To: ${req.teacherId.name}` : ''}
                                </Text>
                            </View>
                        );
                    })}
                </ScrollView>
            )}

            {/* Submit Modal */}
            <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
                <View style={ss.overlay}>
                    <View style={[ss.modal, { backgroundColor: T.card }]}>
                        <View style={ss.modalHeader}>
                            <Text style={[ss.modalTitle, { color: T.text }]}>New Attendance Request</Text>
                            <TouchableOpacity onPress={() => setShowModal(false)}>
                                <Ionicons name="close" size={24} color={T.textMuted} />
                            </TouchableOpacity>
                        </View>

                        <Text style={[ss.label, { color: T.textMuted }]}>Select Course *</Text>
                        <View style={[ss.pickerWrap, { backgroundColor: T.inputBg, borderColor: T.cardBorder }]}>
                            <select
                                value={selectedCourse}
                                onChange={e => setSelectedCourse(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '10px 12px',
                                    backgroundColor: T.inputBg,
                                    color: T.text,
                                    border: 'none',
                                    outline: 'none',
                                    fontSize: 14,
                                    cursor: 'pointer',
                                    appearance: 'auto',
                                }}>
                                <option value="" style={{ backgroundColor: T.inputBg, color: T.textMuted }}>-- Select a course --</option>
                                {courses.map(c => (
                                    <option key={c._id} value={c._id?.toString()} style={{ backgroundColor: T.inputBg, color: T.text }}>{c.title}</option>
                                ))}
                            </select>
                        </View>

                        <Text style={[ss.label, { color: T.textMuted }]}>Date (YYYY-MM-DD) *</Text>
                        <TextInput
                            style={[ss.input, { backgroundColor: T.inputBg, borderColor: T.cardBorder, color: T.text }]}
                            placeholder="e.g. 2025-06-15"
                            placeholderTextColor={T.textMuted}
                            value={selectedDate}
                            onChangeText={setSelectedDate}
                            keyboardType="numeric"
                            maxLength={10}
                        />

                        <Text style={[ss.label, { color: T.textMuted }]}>Reason (Optional)</Text>
                        <TextInput
                            style={[ss.input, ss.textArea, { backgroundColor: T.inputBg, borderColor: T.cardBorder, color: T.text }]}
                            placeholder="Explain why you missed the class..."
                            placeholderTextColor={T.textMuted}
                            value={reason}
                            onChangeText={setReason}
                            multiline
                            numberOfLines={3}
                            maxLength={500}
                        />

                        <TouchableOpacity style={[ss.submitBtn, { opacity: submitting ? 0.7 : 1 }]} onPress={handleSubmit} disabled={submitting}>
                            {submitting
                                ? <ActivityIndicator color="#FFF" />
                                : <Text style={ss.submitTxt}>Submit Request</Text>}
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const ss = StyleSheet.create({
    container:   { flex: 1 },
    header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, paddingBottom: 8, paddingTop: 20 },
    title:       { fontSize: 20, fontWeight: '800' },
    newBtn:      { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0277BD', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, gap: 4 },
    newBtnTxt:   { color: '#FFF', fontWeight: '700', fontSize: 13 },
    summaryRow:  { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginBottom: 8 },
    summaryCard: { flex: 1, borderRadius: 12, padding: 12, borderWidth: 1, borderTopWidth: 3, alignItems: 'center' },
    summaryVal:  { fontSize: 22, fontWeight: '800' },
    summaryLbl:  { fontSize: 11, fontWeight: '600', marginTop: 2 },
    filterScroll:{ maxHeight: 48 },
    filterRow:   { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
    chip:        { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
    chipTxt:     { fontSize: 13, fontWeight: '600' },
    card:        { borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderLeftWidth: 4 },
    cardTop:     { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
    cardCourse:  { fontSize: 15, fontWeight: '700' },
    cardSub:     { fontSize: 12, marginTop: 2 },
    badge:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, gap: 4 },
    badgeTxt:    { fontSize: 11, fontWeight: '700' },
    reason:      { fontSize: 13, marginTop: 4 },
    cardDate:    { fontSize: 11, marginTop: 6 },
    empty:       { alignItems: 'center', paddingVertical: 60, gap: 12 },
    emptyTxt:    { fontSize: 15 },
    emptyBtn:    { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
    overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    modal:       { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '85%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle:  { fontSize: 18, fontWeight: '800' },
    label:       { fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 12 },
    pickerWrap:  { borderWidth: 1, borderRadius: 10, overflow: 'hidden', marginBottom: 4 },
    input:       { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, marginBottom: 4 },
    textArea:    { height: 80, textAlignVertical: 'top', paddingTop: 10 },
    submitBtn:   { backgroundColor: '#0277BD', borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 16 },
    submitTxt:   { color: '#FFF', fontSize: 15, fontWeight: '800' },
});
