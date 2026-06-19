const User              = require('../models/User');
const Course            = require('../models/Course');
const Attendance        = require('../models/Attendance');
const CourseRequest     = require('../models/CourseRequest');
const AttendanceRequest = require('../models/AttendanceRequest');
const bcrypt            = require('bcryptjs');

const ok = (res, data, message = 'Success', code = 200) =>
    res.status(code).json({ success: true, message, data });

// ── Dashboard Stats ──────────────────────────────────────────────
exports.getStats = async (req, res) => {
    try {
        const [activeStudents, activeTeachers, totalCourses,
               pendingUsers, attTotal, attApproved, pendingRequests,
               attReqPending, attReqApproved, attReqRejected] = await Promise.all([
            User.countDocuments({ role: 'Student', status: 'active' }),
            User.countDocuments({ role: 'Teacher', status: 'active' }),
            Course.countDocuments(),
            User.countDocuments({ status: 'pending', role: { $ne: 'Admin' } }),
            Attendance.countDocuments(),
            Attendance.countDocuments({ status: 'approved' }),
            CourseRequest.countDocuments({ status: 'pending' }),
            AttendanceRequest.countDocuments({ status: 'Pending' }),
            AttendanceRequest.countDocuments({ status: 'Approved' }),
            AttendanceRequest.countDocuments({ status: 'Rejected' }),
        ]);
        const attendanceRate = attTotal > 0 ? Math.round((attApproved / attTotal) * 100) : 0;
        ok(res, {
            activeStudents, activeTeachers, totalCourses, attendanceRate, pendingUsers, pendingRequests,
            attendanceRequests: { pending: attReqPending, approved: attReqApproved, rejected: attReqRejected },
        });
    } catch (e) {
        console.error('getStats error:', e);
        res.status(500).json({ success: false, message: e.message });
    }
};

// ── GET all users ────────────────────────────────────────────────
exports.getUsers = async (req, res) => {
    try {
        const { role, status } = req.query;
        const q = { role: { $in: ['Student', 'Teacher'] } };
        if (role   && role   !== 'all') q.role   = role;
        if (status && status !== 'all') q.status = status;
        const users = await User.find(q).select('-password').sort({ createdAt: -1 });
        ok(res, users);
    } catch (e) {
        console.error('getUsers error:', e);
        res.status(500).json({ success: false, message: e.message });
    }
};

// ── CREATE user (admin full control) ────────────────────────────
exports.createUser = async (req, res) => {
    try {
        const { name, email, password, role, status } = req.body;

        // Validate required fields
        if (!name || !name.trim())
            return res.status(400).json({ success: false, message: 'Name is required' });
        if (!email || !email.trim())
            return res.status(400).json({ success: false, message: 'Email is required' });
        if (!password)
            return res.status(400).json({ success: false, message: 'Password is required' });
        if (!role)
            return res.status(400).json({ success: false, message: 'Role is required' });
        if (password.length < 6)
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
        if (role === 'Admin')
            return res.status(400).json({ success: false, message: 'Cannot create Admin account' });
        if (!['Student', 'Teacher'].includes(role))
            return res.status(400).json({ success: false, message: 'Role must be Student or Teacher' });

        // Check duplicate email
        const exists = await User.findOne({ email: email.toLowerCase().trim() });
        if (exists)
            return res.status(400).json({ success: false, message: 'Email already exists' });

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        const finalStatus = status || 'active';

        // Create user in DB
        const user = await User.create({
            name:       name.trim(),
            email:      email.toLowerCase().trim(),
            password:   hashedPassword,
            role:       role,
            status:     finalStatus,
            isApproved: finalStatus === 'active',
            isEnabled:  true,
        });

        console.log(`✅ User created: ${user.email} | Role: ${user.role} | Status: ${user.status}`);

        ok(res, {
            _id:    user._id,
            name:   user.name,
            email:  user.email,
            role:   user.role,
            status: user.status,
            isApproved: user.isApproved,
            isEnabled:  user.isEnabled,
        }, 'User created successfully', 201);

    } catch (e) {
        console.error('createUser error:', e);
        // MongoDB duplicate key error
        if (e.code === 11000)
            return res.status(400).json({ success: false, message: 'Email already exists' });
        res.status(500).json({ success: false, message: e.message });
    }
};

// ── UPDATE user ──────────────────────────────────────────────────
exports.updateUser = async (req, res) => {
    try {
        const { name, email, role, status, isEnabled, password } = req.body;
        const updates = {};

        if (name      !== undefined) updates.name      = name.trim();
        if (email     !== undefined) updates.email     = email.toLowerCase().trim();
        if (role      !== undefined) updates.role      = role;
        if (isEnabled !== undefined) updates.isEnabled = isEnabled;
        if (status    !== undefined) {
            updates.status     = status;
            updates.isApproved = status === 'active';
        }
        if (password) {
            if (password.length < 6)
                return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
            updates.password = await bcrypt.hash(password, 10);
        }

        const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password');
        if (!user)
            return res.status(404).json({ success: false, message: 'User not found' });

        console.log(`✅ User updated: ${user.email}`);
        ok(res, user, 'User updated');
    } catch (e) {
        console.error('updateUser error:', e);
        if (e.code === 11000)
            return res.status(400).json({ success: false, message: 'Email already exists' });
        res.status(500).json({ success: false, message: e.message });
    }
};

// ── DELETE user ──────────────────────────────────────────────────
exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user)
            return res.status(404).json({ success: false, message: 'User not found' });
        console.log(`🗑️  User deleted: ${user.email}`);
        ok(res, null, 'User deleted');
    } catch (e) {
        console.error('deleteUser error:', e);
        res.status(500).json({ success: false, message: e.message });
    }
};

// ── APPROVE user ─────────────────────────────────────────────────
exports.getPendingUsers = async (req, res) => {
    try {
        const users = await User.find({ status: 'pending', role: { $ne: 'Admin' } })
            .select('-password').sort({ createdAt: -1 });
        ok(res, users);
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.approveUser = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { status: 'active', isApproved: true },
            { new: true }
        ).select('-password');
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        ok(res, user, `${user.name} approved`);
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.rejectUser = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { status: 'rejected', isApproved: false },
            { new: true }
        ).select('-password');
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        ok(res, user, `${user.name} rejected`);
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.toggleUserEnabled = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        user.isEnabled = !user.isEnabled;
        await user.save();
        ok(res, { isEnabled: user.isEnabled }, `User ${user.isEnabled ? 'enabled' : 'disabled'}`);
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

// ── COURSES ──────────────────────────────────────────────────────
exports.getCourses = async (req, res) => {
    try {
        const courses = await Course.find()
            .populate('teacherID', 'name email')
            .populate('enrolledStudents', 'name email')
            .sort({ createdAt: -1 });
        ok(res, courses);
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.createCourse = async (req, res) => {
    try {
        const { title, description, subject, startDate, endDate, durationType, durationValue, totalClasses, attendanceRequirementPercentage } = req.body;
        if (!title) return res.status(400).json({ success: false, message: 'Title required' });
        if (startDate && endDate && new Date(endDate) <= new Date(startDate))
            return res.status(400).json({ success: false, message: 'End date must be after start date' });
        const course = await Course.create({
            title, description, subject,
            startDate: startDate || null,
            endDate: endDate || null,
            durationType: durationType || null,
            durationValue: durationValue || null,
            totalClasses: totalClasses || 0,
            attendanceRequirementPercentage: attendanceRequirementPercentage || 75,
        });
        ok(res, course, 'Course created', 201);
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.updateCourse = async (req, res) => {
    try {
        const { title, description, subject, startDate, endDate, durationType, durationValue, totalClasses, attendanceRequirementPercentage } = req.body;
        const updates = {};
        if (title !== undefined) updates.title = title;
        if (description !== undefined) updates.description = description;
        if (subject !== undefined) updates.subject = subject;
        if (startDate !== undefined) updates.startDate = startDate || null;
        if (endDate !== undefined) updates.endDate = endDate || null;
        if (durationType !== undefined) updates.durationType = durationType || null;
        if (durationValue !== undefined) updates.durationValue = durationValue || null;
        if (totalClasses !== undefined) updates.totalClasses = parseInt(totalClasses) || 0;
        if (attendanceRequirementPercentage !== undefined) updates.attendanceRequirementPercentage = parseFloat(attendanceRequirementPercentage) || 75;
        if (updates.startDate && updates.endDate && new Date(updates.endDate) <= new Date(updates.startDate))
            return res.status(400).json({ success: false, message: 'End date must be after start date' });
        const course = await Course.findByIdAndUpdate(req.params.id, updates, { new: true });
        if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
        ok(res, course, 'Course updated');
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.deleteCourse = async (req, res) => {
    try {
        await Course.findByIdAndDelete(req.params.id);
        ok(res, null, 'Course deleted');
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.assignTeacher = async (req, res) => {
    try {
        const { courseId, teacherId } = req.body;
        const course = await Course.findByIdAndUpdate(courseId, { teacherID: teacherId }, { new: true })
            .populate('teacherID', 'name email');
        if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
        if (teacherId)
            await User.findByIdAndUpdate(teacherId, { $addToSet: { teachingCourses: courseId } });
        ok(res, course, 'Teacher assigned');
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.enrollStudent = async (req, res) => {
    try {
        const { courseId, studentId } = req.body;
        await Course.findByIdAndUpdate(courseId, { $addToSet: { enrolledStudents: studentId } });
        await User.findByIdAndUpdate(studentId, { $addToSet: { enrolledCourses: courseId } });
        ok(res, null, 'Student enrolled');
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.unenrollStudent = async (req, res) => {
    try {
        const { courseId, studentId } = req.body;
        await Course.findByIdAndUpdate(courseId, { $pull: { enrolledStudents: studentId } });
        await User.findByIdAndUpdate(studentId, { $pull: { enrolledCourses: courseId } });
        ok(res, null, 'Student unenrolled');
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.getCourseRequests = async (req, res) => {
    try {
        const { status } = req.query;
        const q = status ? { status } : {};
        const reqs = await CourseRequest.find(q)
            .populate('teacher', 'name email')
            .populate('course', 'title subject')
            .sort({ createdAt: -1 });
        ok(res, reqs);
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.handleCourseRequest = async (req, res) => {
    try {
        const { status } = req.body;
        const request = await CourseRequest.findById(req.params.id)
            .populate('teacher').populate('course');
        if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
        request.status     = status;
        request.reviewedBy = req.user._id;
        request.reviewedAt = new Date();
        await request.save();
        if (status === 'approved') {
            await Course.findByIdAndUpdate(request.course._id, { teacherID: request.teacher._id });
            await User.findByIdAndUpdate(request.teacher._id, { $addToSet: { teachingCourses: request.course._id } });
        }
        ok(res, request, `Request ${status}`);
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

exports.getStudentTeacherMapping = async (req, res) => {
    try {
        const students = await User.find({ role: 'Student', status: 'active' })
            .select('name email enrolledCourses')
            .populate({
                path: 'enrolledCourses',
                select: 'title teacherID subject',
                populate: { path: 'teacherID', select: 'name email' },
            });
        ok(res, students);
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

// ── User Details: Teacher Class Logs + Student Attendance Overview ──
exports.getUserDetails = async (req, res) => {
    try {
        const ClassSchedule = require('../models/ClassSchedule');

        // ── Section A: Teacher Class Activity Log ──
        const classLogs = await ClassSchedule.find({ status: 'conducted' })
            .populate('teacherID', 'name email')
            .populate('courseID', 'title subject enrolledStudents')
            .sort({ date: -1 })
            .lean();

        const teacherLogs = classLogs.map(log => ({
            _id:           log._id,
            teacherName:   log.teacherID?.name  || 'Unknown',
            teacherEmail:  log.teacherID?.email || '',
            courseName:    log.courseID?.title   || 'Deleted Course',
            subject:       log.courseID?.subject || '',
            courseId:      log.courseID?._id     || null,
            date:          log.date,
            status:        log.status,      // e.g. 'conducted'
            createdAt:     log.createdAt,   // timestamp when the log entry was created
            totalStudents: log.courseID?.enrolledStudents?.length ?? null, // total enrolled in course
            studentsPresent: null, // computed below per log if needed
            isOrphaned:    !log.courseID, // true when the course this log refers to was deleted
        }));

        // Attach studentsPresent count per class log (count approved attendance on that date for that course)
        const logWithCounts = await Promise.all(
            teacherLogs.map(async log => {
                if (!log.courseId) return { ...log, studentsPresent: 0 };
                const dateStr = log.date; // 'YYYY-MM-DD'
                // Use local midnight — same approach as markStudentAttendance uses setHours()
                // Using UTC strings (T00:00:00.000Z) causes timezone mismatch: e.g. IST dates
                // stored at local midnight appear as previous UTC date, so the range misses them.
                const d = new Date(dateStr);
                const start = new Date(d); start.setHours(0, 0, 0, 0);
                const end   = new Date(d); end.setHours(23, 59, 59, 999);
                const count = await Attendance.countDocuments({
                    courseID: log.courseId,
                    date: { $gte: start, $lte: end },
                    status: 'approved',
                });
                return { ...log, studentsPresent: count };
            })
        );

        // ── Section B: Student Attendance Overview ──
        const students = await User.find({ role: 'Student', status: 'active' })
            .select('name email enrolledCourses')
            .populate('enrolledCourses', 'title subject totalClasses')
            .lean();

        const studentOverview = await Promise.all(
            students.flatMap(student =>
                (student.enrolledCourses || []).map(async course => {
                    const totalConducted = await ClassSchedule.countDocuments({
                        courseID: course._id,
                        status: 'conducted',
                    });
                    const totalAttended = await Attendance.countDocuments({
                        studentID: student._id,
                        courseID:  course._id,
                        status:    'approved',
                    });
                    const percentage = totalConducted > 0
                        ? Math.round((totalAttended / totalConducted) * 100)
                        : 0;
                    return {
                        studentId:      student._id,
                        studentName:    student.name,
                        studentEmail:   student.email,
                        courseId:       course._id,
                        courseName:     course.title,
                        subject:        course.subject || '',
                        totalConducted,
                        totalAttended,
                        percentage,
                    };
                })
            )
        );

        // Flatten nested Promise.all results
        const flatStudentOverview = studentOverview.flat();

        ok(res, { teacherLogs: logWithCounts, studentOverview: flatStudentOverview });
    } catch (e) {
        console.error('getUserDetails error:', e);
        res.status(500).json({ success: false, message: e.message });
    }
};

// ── Delete a single orphaned Teacher Class Activity Log entry ────
// Orphaned = its courseID no longer exists (course was deleted by admin).
// Refuses to delete a log whose course still exists, to avoid accidental data loss.
exports.deleteOrphanedClassLog = async (req, res) => {
    try {
        const ClassSchedule = require('../models/ClassSchedule');
        const log = await ClassSchedule.findById(req.params.id).lean();
        if (!log) return res.status(404).json({ success: false, message: 'Log not found' });

        console.log(`[deleteOrphanedClassLog] id=${req.params.id} courseID=${log.courseID}`);

        // No courseID at all → definitely orphaned, safe to delete immediately.
        if (!log.courseID) {
            await ClassSchedule.findByIdAndDelete(req.params.id);
            console.log(`[deleteOrphanedClassLog] Deleted null-courseID orphan id=${req.params.id}`);
            return ok(res, null, 'Orphaned class log deleted');
        }

        const course = await Course.findById(log.courseID).lean().catch(() => null);
        if (course)
            return res.status(400).json({ success: false, message: 'Cannot delete — this log still belongs to an existing course' });

        await ClassSchedule.findByIdAndDelete(req.params.id);
        console.log(`[deleteOrphanedClassLog] Deleted orphaned log id=${req.params.id} (course ${log.courseID} no longer exists)`);
        ok(res, null, 'Orphaned class log deleted');
    } catch (e) {
        console.error('deleteOrphanedClassLog error:', e);
        res.status(500).json({ success: false, message: e.message });
    }
};

// ── Bulk-delete ALL orphaned Teacher Class Activity Log entries ──
exports.deleteAllOrphanedClassLogs = async (req, res) => {
    try {
        const ClassSchedule = require('../models/ClassSchedule');
        const logs = await ClassSchedule.find({ status: 'conducted' }).select('courseID').lean();

        // Logs with no courseID at all are orphaned by definition.
        const nullCourseLogIds = logs.filter(l => !l.courseID).map(l => l._id);

        const courseIds = [...new Set(logs.filter(l => l.courseID).map(l => l.courseID.toString()))];
        const existingCourses = courseIds.length
            ? await Course.find({ _id: { $in: courseIds } }).select('_id').lean()
            : [];
        const existingIds = new Set(existingCourses.map(c => c._id.toString()));
        const orphanCourseIds = courseIds.filter(id => !existingIds.has(id));

        if (!orphanCourseIds.length && !nullCourseLogIds.length) {
            console.log('[deleteAllOrphanedClassLogs] No orphaned logs found');
            return ok(res, { deletedCount: 0 }, 'No orphaned logs found');
        }

        console.log(`[deleteAllOrphanedClassLogs] Deleting ${orphanCourseIds.length} orphan courseIDs + ${nullCourseLogIds.length} null-courseID logs`);

        const result = await ClassSchedule.deleteMany({
            $or: [
                { courseID: { $in: orphanCourseIds } },
                { _id: { $in: nullCourseLogIds } },
            ],
        });
        ok(res, { deletedCount: result.deletedCount }, `${result.deletedCount} orphaned class log(s) deleted`);
        console.log(`[deleteAllOrphanedClassLogs] Deleted ${result.deletedCount} orphaned logs`);
    } catch (e) {
        console.error('deleteAllOrphanedClassLogs error:', e);
        res.status(500).json({ success: false, message: e.message });
    }
};
