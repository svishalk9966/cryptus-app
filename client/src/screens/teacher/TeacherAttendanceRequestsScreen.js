import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, RefreshControl, TextInput, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const STATUS_CONFIG = {
    Pending:  { color: '#F59E0B', bg: '#FEF3C7', icon: 'time-outline' },
    Approved: { color: '#22C55E', bg: '#DCFCE7', icon: 'checkmark-circle' },
    Rejected: { color: '#EF4444', bg: '#FEF2F2', icon: 'close-circle' },
};

export default function TeacherAttendanceRequestsScreen() {
    const { theme: T } = useTheme();
    const toast = useToast();

    const [requests,    setRequests]    = useState([]);
    const [summary,     setSummary]     = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });
    const [loading,     setLoading]     = useState(true);
    const [refreshing,  setRefreshing]  = useState(false);
    const [filter,      setFilter]      = useState('Pending');
    const [processing,  setProcessing]  = useState(null); // request._id being actioned
    const [noteModal,   setNoteModal]   = useState(null); // { id, action }
    const [note,        setNote]        = useState('');
    const [error,       setError]       = useState(null);

    // ── Fetch all requests for this teacher ──────────────────────────
    const fetchData = useCallback(async (showLoader = false) => {
        if (showLoader) setLoading(true);
        setError(null);
        try {
            const r = await api.get('/attendance-requests/teacher');
            setRequests(r.data.data?.requests   || []);
            setSummary(r.data.data?.summary     || { pending: 0, approved: 0, rejected: 0, total: 0 });
        } catch (e) {
            const msg = e?.response?.data?.message || 'Failed to load requests. Pull down to retry.';
            setError(msg);
            console.error('TeacherAttendanceRequestsScreen fetchData error:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { fetchData(true); }, [fetchData]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchData();
    }, [fetchData]);

    // ── Approve / Reject ─────────────────────────────────────────────
    const handleAction = async (id, action, teacherNote = '') => {
        setProcessing(id);
        try {
            // Use PUT (matches both /attendance-requests/:id/approve and legacy routes)
            await api.put(`/attendance-requests/${id}/${action}`, { teacherNote });
            const label = action === 'approve' ? 'Approved' : 'Rejected';
            toast.success(`Request ${label}!`);
            // Refresh list so counts and statuses update
            fetchData();
        } catch (e) {
            const msg = e?.response?.data?.message || `Failed to ${action} request`;
            toast.error(msg);
        } finally {
            setProcessing(null);
            setNoteModal(null);
            setNote('');
        }
    };

    // ── Confirm before actioning ─────────────────────────────────────
    const openNoteModal = (id, action) => {
        setNote('');
        setNoteModal({ id, action });
    };

    // ── Filtered view ────────────────────────────────────────────────
    const filteredRequests = filter === 'All'
        ? requests
        : requests.filter(r => r.status === filter);

    const FILTERS = ['Pending', 'Approved', 'Rejected', 'All'];

    // ── Render ───────────────────────────────────────────────────────
    return (
        <View style={[ss.container, { backgroundColor: T.bg }]}>

            {/* Summary counts */}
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

            {/* Filter tabs */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ maxHeight: 48 }}
                contentContainerStyle={{ paddingHorizontal: 16, gap: 8, alignItems: 'center' }}>
                {FILTERS.map(f => (
                    <TouchableOpacity
                        key={f}
                        onPress={() => setFilter(f)}
                        style={[ss.chip, { backgroundColor: filter === f ? '#1565C0' : T.card, borderColor: T.cardBorder }]}>
                        <Text style={[ss.chipTxt, { color: filter === f ? '#FFF' : T.textMuted }]}>
                            {f}{f === 'Pending' && summary.pending ? ` (${summary.pending})` : ''}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* Body */}
            {loading ? (
                <View style={ss.centered}>
                    <ActivityIndicator size="large" color="#1565C0" />
                    <Text style={[ss.loadingTxt, { color: T.textMuted }]}>Loading requests…</Text>
                </View>
            ) : error ? (
                <View style={ss.centered}>
                    <Ionicons name="cloud-offline-outline" size={48} color="#EF4444" />
                    <Text style={[ss.errorTxt, { color: T.text }]}>{error}</Text>
                    <TouchableOpacity style={ss.retryBtn} onPress={() => fetchData(true)}>
                        <Text style={ss.retryTxt}>Retry</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <ScrollView
                    contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1565C0" />
                    }>

                    {/* Empty state */}
                    {filteredRequests.length === 0 ? (
                        <View style={ss.empty}>
                            <Ionicons name="clipboard-outline" size={52} color={T.textMuted} />
                            <Text style={[ss.emptyTxt, { color: T.textMuted }]}>
                                No {filter.toLowerCase()} requests
                            </Text>
                            {filter === 'Pending' && (
                                <Text style={[ss.emptySubtxt, { color: T.textMuted }]}>
                                    When students submit attendance requests, they'll appear here.
                                </Text>
                            )}
                        </View>
                    ) : filteredRequests.map(req => {
                        const cfg = STATUS_CONFIG[req.status] || STATUS_CONFIG.Pending;
                        const isProcessing = processing === req._id;

                        return (
                            <View
                                key={req._id}
                                style={[ss.card, { backgroundColor: T.card, borderColor: T.cardBorder, borderLeftColor: cfg.color }]}>

                                {/* Student info row */}
                                <View style={ss.cardTop}>
                                    <View style={[ss.avatar, { backgroundColor: cfg.color + '20' }]}>
                                        <Ionicons name="person" size={20} color={cfg.color} />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[ss.studentName, { color: T.text }]}>
                                            {req.studentId?.name || 'Unknown Student'}
                                        </Text>
                                        <Text style={[ss.studentEmail, { color: T.textMuted }]}>
                                            {req.studentId?.email || ''}
                                        </Text>
                                    </View>
                                    <View style={[ss.badge, { backgroundColor: cfg.bg }]}>
                                        <Ionicons name={cfg.icon} size={12} color={cfg.color} />
                                        <Text style={[ss.badgeTxt, { color: cfg.color }]}>{req.status}</Text>
                                    </View>
                                </View>

                                {/* Details row */}
                                <View style={[ss.detailRow, { borderTopColor: T.divider }]}>
                                    <DetailItem
                                        icon="book-outline"
                                        label="Course"
                                        value={req.courseId?.title || '—'}
                                        color={T} />
                                    <DetailItem
                                        icon="calendar-outline"
                                        label="Requested Date"
                                        value={req.attendanceDate
                                            ? new Date(req.attendanceDate).toLocaleDateString('en-GB', {
                                                day: '2-digit', month: 'short', year: 'numeric'
                                              })
                                            : '—'}
                                        color={T} />
                                </View>

                                {/* Reason */}
                                {!!req.reason && (
                                    <Text style={[ss.reason, { color: T.textMuted, borderTopColor: T.divider }]}>
                                        <Text style={{ fontWeight: '700', color: T.text }}>Reason: </Text>
                                        {req.reason}
                                    </Text>
                                )}

                                {/* Teacher note (after action) */}
                                {!!req.teacherNote && (
                                    <Text style={[ss.reason, { color: T.textMuted }]}>
                                        <Text style={{ fontWeight: '700', color: T.text }}>Your note: </Text>
                                        {req.teacherNote}
                                    </Text>
                                )}

                                {/* Action buttons — only for Pending */}
                                {req.status === 'Pending' && (
                                    <View style={ss.actionRow}>
                                        <TouchableOpacity
                                            style={[ss.rejectBtn, { opacity: isProcessing ? 0.5 : 1 }]}
                                            onPress={() => openNoteModal(req._id, 'reject')}
                                            disabled={!!isProcessing}>
                                            {isProcessing
                                                ? <ActivityIndicator color="#EF4444" size="small" />
                                                : <>
                                                    <Ionicons name="close" size={15} color="#EF4444" />
                                                    <Text style={ss.rejectTxt}>Reject</Text>
                                                  </>
                                            }
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={[ss.approveBtn, { opacity: isProcessing ? 0.5 : 1 }]}
                                            onPress={() => openNoteModal(req._id, 'approve')}
                                            disabled={!!isProcessing}>
                                            {isProcessing
                                                ? <ActivityIndicator color="#FFF" size="small" />
                                                : <>
                                                    <Ionicons name="checkmark" size={15} color="#FFF" />
                                                    <Text style={ss.approveTxt}>Approve</Text>
                                                  </>
                                            }
                                        </TouchableOpacity>
                                    </View>
                                )}

                                {/* Submission timestamp */}
                                <Text style={[ss.submittedDate, { color: T.textMuted }]}>
                                    Submitted {new Date(req.createdAt).toLocaleDateString('en-GB', {
                                        day: '2-digit', month: 'short', year: 'numeric',
                                    })}
                                    {req.approvedAt || req.rejectedAt
                                        ? `  ·  ${req.status} ${new Date(req.approvedAt || req.rejectedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}`
                                        : ''}
                                </Text>
                            </View>
                        );
                    })}
                </ScrollView>
            )}

            {/* Note / Confirm Modal */}
            <Modal
                visible={!!noteModal}
                transparent
                animationType="fade"
                onRequestClose={() => { setNoteModal(null); setNote(''); }}>
                <View style={ss.overlay}>
                    <View style={[ss.noteModal, { backgroundColor: T.card }]}>
                        <View style={ss.modalHeader}>
                            <Ionicons
                                name={noteModal?.action === 'approve' ? 'checkmark-circle' : 'close-circle'}
                                size={28}
                                color={noteModal?.action === 'approve' ? '#22C55E' : '#EF4444'}
                            />
                            <Text style={[ss.noteTitle, { color: T.text }]}>
                                {noteModal?.action === 'approve' ? 'Approve Request' : 'Reject Request'}
                            </Text>
                        </View>

                        <Text style={[ss.modalDesc, { color: T.textMuted }]}>
                            {noteModal?.action === 'approve'
                                ? 'This will mark the student as Present for the selected date.'
                                : 'This will reject the request. The student will remain Absent.'}
                        </Text>

                        <Text style={[ss.noteLabel, { color: T.textMuted }]}>Note for student (optional)</Text>
                        <TextInput
                            style={[ss.noteInput, { backgroundColor: T.inputBg, borderColor: T.cardBorder, color: T.text }]}
                            placeholder="e.g. Medical certificate received"
                            placeholderTextColor={T.textMuted}
                            value={note}
                            onChangeText={setNote}
                            multiline
                            maxLength={300}
                        />

                        <View style={ss.modalBtns}>
                            <TouchableOpacity
                                style={[ss.cancelBtn, { borderColor: T.cardBorder }]}
                                onPress={() => { setNoteModal(null); setNote(''); }}>
                                <Text style={[ss.cancelTxt, { color: T.text }]}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[ss.confirmBtn, {
                                    backgroundColor: noteModal?.action === 'approve' ? '#22C55E' : '#EF4444',
                                }]}
                                onPress={() => handleAction(noteModal.id, noteModal.action, note)}>
                                <Text style={ss.confirmTxt}>
                                    {noteModal?.action === 'approve' ? 'Approve' : 'Reject'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

// ── Detail Item ──────────────────────────────────────────────────────
const DetailItem = ({ icon, label, value, color: T }) => (
    <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name={icon} size={12} color={T.textMuted} />
            <Text style={{ fontSize: 11, color: T.textMuted }}>{label}</Text>
        </View>
        <Text style={{ fontSize: 13, fontWeight: '600', color: T.text }}>{value}</Text>
    </View>
);

// ── Styles ───────────────────────────────────────────────────────────
const ss = StyleSheet.create({
    container:    { flex: 1 },
    summaryRow:   { flexDirection: 'row', padding: 16, paddingBottom: 8, gap: 10 },
    summaryCard:  { flex: 1, borderRadius: 12, padding: 10, borderWidth: 1, borderTopWidth: 3, alignItems: 'center' },
    summaryVal:   { fontSize: 20, fontWeight: '800' },
    summaryLbl:   { fontSize: 11, fontWeight: '600', marginTop: 2 },
    chip:         { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
    chipTxt:      { fontSize: 13, fontWeight: '600' },
    centered:     { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
    loadingTxt:   { fontSize: 14, marginTop: 8 },
    errorTxt:     { fontSize: 14, textAlign: 'center', lineHeight: 20 },
    retryBtn:     { backgroundColor: '#1565C0', paddingHorizontal: 24, paddingVertical: 10, borderRadius: 20 },
    retryTxt:     { color: '#FFF', fontWeight: '700' },
    empty:        { alignItems: 'center', paddingVertical: 60, gap: 10 },
    emptyTxt:     { fontSize: 15, fontWeight: '600' },
    emptySubtxt:  { fontSize: 13, textAlign: 'center', lineHeight: 18, maxWidth: 260 },
    card:         { borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderLeftWidth: 4 },
    cardTop:      { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
    avatar:       { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    studentName:  { fontSize: 14, fontWeight: '700' },
    studentEmail: { fontSize: 12 },
    badge:        { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, gap: 3 },
    badgeTxt:     { fontSize: 11, fontWeight: '700' },
    detailRow:    { flexDirection: 'row', gap: 16, paddingTop: 10, borderTopWidth: 1 },
    reason:       { fontSize: 13, marginTop: 8, paddingTop: 8, borderTopWidth: 1, lineHeight: 18 },
    actionRow:    { flexDirection: 'row', gap: 10, marginTop: 12 },
    rejectBtn:    { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1.5, borderColor: '#EF4444', borderRadius: 10, padding: 10 },
    rejectTxt:    { color: '#EF4444', fontWeight: '700', fontSize: 13 },
    approveBtn:   { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: '#22C55E', borderRadius: 10, padding: 10 },
    approveTxt:   { color: '#FFF', fontWeight: '700', fontSize: 13 },
    submittedDate:{ fontSize: 11, marginTop: 8 },
    overlay:      { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    noteModal:    { width: '100%', borderRadius: 20, padding: 20 },
    modalHeader:  { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
    noteTitle:    { fontSize: 17, fontWeight: '800' },
    modalDesc:    { fontSize: 13, lineHeight: 18, marginBottom: 14 },
    noteLabel:    { fontSize: 12, marginBottom: 6 },
    noteInput:    { borderWidth: 1, borderRadius: 10, padding: 12, height: 80, textAlignVertical: 'top', fontSize: 14 },
    modalBtns:    { flexDirection: 'row', gap: 10, marginTop: 16 },
    cancelBtn:    { flex: 1, alignItems: 'center', borderRadius: 10, padding: 12, borderWidth: 1 },
    cancelTxt:    { fontWeight: '600', fontSize: 14 },
    confirmBtn:   { flex: 2, alignItems: 'center', borderRadius: 10, padding: 12 },
    confirmTxt:   { color: '#FFF', fontWeight: '700', fontSize: 14 },
});
