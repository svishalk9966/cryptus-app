const ClassSchedule     = require('../models/ClassSchedule');
const Course            = require('../models/Course');
const Attendance        = require('../models/Attendance');
const User              = require('../models/User');
const AttendanceRequest = require('../models/AttendanceRequest');

const ok = (res, data, message = 'Success', statusCode = 200) =>
    res.status(statusCode).json({ success: true, message, data });

// ── Dashboard Stats ──────────────────────────────────────────────
exports.getDashboardStats = async (req, res) => {
    try {
        const studentID = req.user._id;
        const user = await User.findById(studentID).populate('enrolledCourses', '_id title teacherID');
        const courseIds = user.enrolledCourses.map(c => c._id);

        const [attApproved, pendingAtt,
               reqPending, reqApproved, reqRejected] = await Promise.all([
            Attendance.countDocuments({ studentID, courseID: { $in: courseIds }, status: 'approved' }),
            Attendance.countDocuments({ studentID, courseID: { $in: courseIds }, status: 'pending' }),
            AttendanceRequest.countDocuments({ studentId: studentID, status: 'Pending' }),
            AttendanceRequest.countDocuments({ studentId: studentID, status: 'Approved' }),
            AttendanceRequest.countDocuments({ studentId: studentID, status: 'Rejected' }),
        ]);

        // Classes conducted = ClassSchedule records with status='conducted'
        // (teacher-tapped calendar — authoritative source, independent of student records)
        const classesConducted = await ClassSchedule.countDocuments({
            courseID: { $in: courseIds },
            status: 'conducted',
        });

        // BUG FIX: percentage = approvedClasses / classesConducted
        // Old (wrong): approvedClasses / ALL records (including pending)
        const attendanceRate = classesConducted > 0
            ? Math.min(100, Math.round((attApproved / classesConducted) * 100))
            : 0;

        ok(res, {
            enrolledCourses: courseIds.length,
            attendanceRate,
            totalClasses: classesConducted,
            attendedClasses: attApproved,
            pendingAttendance: pendingAtt,
            accountStatus: user.status,
            attendanceRequests: {
                pending: reqPending, approved: reqApproved, rejected: reqRejected,
                total: reqPending + reqApproved + reqRejected,
            },
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── My Courses ───────────────────────────────────────────────────
exports.getMyCourses = async (req, res) => {
    try {
        const studentID = req.user._id;
        const user = await User.findById(studentID).populate({
            path: 'enrolledCourses',
            populate: { path: 'teacherID', select: 'name email avatar' },
        });

        const start = new Date(); start.setHours(0,0,0,0);
        const end   = new Date(); end.setHours(23,59,59,999);

        const courses = await Promise.all((user.enrolledCourses || []).map(async course => {
            const todayAtt = await Attendance.findOne({ studentID, courseID: course._id, date: { $gte: start, $lte: end } });
            // Classes conducted for this course = ClassSchedule records with status='conducted'
            const classesConducted = await ClassSchedule.countDocuments({
                courseID: course._id,
                status: 'conducted',
            });

            // Classes attended by this student = approved records
            const approved = await Attendance.countDocuments({
                studentID, courseID: course._id, status: 'approved',
            });

            // BUG FIX: denominator is classesConducted, not all student records
            const attendancePercent = classesConducted > 0
                ? Math.min(100, Math.round((approved / classesConducted) * 100))
                : 0;

            return {
                _id: course._id,
                title: course.title,
                description: course.description,
                subject: course.subject,
                teacher: course.teacherID?.name || 'Unassigned',
                teacherEmail: course.teacherID?.email || null,
                teacherAvatar: course.teacherID?.avatar || null,
                attendanceStatus: todayAtt?.status || 'none',
                attendancePercent,
                totalClasses: classesConducted,
                attendedClasses: approved,
            };
        }));

        ok(res, courses);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Attendance History ───────────────────────────────────────────
exports.getAttendanceHistory = async (req, res) => {
    try {
        const { courseId, limit = 50 } = req.query;
        const query = { studentID: req.user._id };
        if (courseId) query.courseID = courseId;

        const history = await Attendance.find(query)
            .populate('courseID', 'title subject')
            .sort({ date: -1 })
            .limit(parseInt(limit));
        ok(res, history);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Mark own attendance ──────────────────────────────────────────
exports.markAttendance = async (req, res) => {
    try {
        const { courseID } = req.body;
        const studentID = req.user._id;
        if (!courseID) return res.status(400).json({ success: false, message: 'courseID required' });

        const course = await Course.findById(courseID);
        if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

        const start = new Date(); start.setHours(0,0,0,0);
        const end   = new Date(); end.setHours(23,59,59,999);
        const existing = await Attendance.findOne({ studentID, courseID, date: { $gte: start, $lte: end } });
        if (existing) return res.status(400).json({ success: false, message: 'Attendance already marked today' });

        const record = await Attendance.create({ studentID, courseID, status: 'pending' });
        ok(res, record, 'Attendance marked', 201);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};
