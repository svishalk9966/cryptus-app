import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    TextInput, ActivityIndicator, RefreshControl,
    Modal, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import { showAlert, showConfirm } from '../../services/crossAlert';

const INIT = { name: '', email: '', password: '', role: 'Student', status: 'active' };

export default function AdminUserList() {
    const { theme: T } = useTheme();

    const [users,      setUsers]      = useState([]);
    const [loading,    setLoading]    = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search,     setSearch]     = useState('');
    const [roleF,      setRoleF]      = useState('all');
    const [statusF,    setStatusF]    = useState('all');
    const [modal,      setModal]      = useState(false);
    const [form,       setForm]       = useState(INIT);
    const [editId,     setEditId]     = useState(null);
    const [saving,     setSaving]     = useState(false);
    const [formError,  setFormError]  = useState('');

    const F = (key, val) => { setForm(p => ({ ...p, [key]: val })); setFormError(''); };

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const q = new URLSearchParams();
            if (roleF   !== 'all') q.append('role',   roleF);
            if (statusF !== 'all') q.append('status', statusF);
            const r = await api.get(`/admin/users?${q}`);
            setUsers(r.data.data || []);
        } catch (e) {
            console.log('fetchUsers error:', e?.response?.data || e.message);
            setUsers([]);
        } finally { setLoading(false); setRefreshing(false); }
    }, [roleF, statusF]);

    useEffect(() => { fetchUsers(); }, [fetchUsers]);

    const filtered = users.filter(u =>
        u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase())
    );

    const openAdd  = () => { setForm(INIT); setEditId(null); setFormError(''); setModal(true); };
    const openEdit = (u) => {
        setForm({ name: u.name, email: u.email, password: '', role: u.role, status: u.status });
        setEditId(u._id); setFormError(''); setModal(true);
    };
    const closeModal = () => { setModal(false); setForm(INIT); setEditId(null); setFormError(''); };

    const save = async () => {
        if (!form.name.trim())   { setFormError('Full name required');            return; }
        if (!form.email.trim())  { setFormError('Email address required');        return; }
        if (!editId && !form.password) { setFormError('Password required');      return; }
        if (form.password && form.password.length < 6) {
            setFormError('Password must be at least 6 characters'); return;
        }

        setSaving(true);
        setFormError('');
        try {
            if (editId) {
                const body = {
                    name:   form.name.trim(),
                    email:  form.email.trim(),
                    role:   form.role,
                    status: form.status,
                };
                if (form.password) body.password = form.password;
                const r = await api.patch(`/admin/users/${editId}`, body);
                setUsers(p => p.map(u => u._id === editId ? r.data.data : u));
                closeModal();
                showAlert('Success', 'User updated successfully!');
            } else {
                const r = await api.post('/admin/users', {
                    name:     form.name.trim(),
                    email:    form.email.trim(),
                    password: form.password,
                    role:     form.role,
                    status:   form.status,
                });
                setUsers(p => [r.data.data, ...p]);
                closeModal();
                showAlert('Success', `User "${form.name}" created!\nThey can now login with:\nEmail: ${form.email}\nPassword: (as set)`);
            }
        } catch (e) {
            const msg = e?.response?.data?.message || e.message || 'Something went wrong. Try again.';
            console.log('save error:', msg, e?.response?.status);
            setFormError(msg);
        } finally {
            setSaving(false);
        }
    };

    const delUser = (u) => showConfirm(
        'Delete User',
        `Delete "${u.name}"? This action cannot be undone.`,
        async () => {
            try {
                await api.delete(`/admin/users/${u._id}`);
                setUsers(p => p.filter(x => x._id !== u._id));
                showAlert('Deleted', `${u.name} has been removed.`);
            } catch (e) {
                showAlert('Error', e?.response?.data?.message || 'Delete failed');
            }
        },
        { confirmText: 'Delete', destructive: true }
    );

    const toggleEnable = async (u) => {
        try {
            const r = await api.patch(`/admin/toggle-enabled/${u._id}`);
            setUsers(p => p.map(x => x._id === u._id ? { ...x, isEnabled: r.data.data.isEnabled } : x));
        } catch (e) {
            showAlert('Error', e?.response?.data?.message || 'Action failed');
        }
    };

    const sc = { active: '#22C55E', pending: '#F97316', rejected: '#EF4444' };

    return (
        <View style={[s.container, { backgroundColor: T.bg }]}>

            {/* Header */}
            <View style={s.header}>
                <View>
                    <Text style={s.headerTitle}>Manage Users</Text>
                    <Text style={s.headerSub}>{filtered.length} user{filtered.length !== 1 ? 's' : ''}</Text>
                </View>
                <TouchableOpacity style={s.addBtn} onPress={openAdd}>
                    <Ionicons name="person-add-outline" size={18} color="#FFF" />
                    <Text style={s.addBtnTxt}>Add User</Text>
                </TouchableOpacity>
            </View>

            {/* Search */}
            <View style={[s.searchBar, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                <Ionicons name="search-outline" size={18} color={T.textMuted} />
                <TextInput
                    style={[s.searchInput, { color: T.text }]}
                    placeholder="Search name or email..."
                    placeholderTextColor={T.textMuted}
                    value={search}
                    onChangeText={setSearch}
                />
                {!!search && (
                    <TouchableOpacity onPress={() => setSearch('')}>
                        <Ionicons name="close-circle" size={18} color={T.textMuted} />
                    </TouchableOpacity>
                )}
            </View>

            {/* Filter Chips — FIX: alignItems:'center' added in chipRow */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.chipRow}
            >
                {['all', 'Student', 'Teacher'].map(r => (
                    <TouchableOpacity key={r}
                        style={[s.chip, roleF === r && { backgroundColor: '#1A237E' }]}
                        onPress={() => setRoleF(r)}>
                        <Text style={[s.chipTxt, { color: roleF === r ? '#FFF' : T.textSub }]}>
                            {r === 'all' ? 'All Roles' : r}
                        </Text>
                    </TouchableOpacity>
                ))}
                <View style={s.chipDivider} />
                {['all', 'active', 'pending', 'rejected'].map(st => (
                    <TouchableOpacity key={st}
                        style={[s.chip, statusF === st && { backgroundColor: '#1A237E' }]}
                        onPress={() => setStatusF(st)}>
                        <Text style={[s.chipTxt, { color: statusF === st ? '#FFF' : T.textSub }]}>
                            {st === 'all' ? 'All' : st}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* List */}
            {loading ? (
                <ActivityIndicator style={{ margin: 40 }} size="large" color="#1A237E" />
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={i => i._id}
                    contentContainerStyle={{ padding: 14 }}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchUsers(); }} />
                    }
                    ListEmptyComponent={
                        <View style={s.empty}>
                            <Ionicons name="people-outline" size={54} color={T.textMuted} />
                            <Text style={[s.emptyTitle, { color: T.text }]}>No Users Found</Text>
                            <Text style={[s.emptySub, { color: T.textMuted }]}>
                                Tap "Add User" to create a new student or teacher
                            </Text>
                        </View>
                    }
                    renderItem={({ item }) => (
                        <View style={[s.card, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                            <View style={[s.avatar, { backgroundColor: item.role === 'Teacher' ? '#1565C0' : '#0277BD' }]}>
                                <Ionicons name={item.role === 'Teacher' ? 'school' : 'person'} size={22} color="#FFF" />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={[s.uname, { color: T.text }]}>{item.name}</Text>
                                <Text style={[s.uemail, { color: T.textMuted }]}>{item.email}</Text>
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 5 }}>
                                    <Tag text={item.role}   color="#1A237E" />
                                    <Tag text={item.status} color={sc[item.status] || '#94A3B8'} />
                                    {!item.isEnabled && <Tag text="Disabled" color="#EF4444" />}
                                </View>
                            </View>
                            <View style={{ gap: 8 }}>
                                <TouchableOpacity style={[s.iconBtn, { backgroundColor: '#EFF6FF' }]} onPress={() => openEdit(item)}>
                                    <Ionicons name="create-outline" size={18} color="#3B82F6" />
                                </TouchableOpacity>
                                <TouchableOpacity style={[s.iconBtn, { backgroundColor: item.isEnabled ? '#FEF3C7' : '#F0FDF4' }]} onPress={() => toggleEnable(item)}>
                                    <Ionicons name={item.isEnabled ? 'ban-outline' : 'checkmark-circle-outline'} size={18} color={item.isEnabled ? '#D97706' : '#22C55E'} />
                                </TouchableOpacity>
                                <TouchableOpacity style={[s.iconBtn, { backgroundColor: '#FEF2F2' }]} onPress={() => delUser(item)}>
                                    <Ionicons name="trash-outline" size={18} color="#EF4444" />
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                />
            )}

            {/* Add / Edit Modal */}
            <Modal visible={modal} transparent animationType="slide" onRequestClose={closeModal}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                    <View style={s.overlay}>
                        <View style={[s.sheet, { backgroundColor: T.card }]}>

                            <View style={s.sheetHead}>
                                <Text style={[s.sheetTitle, { color: T.text }]}>
                                    {editId ? '✏️  Edit User' : '➕  Add New User'}
                                </Text>
                                <TouchableOpacity onPress={closeModal}>
                                    <Ionicons name="close-circle" size={26} color={T.textMuted} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

                                {!!formError && (
                                    <View style={s.errorBox}>
                                        <Ionicons name="warning" size={18} color="#DC2626" />
                                        <Text style={s.errorTxt}>{formError}</Text>
                                    </View>
                                )}

                                <Text style={[s.label, { color: T.textSub }]}>Full Name *</Text>
                                <TextInput
                                    style={[s.input, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                                    placeholder="e.g. Rahul Sharma"
                                    placeholderTextColor={T.textMuted}
                                    value={form.name}
                                    onChangeText={v => F('name', v)}
                                    autoCapitalize="words"
                                />

                                <Text style={[s.label, { color: T.textSub }]}>Email Address *</Text>
                                <TextInput
                                    style={[s.input, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                                    placeholder="e.g. rahul@school.com"
                                    placeholderTextColor={T.textMuted}
                                    value={form.email}
                                    onChangeText={v => F('email', v)}
                                    autoCapitalize="none"
                                    keyboardType="email-address"
                                />

                                <Text style={[s.label, { color: T.textSub }]}>
                                    {editId ? 'New Password (blank = no change)' : 'Password *'}
                                </Text>
                                <TextInput
                                    style={[s.input, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                                    placeholder={editId ? 'Leave blank to keep current' : 'Min. 6 characters'}
                                    placeholderTextColor={T.textMuted}
                                    value={form.password}
                                    onChangeText={v => F('password', v)}
                                    secureTextEntry
                                    autoCapitalize="none"
                                />

                                <Text style={[s.label, { color: T.textSub }]}>Role *</Text>
                                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                                    {[
                                        { key: 'Student', icon: 'person-outline' },
                                        { key: 'Teacher', icon: 'school-outline' },
                                    ].map(r => (
                                        <TouchableOpacity key={r.key}
                                            style={[s.optBtn, {
                                                flex: 1,
                                                borderColor:     form.role === r.key ? '#1A237E' : T.cardBorder,
                                                backgroundColor: form.role === r.key ? '#1A237E15' : T.inputBg,
                                            }]}
                                            onPress={() => F('role', r.key)}>
                                            <Ionicons name={r.icon} size={20} color={form.role === r.key ? '#1A237E' : T.textMuted} />
                                            <Text style={[s.optTxt, { color: form.role === r.key ? '#1A237E' : T.textMuted }]}>
                                                {r.key}
                                            </Text>
                                            {form.role === r.key && <Ionicons name="checkmark-circle" size={16} color="#1A237E" />}
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <Text style={[s.label, { color: T.textSub }]}>Account Status</Text>
                                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
                                    {[
                                        { key: 'active',   color: '#22C55E', label: '✅ Active'   },
                                        { key: 'pending',  color: '#F97316', label: '⏳ Pending'  },
                                        { key: 'rejected', color: '#EF4444', label: '❌ Rejected' },
                                    ].map(st => (
                                        <TouchableOpacity key={st.key}
                                            style={[s.optBtn, {
                                                flex: 1,
                                                borderColor:     form.status === st.key ? st.color : T.cardBorder,
                                                backgroundColor: form.status === st.key ? st.color + '18' : T.inputBg,
                                            }]}
                                            onPress={() => F('status', st.key)}>
                                            <Text style={[{ fontSize: 11, fontWeight: '700' }, { color: form.status === st.key ? st.color : T.textMuted }]}>
                                                {st.label}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <TouchableOpacity
                                    style={[s.saveBtn, saving && { opacity: 0.7 }]}
                                    onPress={save}
                                    disabled={saving}>
                                    {saving ? (
                                        <ActivityIndicator color="#FFF" size="small" />
                                    ) : (
                                        <>
                                            <Ionicons name={editId ? 'save-outline' : 'person-add-outline'} size={18} color="#FFF" />
                                            <Text style={s.saveBtnTxt}>
                                                {editId ? 'Save Changes' : 'Create User'}
                                            </Text>
                                        </>
                                    )}
                                </TouchableOpacity>

                            </ScrollView>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const Tag = ({ text, color }) => (
    <View style={{ backgroundColor: color + '18', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
        <Text style={{ fontSize: 10, fontWeight: '700', color }}>{text}</Text>
    </View>
);

const s = StyleSheet.create({
    container:   { flex: 1 },
    header:      { backgroundColor: '#1A237E', paddingTop: 52, paddingBottom: 18, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    headerTitle: { fontSize: 22, fontWeight: '900', color: '#FFF' },
    headerSub:   { fontSize: 13, color: '#9FA8DA', marginTop: 3 },
    addBtn:      { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 },
    addBtnTxt:   { color: '#FFF', fontWeight: '700', fontSize: 14 },
    searchBar:   { flexDirection: 'row', alignItems: 'center', gap: 10, margin: 14, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, borderWidth: 1 },
    searchInput: { flex: 1, fontSize: 15 },
    chipRow:     { paddingHorizontal: 14, paddingVertical: 10, gap: 8, flexDirection: 'row', alignItems: 'center' },
    chip:        { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, backgroundColor: '#E2E8F0' },
    chipTxt:     { fontSize: 12, fontWeight: '600' },
    chipDivider: { width: 1, height: 20, backgroundColor: '#CBD5E1', marginHorizontal: 4 },
    card:        { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1 },
    avatar:      { width: 50, height: 50, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    uname:       { fontSize: 15, fontWeight: '700', marginBottom: 2 },
    uemail:      { fontSize: 12 },
    iconBtn:     { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    empty:       { alignItems: 'center', paddingTop: 60, gap: 10 },
    emptyTitle:  { fontSize: 18, fontWeight: '700' },
    emptySub:    { fontSize: 13, textAlign: 'center', lineHeight: 20, maxWidth: 260 },
    overlay:     { flex: 1, backgroundColor: '#00000088', justifyContent: 'flex-end' },
    sheet:       { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 24, paddingBottom: 44, maxHeight: '93%' },
    sheetHead:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    sheetTitle:  { fontSize: 20, fontWeight: '900' },
    errorBox:    { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF2F2', borderRadius: 12, padding: 14, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: '#EF4444' },
    errorTxt:    { flex: 1, color: '#DC2626', fontSize: 13, fontWeight: '600', lineHeight: 18 },
    label:       { fontSize: 13, fontWeight: '600', marginBottom: 7, marginTop: 2 },
    input:       { borderRadius: 13, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, borderWidth: 1.5, marginBottom: 14 },
    optBtn:      { borderRadius: 13, paddingVertical: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, flexDirection: 'row', gap: 6 },
    optTxt:      { fontSize: 14, fontWeight: '700' },
    saveBtn:     { backgroundColor: '#1A237E', borderRadius: 14, paddingVertical: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, marginTop: 4 },
    saveBtnTxt:  { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
