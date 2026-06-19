import React, { useEffect, useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    ActivityIndicator, RefreshControl,
} from 'react-native';
import api from '../../services/api';
import { showAlert, showConfirm } from '../../services/crossAlert';

const FILTER_TABS = ['pending', 'approved', 'rejected', 'all'];

const StatusColors = { pending: '#FF9800', approved: '#4CAF50', rejected: '#F44336' };

const AdminCourseRequests = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeFilter, setActiveFilter] = useState('pending');
    const [processingId, setProcessingId] = useState(null);

    const fetchRequests = useCallback(async () => {
        try {
            const status = activeFilter === 'all' ? '' : activeFilter;
            const res = await api.get(`/admin/requests${status ? `?status=${status}` : ''}`);
            setRequests(res.data.data || []);
        } catch (err) {
            console.error('fetchRequests error:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [activeFilter]);

    useEffect(() => { fetchRequests(); }, [fetchRequests]);

    const onRefresh = () => { setRefreshing(true); fetchRequests(); };

    const handleDecision = (id, status) => {
        const isApprove = status === 'approved';
        showConfirm(
            isApprove ? 'Approve Request' : 'Reject Request',
            `Are you sure you want to ${isApprove ? 'approve' : 'reject'} this request?`,
            async () => {
                setProcessingId(id);
                try {
                    await api.put(`/admin/requests/${id}`, { status });
                    showAlert('Success', `Request ${isApprove ? 'approved' : 'rejected'} successfully.`);
                    fetchRequests();
                } catch (err) {
                    console.error('handleDecision error:', err);
                    showAlert('Error', err?.response?.data?.message || 'Action failed. Please try again.');
                } finally {
                    setProcessingId(null);
                }
            },
            {
                confirmText: isApprove ? 'Approve' : 'Reject',
                destructive: !isApprove,
            }
        );
    };

    const renderItem = ({ item }) => {
        const isProcessing = processingId === item._id;
        return (
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <Text style={styles.courseName}>{item.course?.title || 'Unknown Course'}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: (StatusColors[item.status] || '#90A4AE') + '22' }]}>
                        <Text style={[styles.statusText, { color: StatusColors[item.status] || '#90A4AE' }]}>
                            {item.status?.toUpperCase()}
                        </Text>
                    </View>
                </View>

                {item.course?.subject ? <Text style={styles.meta}>📚 {item.course.subject}</Text> : null}
                <Text style={styles.meta}>👩‍🏫 Teacher: {item.teacher?.name} ({item.teacher?.email})</Text>
                <Text style={styles.meta}>📅 Submitted: {new Date(item.createdAt).toLocaleDateString()}</Text>
                {item.reviewedBy && (
                    <Text style={styles.meta}>✅ Reviewed by: {item.reviewedBy?.name}</Text>
                )}
                {item.message ? <Text style={styles.meta}>📝 {item.message}</Text> : null}

                {item.status === 'pending' && (
                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={[styles.actionBtn, styles.approveBtn, isProcessing && styles.btnDisabled]}
                            onPress={() => handleDecision(item._id, 'approved')}
                            disabled={isProcessing}
                        >
                            {isProcessing
                                ? <ActivityIndicator size="small" color="#FFF" />
                                : <Text style={styles.approveBtnText}>✓ Approve</Text>
                            }
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionBtn, styles.rejectBtn, isProcessing && styles.btnDisabled]}
                            onPress={() => handleDecision(item._id, 'rejected')}
                            disabled={isProcessing}
                        >
                            {isProcessing
                                ? <ActivityIndicator size="small" color="#F44336" />
                                : <Text style={styles.rejectBtnText}>✗ Reject</Text>
                            }
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* Filter tabs */}
            <View style={styles.tabRow}>
                {FILTER_TABS.map(f => (
                    <TouchableOpacity
                        key={f}
                        style={[styles.tab, activeFilter === f && styles.tabActive]}
                        onPress={() => { setActiveFilter(f); setLoading(true); }}
                    >
                        <Text style={[styles.tabText, activeFilter === f && styles.tabTextActive]}>
                            {f.charAt(0).toUpperCase() + f.slice(1)}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {loading ? (
                <ActivityIndicator size="large" color="#2196F3" style={styles.loader} />
            ) : (
                <FlatList
                    data={requests}
                    keyExtractor={i => i._id}
                    renderItem={renderItem}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <Text style={styles.emptyText}>No {activeFilter} requests</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8F9FA' },
    loader: { flex: 1, marginTop: 40 },
    tabRow: { flexDirection: 'row', backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#EEE' },
    tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
    tabActive: { borderBottomWidth: 2, borderBottomColor: '#2196F3' },
    tabText: { fontSize: 13, color: '#888' },
    tabTextActive: { color: '#2196F3', fontWeight: '700' },
    card: {
        backgroundColor: '#FFF', borderRadius: 14, padding: 16, marginBottom: 12,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
    },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
    courseName: { fontSize: 16, fontWeight: '700', color: '#1A237E', flex: 1, marginRight: 8 },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    statusText: { fontSize: 11, fontWeight: '700' },
    meta: { fontSize: 13, color: '#666', marginBottom: 4 },
    actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
    actionBtn: { flex: 1, paddingVertical: 11, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    btnDisabled: { opacity: 0.6 },
    approveBtn: { backgroundColor: '#4CAF50' },
    approveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
    rejectBtn: { backgroundColor: '#FFF', borderWidth: 1.5, borderColor: '#F44336' },
    rejectBtnText: { color: '#F44336', fontWeight: '700', fontSize: 14 },
    empty: { alignItems: 'center', marginTop: 60 },
    emptyText: { fontSize: 16, color: '#999' },
});

export default AdminCourseRequests;
