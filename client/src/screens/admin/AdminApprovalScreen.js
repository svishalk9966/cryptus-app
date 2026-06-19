import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    ActivityIndicator, RefreshControl,
} from 'react-native';
import { showAlert, showConfirm } from '../../services/crossAlert';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';

const TABS = [
    { key: 'pending',  label: 'Pending',  color: '#F97316' },
    { key: 'active',   label: 'Approved', color: '#22C55E' },
    { key: 'rejected', label: 'Rejected', color: '#EF4444' },
];

export default function AdminApprovalScreen() {
    const toast = useToast();
    const { theme: T } = useTheme();

    const [tab,        setTab]        = useState('pending');
    const [users,      setUsers]      = useState([]);
    const [loading,    setLoading]    = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [busy,       setBusy]       = useState(null);

    const fetchUsers = useCallback(async (currentTab) => {
        setLoading(true);
        try {
            const endpoint = currentTab === 'pending'
                ? '/admin/pending-users'
                : `/admin/users?status=${currentTab}`;
            const r = await api.get(endpoint);
            setUsers(r.data.data || []);
        } catch (e) {
            const msg = e?.response?.data?.message || 'Failed to load users. Check your connection.';
            console.error('fetchUsers error:', e?.response?.status, msg);
            setUsers([]);
            toast.error(msg);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers(tab);
    }, [tab]);

    const handleApprove = (user) => {
        showConfirm(
            'Approve User',
            `Approve "${user.name}" and grant them access?`,
            async () => {
                setBusy(user._id + '_approve');
                try {
                    await api.patch(`/admin/approve/${user._id}`);
                    toast.success(`${user.name} approved successfully!`);
                    setUsers(prev => prev.filter(u => u._id !== user._id));
                } catch (e) {
                    const msg = e?.response?.data?.message || 'Failed to approve user. Try again.';
                    console.error('approve error:', e?.response?.status, msg);
                    showAlert('Approval Failed', msg);
                } finally {
                    setBusy(null);
                }
            },
            { confirmText: 'Approve' }
        );
    };

    const handleReject = (user) => {
        showConfirm(
            'Reject User',
            `Reject "${user.name}"? They will not be able to log in.`,
            async () => {
                setBusy(user._id + '_reject');
                try {
                    await api.patch(`/admin/reject/${user._id}`);
                    toast.info(`${user.name} has been rejected.`);
                    setUsers(prev => prev.filter(u => u._id !== user._id));
                } catch (e) {
                    const msg = e?.response?.data?.message || 'Failed to reject user. Try again.';
                    console.error('reject error:', e?.response?.status, msg);
                    showAlert('Action Failed', msg);
                } finally {
                    setBusy(null);
                }
            },
            { confirmText: 'Reject', destructive: true }
        );
    };

    const activeTab = TABS.find(t => t.key === tab);

    return (
        <View style={[s.container, { backgroundColor: T.bg }]}>

            {/* Header */}
            <View style={s.header}>
                <Text style={s.title}>User Approvals</Text>
                <Text style={s.sub}>{users.length} user{users.length !== 1 ? 's' : ''}</Text>
            </View>

            {/* Tabs */}
            <View style={[s.tabs, { backgroundColor: T.card, borderBottomColor: T.divider }]}>
                {TABS.map(t => (
                    <TouchableOpacity
                        key={t.key}
                        style={[s.tab, tab === t.key && { borderBottomColor: t.color }]}
                        onPress={() => setTab(t.key)}
                    >
                        <Text style={[s.tabTxt, { color: tab === t.key ? t.color : T.textMuted }]}>
                            {t.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* List */}
            {loading ? (
                <ActivityIndicator style={{ marginTop: 60 }} size="large" color="#1A237E" />
            ) : (
                <FlatList
                    data={users}
                    keyExtractor={i => i._id}
                    contentContainerStyle={{ padding: 14 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => { setRefreshing(true); fetchUsers(tab); }}
                            tintColor="#1A237E"
                        />
                    }
                    ListEmptyComponent={
                        <View style={s.empty}>
                            <Ionicons
                                name={tab === 'pending' ? 'checkmark-done-circle-outline' : 'people-outline'}
                                size={60}
                                color={T.textMuted}
                            />
                            <Text style={[s.emptyTitle, { color: T.text }]}>
                                {tab === 'pending' ? 'All Clear!' : `No ${activeTab?.label} Users`}
                            </Text>
                            <Text style={[s.emptySub, { color: T.textMuted }]}>
                                {tab === 'pending'
                                    ? 'No pending registrations at this time.'
                                    : `No users with ${tab} status found.`}
                            </Text>
                        </View>
                    }
                    renderItem={({ item }) => {
                        const isApproving = busy === item._id + '_approve';
                        const isRejecting = busy === item._id + '_reject';
                        const isBusy      = isApproving || isRejecting;

                        return (
                            <View style={[s.card, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                                <View style={[s.avatar, { backgroundColor: item.role === 'Teacher' ? '#1565C0' : '#0277BD' }]}>
                                    <Ionicons
                                        name={item.role === 'Teacher' ? 'school' : 'person'}
                                        size={24}
                                        color="#FFF"
                                    />
                                </View>

                                <View style={{ flex: 1 }}>
                                    <Text style={[s.uname, { color: T.text }]}>{item.name}</Text>
                                    <Text style={[s.uemail, { color: T.textMuted }]}>{item.email}</Text>
                                    <View style={s.tagRow}>
                                        <View style={s.roleTag}>
                                            <Text style={s.roleTagTxt}>{item.role}</Text>
                                        </View>
                                        <Text style={[s.dateText, { color: T.textMuted }]}>
                                            {new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </Text>
                                    </View>
                                </View>

                                {tab === 'pending' && (
                                    <View style={s.actions}>
                                        <TouchableOpacity
                                            style={[s.actionBtn, { backgroundColor: '#DCFCE7' }, isBusy && s.disabledBtn]}
                                            onPress={() => handleApprove(item)}
                                            disabled={isBusy}
                                        >
                                            {isApproving
                                                ? <ActivityIndicator size="small" color="#16A34A" />
                                                : <Ionicons name="checkmark" size={20} color="#16A34A" />
                                            }
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[s.actionBtn, { backgroundColor: '#FEF2F2' }, isBusy && s.disabledBtn]}
                                            onPress={() => handleReject(item)}
                                            disabled={isBusy}
                                        >
                                            {isRejecting
                                                ? <ActivityIndicator size="small" color="#DC2626" />
                                                : <Ionicons name="close" size={20} color="#DC2626" />
                                            }
                                        </TouchableOpacity>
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

const s = StyleSheet.create({
    container:   { flex: 1 },
    header:      { backgroundColor: '#1A237E', paddingTop: 52, paddingBottom: 18, paddingHorizontal: 20 },
    title:       { fontSize: 22, fontWeight: '900', color: '#FFF' },
    sub:         { fontSize: 13, color: '#9FA8DA', marginTop: 3 },
    tabs:        { flexDirection: 'row', borderBottomWidth: 1 },
    tab:         { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
    tabTxt:      { fontSize: 13, fontWeight: '600' },
    card:        { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1 },
    avatar:      { width: 52, height: 52, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
    uname:       { fontSize: 15, fontWeight: '700', marginBottom: 2 },
    uemail:      { fontSize: 12, marginBottom: 6 },
    tagRow:      { flexDirection: 'row', alignItems: 'center', gap: 8 },
    roleTag:     { backgroundColor: '#1A237E18', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    roleTagTxt:  { fontSize: 10, fontWeight: '700', color: '#1A237E' },
    dateText:    { fontSize: 10 },
    actions:     { gap: 8 },
    actionBtn:   { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    disabledBtn: { opacity: 0.5 },
    empty:       { alignItems: 'center', paddingTop: 70, gap: 12, paddingHorizontal: 40 },
    emptyTitle:  { fontSize: 18, fontWeight: '800' },
    emptySub:    { fontSize: 13, textAlign: 'center', lineHeight: 20 },
});
