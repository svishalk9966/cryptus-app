import React, { useEffect, useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    ActivityIndicator, Modal, TextInput,
    ScrollView, RefreshControl, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import { showAlert, showConfirm } from '../../services/crossAlert';

const COURSE_INIT = { title: '', description: '', subject: '', startDate: '', endDate: '', durationType: '', durationValue: '', totalClasses: '', attendanceRequirementPercentage: '75' };

export default function AdminCourseList() {
    const { theme: T } = useTheme();

    const [courses,    setCourses]    = useState([]);
    const [teachers,   setTeachers]   = useState([]);
    const [students,   setStudents]   = useState([]);
    const [loading,    setLoading]    = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [saving,     setSaving]     = useState(false);

    // Course modal
    const [courseModal,  setCourseModal]  = useState(false);
    const [courseForm,   setCourseForm]   = useState(COURSE_INIT);
    const [editCourseId, setEditCourseId] = useState(null);
    const [courseError,  setCourseError]  = useState('');

    // Teacher assign modal
    const [teacherModal,     setTeacherModal]     = useState(false);
    const [selectedCourseId, setSelectedCourseId] = useState(null);
    const [selectedTeacher,  setSelectedTeacher]  = useState('');

    // Student enroll modal
    const [studentModal,  setStudentModal]  = useState(false);
    const [selectedStudent, setSelectedStudent] = useState('');

    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const [cRes, tRes, sRes] = await Promise.all([
                api.get('/admin/courses'),
                api.get('/admin/users?role=Teacher'),
                api.get('/admin/users?role=Student'),
            ]);
            setCourses(cRes.data.data || []);
            setTeachers(tRes.data.data || []);
            setStudents(sRes.data.data || []);

            // Set defaults for selects
            if (tRes.data.data?.length) setSelectedTeacher(tRes.data.data[0]._id);
            if (sRes.data.data?.length) setSelectedStudent(sRes.data.data[0]._id);
        } catch (e) {
            console.error('fetchAll error:', e?.response?.data || e.message);
            showAlert('Error', 'Failed to load data. Check your connection.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    // ── Course CRUD ────────────────────────────────────────────────
    const openAddCourse = () => {
        setCourseForm(COURSE_INIT);
        setEditCourseId(null);
        setCourseError('');
        setCourseModal(true);
    };

    const openEditCourse = (course) => {
        setCourseForm({
            title:       course.title       || '',
            description: course.description || '',
            subject:     course.subject     || '',
            startDate:   course.startDate ? course.startDate.split('T')[0] : '',
            endDate:     course.endDate ? course.endDate.split('T')[0] : '',
            durationType: course.durationType || '',
            durationValue: course.durationValue != null ? String(course.durationValue) : '',
            totalClasses: course.totalClasses != null ? String(course.totalClasses) : '',
            attendanceRequirementPercentage: course.attendanceRequirementPercentage != null ? String(course.attendanceRequirementPercentage) : '75',
        });
        setEditCourseId(course._id);
        setCourseError('');
        setCourseModal(true);
    };

    const saveCourse = async () => {
        if (!courseForm.title.trim()) {
            setCourseError('Course title is required.');
            return;
        }
        setSaving(true);
        setCourseError('');
        try {
            if (editCourseId) {
                const r = await api.patch(`/admin/courses/${editCourseId}`, courseForm);
                setCourses(prev => prev.map(c => c._id === editCourseId ? r.data.data : c));
                showAlert('Success', 'Course updated successfully!');
            } else {
                const r = await api.post('/admin/courses', courseForm);
                setCourses(prev => [r.data.data, ...prev]);
                showAlert('Success', `Course "${courseForm.title}" created!`);
            }
            setCourseModal(false);
        } catch (e) {
            const msg = e?.response?.data?.message || 'Failed to save course.';
            console.error('saveCourse error:', msg);
            setCourseError(msg);
        } finally {
            setSaving(false);
        }
    };

    const deleteCourse = (course) => {
        showConfirm(
            'Delete Course',
            `Delete "${course.title}"? This action cannot be undone.`,
            async () => {
                try {
                    await api.delete(`/admin/courses/${course._id}`);
                    setCourses(prev => prev.filter(c => c._id !== course._id));
                    showAlert('Deleted', `"${course.title}" has been removed.`);
                } catch (e) {
                    const msg = e?.response?.data?.message || 'Failed to delete course.';
                    console.error('deleteCourse error:', msg);
                    showAlert('Delete Failed', msg);
                }
            },
            { confirmText: 'Delete', destructive: true }
        );
    };

    // ── Assign Teacher ─────────────────────────────────────────────
    const openTeacherModal = (courseId) => {
        setSelectedCourseId(courseId);
        if (teachers.length) setSelectedTeacher(teachers[0]._id);
        setTeacherModal(true);
    };

    const assignTeacher = async () => {
        if (!selectedTeacher) {
            showAlert('Error', 'Please select a teacher.');
            return;
        }
        setSaving(true);
        try {
            await api.patch('/admin/assign-teacher', {
                courseId:  selectedCourseId,
                teacherId: selectedTeacher,
            });
            showAlert('Success', 'Teacher assigned successfully!');
            setTeacherModal(false);
            fetchAll();
        } catch (e) {
            const msg = e?.response?.data?.message || 'Failed to assign teacher.';
            showAlert('Error', msg);
        } finally {
            setSaving(false);
        }
    };

    // ── Enroll Student ─────────────────────────────────────────────
    const openStudentModal = (courseId) => {
        setSelectedCourseId(courseId);
        if (students.length) setSelectedStudent(students[0]._id);
        setStudentModal(true);
    };

    const enrollStudent = async () => {
        if (!selectedStudent) {
            showAlert('Error', 'Please select a student.');
            return;
        }
        setSaving(true);
        try {
            await api.post('/admin/enroll', {
                courseId:  selectedCourseId,
                studentId: selectedStudent,
            });
            showAlert('Success', 'Student enrolled successfully!');
            setStudentModal(false);
            fetchAll();
        } catch (e) {
            const msg = e?.response?.data?.message || 'Failed to enroll student.';
            showAlert('Error', msg);
        } finally {
            setSaving(false);
        }
    };

    const CF = (key, val) => { setCourseForm(p => ({ ...p, [key]: val })); setCourseError(''); };

    return (
        <View style={[s.container, { backgroundColor: T.bg }]}>

            {/* Header */}
            <View style={s.header}>
                <View>
                    <Text style={s.headerTitle}>Courses</Text>
                    <Text style={s.headerSub}>{courses.length} course{courses.length !== 1 ? 's' : ''}</Text>
                </View>
                <TouchableOpacity style={s.addBtn} onPress={openAddCourse}>
                    <Ionicons name="add-circle-outline" size={18} color="#FFF" />
                    <Text style={s.addBtnTxt}>Add Course</Text>
                </TouchableOpacity>
            </View>

            {/* Course List */}
            {loading ? (
                <ActivityIndicator style={{ marginTop: 60 }} size="large" color="#1A237E" />
            ) : (
                <FlatList
                    data={courses}
                    keyExtractor={i => i._id}
                    contentContainerStyle={{ padding: 14, paddingBottom: 30 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => { setRefreshing(true); fetchAll(); }}
                            tintColor="#1A237E"
                        />
                    }
                    ListEmptyComponent={
                        <View style={s.empty}>
                            <Ionicons name="book-outline" size={60} color={T.textMuted} />
                            <Text style={[s.emptyTitle, { color: T.text }]}>No Courses Found</Text>
                            <Text style={[s.emptySub, { color: T.textMuted }]}>
                                Tap "Add Course" to create your first course.
                            </Text>
                        </View>
                    }
                    renderItem={({ item }) => {
                        // FIX: API returns teacherID (populated), not teacher
                        const teacher          = item.teacherID;
                        const enrolledCount    = item.enrolledStudents?.length ?? 0;

                        return (
                            <View style={[s.card, { backgroundColor: T.card, borderColor: T.cardBorder }]}>
                                {/* Course Title Row */}
                                <View style={s.cardTop}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[s.courseTitle, { color: T.text }]}>{item.title}</Text>
                                        {!!item.subject && (
                                            <Text style={[s.courseSub, { color: T.textMuted }]}>
                                                {item.subject}
                                            </Text>
                                        )}
                                    </View>
                                    <View style={s.cardActions}>
                                        <TouchableOpacity
                                            style={[s.iconBtn, { backgroundColor: '#EFF6FF' }]}
                                            onPress={() => openEditCourse(item)}
                                        >
                                            <Ionicons name="create-outline" size={16} color="#3B82F6" />
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[s.iconBtn, { backgroundColor: '#FEF2F2' }]}
                                            onPress={() => deleteCourse(item)}
                                        >
                                            <Ionicons name="trash-outline" size={16} color="#EF4444" />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {/* Description */}
                                {!!item.description && (
                                    <Text style={[s.courseDesc, { color: T.textMuted }]} numberOfLines={2}>
                                        {item.description}
                                    </Text>
                                )}

                                {/* Meta */}
                                <View style={s.metaRow}>
                                    <View style={s.metaItem}>
                                        <Ionicons name="school-outline" size={14} color={T.textMuted} />
                                        <Text style={[s.metaTxt, { color: teacher ? T.textSub : '#EF4444' }]}>
                                            {teacher ? teacher.name : 'No teacher assigned'}
                                        </Text>
                                    </View>
                                    <View style={s.metaItem}>
                                        <Ionicons name="people-outline" size={14} color={T.textMuted} />
                                        <Text style={[s.metaTxt, { color: T.textSub }]}>
                                            {enrolledCount} student{enrolledCount !== 1 ? 's' : ''}
                                        </Text>
                                    </View>
                                </View>

                                {/* Action Buttons */}
                                <View style={s.bottomActions}>
                                    <TouchableOpacity
                                        style={[s.actionBtn, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}
                                        onPress={() => openTeacherModal(item._id)}
                                    >
                                        <Ionicons name="person-add-outline" size={14} color="#3B82F6" />
                                        <Text style={[s.actionBtnTxt, { color: '#3B82F6' }]}>Assign Teacher</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[s.actionBtn, { backgroundColor: '#1A237E', borderColor: '#1A237E' }]}
                                        onPress={() => openStudentModal(item._id)}
                                    >
                                        <Ionicons name="people-outline" size={14} color="#FFF" />
                                        <Text style={[s.actionBtnTxt, { color: '#FFF' }]}>Enroll Student</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        );
                    }}
                />
            )}

            {/* ── Add / Edit Course Modal ── */}
            <Modal visible={courseModal} transparent animationType="slide" onRequestClose={() => setCourseModal(false)}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                    <View style={s.overlay}>
                        <View style={[s.sheet, { backgroundColor: T.card }]}>
                            <View style={s.sheetHead}>
                                <Text style={[s.sheetTitle, { color: T.text }]}>
                                    {editCourseId ? '✏️  Edit Course' : '➕  New Course'}
                                </Text>
                                <TouchableOpacity onPress={() => setCourseModal(false)}>
                                    <Ionicons name="close-circle" size={26} color={T.textMuted} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView keyboardShouldPersistTaps="handled">
                                {!!courseError && (
                                    <View style={s.errorBox}>
                                        <Ionicons name="warning" size={16} color="#DC2626" />
                                        <Text style={s.errorTxt}>{courseError}</Text>
                                    </View>
                                )}

                                <Text style={[s.label, { color: T.textSub }]}>Course Title *</Text>
                                <TextInput
                                    style={[s.input, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                                    placeholder="e.g. Introduction to Cybersecurity"
                                    placeholderTextColor={T.textMuted}
                                    value={courseForm.title}
                                    onChangeText={v => CF('title', v)}
                                />

                                <Text style={[s.label, { color: T.textSub }]}>Subject</Text>
                                <TextInput
                                    style={[s.input, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                                    placeholder="e.g. Network Security"
                                    placeholderTextColor={T.textMuted}
                                    value={courseForm.subject}
                                    onChangeText={v => CF('subject', v)}
                                />

                                <Text style={[s.label, { color: T.textSub }]}>Description</Text>
                                <TextInput
                                    style={[s.input, s.textarea, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                                    placeholder="Brief course description..."
                                    placeholderTextColor={T.textMuted}
                                    value={courseForm.description}
                                    onChangeText={v => CF('description', v)}
                                    multiline
                                    numberOfLines={3}
                                    textAlignVertical="top"
                                />

                                <Text style={[s.label, { color: T.textSub }]}>Start Date</Text>
                                <TextInput
                                    style={[s.input, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                                    placeholder="YYYY-MM-DD"
                                    placeholderTextColor={T.textMuted}
                                    value={courseForm.startDate}
                                    onChangeText={v => CF('startDate', v)}
                                />
                                <Text style={[s.label, { color: T.textSub }]}>End Date</Text>
                                <TextInput
                                    style={[s.input, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                                    placeholder="YYYY-MM-DD"
                                    placeholderTextColor={T.textMuted}
                                    value={courseForm.endDate}
                                    onChangeText={v => CF('endDate', v)}
                                />
                                <Text style={[s.label, { color: T.textSub }]}>Total Classes</Text>
                                <TextInput
                                    style={[s.input, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                                    placeholder="e.g. 40"
                                    placeholderTextColor={T.textMuted}
                                    value={courseForm.totalClasses}
                                    onChangeText={v => CF('totalClasses', v)}
                                    keyboardType="numeric"
                                />
                                <Text style={[s.label, { color: T.textSub }]}>Required Attendance %</Text>
                                <TextInput
                                    style={[s.input, { backgroundColor: T.inputBg, borderColor: T.inputBorder, color: T.text }]}
                                    placeholder="Default: 75"
                                    placeholderTextColor={T.textMuted}
                                    value={courseForm.attendanceRequirementPercentage}
                                    onChangeText={v => CF('attendanceRequirementPercentage', v)}
                                    keyboardType="numeric"
                                />

                                <TouchableOpacity
                                    style={[s.saveBtn, saving && { opacity: 0.7 }]}
                                    onPress={saveCourse}
                                    disabled={saving}
                                >
                                    {saving
                                        ? <ActivityIndicator color="#FFF" size="small" />
                                        : <>
                                            <Ionicons
                                                name={editCourseId ? 'save-outline' : 'add-circle-outline'}
                                                size={18} color="#FFF"
                                            />
                                            <Text style={s.saveBtnTxt}>
                                                {editCourseId ? 'Save Changes' : 'Create Course'}
                                            </Text>
                                        </>
                                    }
                                </TouchableOpacity>
                            </ScrollView>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* ── Assign Teacher Modal ── */}
            <Modal visible={teacherModal} transparent animationType="slide" onRequestClose={() => setTeacherModal(false)}>
                <View style={s.overlay}>
                    <View style={[s.sheet, { backgroundColor: T.card }]}>
                        <View style={s.sheetHead}>
                            <Text style={[s.sheetTitle, { color: T.text }]}>Assign Teacher</Text>
                            <TouchableOpacity onPress={() => setTeacherModal(false)}>
                                <Ionicons name="close-circle" size={26} color={T.textMuted} />
                            </TouchableOpacity>
                        </View>

                        {teachers.length === 0 ? (
                            <View style={{ alignItems: 'center', padding: 30 }}>
                                <Ionicons name="school-outline" size={48} color={T.textMuted} />
                                <Text style={[{ color: T.textMuted, marginTop: 12, textAlign: 'center' }]}>
                                    No active teachers found. Create a teacher account first.
                                </Text>
                            </View>
                        ) : (
                            <>
                                <Text style={[s.label, { color: T.textSub, marginBottom: 12 }]}>
                                    Select Teacher
                                </Text>
                                <ScrollView style={{ maxHeight: 300 }}>
                                    {teachers.map(t => (
                                        <TouchableOpacity
                                            key={t._id}
                                            style={[s.selectItem, {
                                                backgroundColor: selectedTeacher === t._id ? '#1A237E15' : T.inputBg,
                                                borderColor: selectedTeacher === t._id ? '#1A237E' : T.cardBorder,
                                            }]}
                                            onPress={() => setSelectedTeacher(t._id)}
                                        >
                                            <View style={s.selectAvatar}>
                                                <Ionicons name="school" size={18} color="#FFF" />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={[s.selectName, { color: T.text }]}>{t.name}</Text>
                                                <Text style={[s.selectEmail, { color: T.textMuted }]}>{t.email}</Text>
                                            </View>
                                            {selectedTeacher === t._id && (
                                                <Ionicons name="checkmark-circle" size={20} color="#1A237E" />
                                            )}
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                                <TouchableOpacity
                                    style={[s.saveBtn, { marginTop: 16 }, saving && { opacity: 0.7 }]}
                                    onPress={assignTeacher}
                                    disabled={saving}
                                >
                                    {saving
                                        ? <ActivityIndicator color="#FFF" size="small" />
                                        : <Text style={s.saveBtnTxt}>Assign Teacher</Text>
                                    }
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>
            </Modal>

            {/* ── Enroll Student Modal ── */}
            <Modal visible={studentModal} transparent animationType="slide" onRequestClose={() => setStudentModal(false)}>
                <View style={s.overlay}>
                    <View style={[s.sheet, { backgroundColor: T.card }]}>
                        <View style={s.sheetHead}>
                            <Text style={[s.sheetTitle, { color: T.text }]}>Enroll Student</Text>
                            <TouchableOpacity onPress={() => setStudentModal(false)}>
                                <Ionicons name="close-circle" size={26} color={T.textMuted} />
                            </TouchableOpacity>
                        </View>

                        {students.length === 0 ? (
                            <View style={{ alignItems: 'center', padding: 30 }}>
                                <Ionicons name="people-outline" size={48} color={T.textMuted} />
                                <Text style={[{ color: T.textMuted, marginTop: 12, textAlign: 'center' }]}>
                                    No active students found.
                                </Text>
                            </View>
                        ) : (
                            <>
                                <Text style={[s.label, { color: T.textSub, marginBottom: 12 }]}>
                                    Select Student
                                </Text>
                                <ScrollView style={{ maxHeight: 300 }}>
                                    {students.map(st => (
                                        <TouchableOpacity
                                            key={st._id}
                                            style={[s.selectItem, {
                                                backgroundColor: selectedStudent === st._id ? '#1A237E15' : T.inputBg,
                                                borderColor: selectedStudent === st._id ? '#1A237E' : T.cardBorder,
                                            }]}
                                            onPress={() => setSelectedStudent(st._id)}
                                        >
                                            <View style={[s.selectAvatar, { backgroundColor: '#0277BD' }]}>
                                                <Ionicons name="person" size={18} color="#FFF" />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={[s.selectName, { color: T.text }]}>{st.name}</Text>
                                                <Text style={[s.selectEmail, { color: T.textMuted }]}>{st.email}</Text>
                                            </View>
                                            {selectedStudent === st._id && (
                                                <Ionicons name="checkmark-circle" size={20} color="#1A237E" />
                                            )}
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                                <TouchableOpacity
                                    style={[s.saveBtn, { marginTop: 16 }, saving && { opacity: 0.7 }]}
                                    onPress={enrollStudent}
                                    disabled={saving}
                                >
                                    {saving
                                        ? <ActivityIndicator color="#FFF" size="small" />
                                        : <Text style={s.saveBtnTxt}>Enroll Student</Text>
                                    }
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const s = StyleSheet.create({
    container:    { flex: 1 },
    header:       { backgroundColor: '#1A237E', paddingTop: 52, paddingBottom: 18, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    headerTitle:  { fontSize: 22, fontWeight: '900', color: '#FFF' },
    headerSub:    { fontSize: 13, color: '#9FA8DA', marginTop: 3 },
    addBtn:       { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 },
    addBtnTxt:    { color: '#FFF', fontWeight: '700', fontSize: 14 },
    card:         { borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1 },
    cardTop:      { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
    courseTitle:  { fontSize: 16, fontWeight: '800', marginBottom: 2 },
    courseSub:    { fontSize: 12, fontWeight: '600' },
    courseDesc:   { fontSize: 13, lineHeight: 19, marginBottom: 10 },
    cardActions:  { flexDirection: 'row', gap: 8, marginLeft: 10 },
    iconBtn:      { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    metaRow:      { flexDirection: 'row', gap: 16, marginBottom: 12 },
    metaItem:     { flexDirection: 'row', alignItems: 'center', gap: 5 },
    metaTxt:      { fontSize: 12, fontWeight: '600' },
    bottomActions:{ flexDirection: 'row', gap: 10 },
    actionBtn:    { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
    actionBtnTxt: { fontSize: 12, fontWeight: '700' },
    empty:        { alignItems: 'center', paddingTop: 70, gap: 12, paddingHorizontal: 40 },
    emptyTitle:   { fontSize: 18, fontWeight: '800' },
    emptySub:     { fontSize: 13, textAlign: 'center', lineHeight: 20 },
    overlay:      { flex: 1, backgroundColor: '#00000088', justifyContent: 'flex-end' },
    sheet:        { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 24, paddingBottom: 44, maxHeight: '90%' },
    sheetHead:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    sheetTitle:   { fontSize: 20, fontWeight: '900' },
    errorBox:     { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF2F2', borderRadius: 12, padding: 12, marginBottom: 14, borderLeftWidth: 3, borderLeftColor: '#EF4444' },
    errorTxt:     { flex: 1, color: '#DC2626', fontSize: 13, fontWeight: '600' },
    label:        { fontSize: 13, fontWeight: '600', marginBottom: 7 },
    input:        { borderRadius: 13, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, borderWidth: 1.5, marginBottom: 14 },
    textarea:     { height: 90, paddingTop: 12 },
    saveBtn:      { backgroundColor: '#1A237E', borderRadius: 14, paddingVertical: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
    saveBtnTxt:   { color: '#FFF', fontSize: 16, fontWeight: '800' },
    selectItem:   { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1.5, gap: 12 },
    selectAvatar: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#1565C0', justifyContent: 'center', alignItems: 'center' },
    selectName:   { fontSize: 14, fontWeight: '700', marginBottom: 2 },
    selectEmail:  { fontSize: 12 },
});
