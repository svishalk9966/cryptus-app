const ClassSchedule = require('../models/ClassSchedule');
const Attendance = require('../models/Attendance');
const Course     = require('../models/Course');
const mongoose   = require('mongoose');

const ok = (res, data, message = 'Success', statusCode = 200) =>
    res.status(statusCode).json({ success: true, message, data });

// ── Student marks attendance for today ───────────────────────────
// @route POST /api/attendance/mark   (Student)
exports.markAttendance = async (req, res) => {
    try {
        const { courseID } = req.body;
        const studentID = req.user._id;
        if (!courseID)
            return res.status(400).json({ success: false, message: 'courseID is required' });

        const course = await Course.findById(courseID);
        if (!course)
            return res.status(404).json({ success: false, message: 'Course not found' });

        const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
        const endOfDay   = new Date(); endOfDay.setHours(23, 59, 59, 999);

        const existing = await Attendance.findOne({
            studentID, courseID, date: { $gte: startOfDay, $lte: endOfDay },
        });
        if (existing)
            return res.status(400).json({ success: false, message: 'Attendance already marked for today' });

        const attendance = await Attendance.create({ studentID, courseID, status: 'pending', markedBy: 'student' });
        ok(res, attendance, 'Attendance marked successfully', 201);
    } catch (err) {
        console.error('markAttendance error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Teacher approve/reject a pending attendance ───────────────────
// @route PATCH /api/attendance/:id/approve   (Teacher)
exports.approveAttendance = async (req, res) => {
    try {
        const { status } = req.body;
        const teacherID = req.user._id;
        if (!['approved', 'rejected'].includes(status))
            return res.status(400).json({ success: false, message: 'Status must be approved or rejected' });

        const attendance = await Attendance.findById(req.params.id).populate('courseID');
        if (!attendance)
            return res.status(404).json({ success: false, message: 'Attendance record not found' });
        if (attendance.courseID.teacherID?.toString() !== teacherID.toString())
            return res.status(403).json({ success: false, message: 'Not authorized for this course' });

        attendance.status = status;
        await attendance.save();
        ok(res, attendance, `Attendance ${status} successfully`);
    } catch (err) {
        console.error('approveAttendance error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Teacher: get pending attendance for their courses ─────────────
// @route GET /api/attendance/pending   (Teacher)
exports.getPendingAttendance = async (req, res) => {
    try {
        const teacherCourses = await Course.find({ teacherID: req.user._id }).select('_id');
        const courseIds = teacherCourses.map(c => c._id);
        const pending = await Attendance.find({ courseID: { $in: courseIds }, status: 'pending' })
            .populate('studentID', 'name email avatar')
            .populate('courseID', 'title subject')
            .sort({ date: -1 });
        ok(res, pending, 'Pending attendance fetched');
    } catch (err) {
        console.error('getPendingAttendance error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Admin: weekly report ──────────────────────────────────────────
// @route GET /api/attendance/reports/weekly   (Admin)
exports.getWeeklyReport = async (req, res) => {
    try {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        const report = await Attendance.aggregate([
            { $match: { date: { $gte: oneWeekAgo } } },
            { $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
                totalAttendance: { $sum: 1 },
                approvedCount:   { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
                pendingCount:    { $sum: { $cond: [{ $eq: ['$status', 'pending'] },  1, 0] } },
                rejectedCount:   { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
            }},
            { $sort: { _id: 1 } },
            { $project: {
                _id: 1, totalAttendance: 1, approvedCount: 1, pendingCount: 1, rejectedCount: 1,
                attendancePercentage: {
                    $cond: [{ $eq: ['$totalAttendance', 0] }, 0,
                        { $multiply: [{ $divide: ['$approvedCount', '$totalAttendance'] }, 100] }],
                },
            }},
        ]);
        ok(res, { report }, 'Weekly report generated');
    } catch (err) {
        console.error('getWeeklyReport error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Teacher/Admin: course attendance stats ────────────────────────
// @route GET /api/attendance/stats/:courseId
exports.getCourseAttendanceStats = async (req, res) => {
    try {
        const { courseId } = req.params;
        const courseObjId = mongoose.Types.ObjectId.createFromHexString(courseId);

        // Classes conducted = ClassSchedule records with status='conducted' for this course
        const classesConducted = await ClassSchedule.countDocuments({
            courseID: courseObjId,
            status: 'conducted',
        });

        // BUG FIX: percentage = approved / classesConducted (not approved / studentTotal)
        const stats = await Attendance.aggregate([
            { $match: { courseID: courseObjId } },
            {
                $group: {
                    _id: '$studentID',
                    approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
                },
            },
            { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'student' } },
            { $unwind: '$student' },
            {
                $project: {
                    studentName:  '$student.name',
                    studentEmail: '$student.email',
                    total: classesConducted,
                    approved: 1,
                    // percentage = approved / classesConducted × 100
                    percentage: {
                        $cond: [
                            { $eq: [classesConducted, 0] },
                            0,
                            {
                                $min: [
                                    100,
                                    { $multiply: [{ $divide: ['$approved', classesConducted] }, 100] },
                                ],
                            },
                        ],
                    },
                },
            },
        ]);
        ok(res, stats, 'Course attendance stats fetched');
    } catch (err) {
        console.error('getCourseAttendanceStats error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Feature 3: Attendance History for a course+date ───────────────
// @route GET /api/attendance/history   (Teacher)
exports.getAttendanceHistory = async (req, res) => {
    try {
        const { courseId, date } = req.query;
        if (!courseId || !date)
            return res.status(400).json({ success: false, message: 'courseId and date are required' });

        // Verify teacher owns course
        const course = await Course.findOne({ _id: courseId, teacherID: req.user._id });
        if (!course)
            return res.status(403).json({ success: false, message: 'Course not found or not yours' });

        const d = new Date(date);
        const start = new Date(d); start.setHours(0,0,0,0);
        const end   = new Date(d); end.setHours(23,59,59,999);

        const records = await Attendance.find({ courseID: courseId, date: { $gte: start, $lte: end } })
            .populate('studentID', 'name email avatar')
            .sort({ 'studentID.name': 1 });

        // Also get all enrolled students to show absent ones
        const enrolledStudents = await require('../models/User')
            .find({ _id: { $in: course.enrolledStudents } })
            .select('name email avatar');

        const markedSet = new Set(records.map(r => r.studentID._id.toString()));
        const unmarked = enrolledStudents.filter(s => !markedSet.has(s._id.toString()));

        ok(res, {
            course: { _id: course._id, title: course.title },
            date: date,
            records,
            unmarkedStudents: unmarked,
            summary: {
                present: records.filter(r => r.status === 'approved').length,
                absent:  records.filter(r => r.status === 'rejected').length,
                pending: records.filter(r => r.status === 'pending').length,
                total:   enrolledStudents.length,
            },
        });
    } catch (err) {
        console.error('getAttendanceHistory error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Feature 3: Get attendance for course per month ────────────────
// @route GET /api/attendance/course/:courseId/month/:yearMonth  (Teacher)
exports.getCourseMonthlyAttendance = async (req, res) => {
    try {
        const { courseId } = req.params;
        const { year, month } = req.query; // e.g. year=2025&month=6
        const course = await Course.findOne({ _id: courseId, teacherID: req.user._id });
        if (!course)
            return res.status(403).json({ success: false, message: 'Course not found or not yours' });

        const y = parseInt(year) || new Date().getFullYear();
        const m = parseInt(month) || (new Date().getMonth() + 1);
        const start = new Date(y, m - 1, 1);
        const end   = new Date(y, m, 0, 23, 59, 59, 999);

        const records = await Attendance.find({ courseID: courseId, date: { $gte: start, $lte: end } })
            .populate('studentID', 'name email')
            .sort({ date: 1 });

        // Group by date
        const byDate = {};
        records.forEach(r => {
            const dk = r.date.toISOString().split('T')[0];
            if (!byDate[dk]) byDate[dk] = { present: 0, absent: 0, pending: 0 };
            if (r.status === 'approved') byDate[dk].present++;
            else if (r.status === 'rejected') byDate[dk].absent++;
            else byDate[dk].pending++;
        });

        ok(res, { course: { _id: course._id, title: course.title }, year: y, month: m, byDate, records });
    } catch (err) {
        console.error('getCourseMonthlyAttendance error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Feature 3: Manual attendance mark by teacher ──────────────────
// @route POST /api/attendance/manual   (Teacher)
exports.manualMarkAttendance = async (req, res) => {
    try {
        const { courseId, studentId, status, date } = req.body;
        const course = await Course.findOne({ _id: courseId, teacherID: req.user._id });
        if (!course)
            return res.status(403).json({ success: false, message: 'Course not found or not yours' });

        const d = date ? new Date(date) : new Date();
        const start = new Date(d); start.setHours(0,0,0,0);
        const end   = new Date(d); end.setHours(23,59,59,999);

        const mappedStatus = status === 'present' ? 'approved' : status === 'absent' ? 'rejected' : status;
        if (!['approved', 'rejected', 'pending'].includes(mappedStatus))
            return res.status(400).json({ success: false, message: 'Invalid status' });

        const existing = await Attendance.findOne({ studentID: studentId, courseID: courseId, date: { $gte: start, $lte: end } });
        if (existing) {
            existing.status = mappedStatus;
            existing.markedBy = 'teacher';
            await existing.save();
            return ok(res, existing, 'Attendance updated');
        }
        const record = await Attendance.create({ studentID: studentId, courseID: courseId, status: mappedStatus, date: d, markedBy: 'teacher' });
        ok(res, record, 'Attendance marked', 201);
    } catch (err) {
        console.error('manualMarkAttendance error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Feature 3: Get attendance summary for a course ────────────────
// @route GET /api/attendance/summary   (Teacher/Admin)
exports.getCourseSummary = async (req, res) => {
    try {
        const { courseId } = req.query;
        if (!courseId)
            return res.status(400).json({ success: false, message: 'courseId is required' });

        const course = await Course.findById(courseId).populate('enrolledStudents', 'name email');
        if (!course)
            return res.status(404).json({ success: false, message: 'Course not found' });

        // Classes conducted = ClassSchedule records with status='conducted' for this course
        const classesConducted = await ClassSchedule.countDocuments({
            courseID: course._id,
            status: 'conducted',
        });

        const studentStats = await Promise.all(course.enrolledStudents.map(async (student) => {
            // BUG FIX: denominator = classesConducted (teacher-side), not student's total records
            const present = await Attendance.countDocuments({
                studentID: student._id, courseID: courseId, status: 'approved',
            });
            const missed = classesConducted - present;
            const pct = classesConducted > 0
                ? Math.min(100, Math.round((present / classesConducted) * 100))
                : 0;
            const req = course.attendanceRequirementPercentage || 75;
            return {
                _id: student._id,
                name: student.name,
                email: student.email,
                totalClasses: classesConducted,
                present,
                absent: missed < 0 ? 0 : missed,
                percentage: pct,
                requiredPercentage: req,
                status: pct >= req ? 'Good Standing' : 'Low Attendance Warning',
            };
        }));

        ok(res, {
            course: {
                _id: course._id, title: course.title, subject: course.subject,
                startDate: course.startDate, endDate: course.endDate,
                totalClasses: classesConducted, attendanceRequirementPercentage: course.attendanceRequirementPercentage,
            },
            students: studentStats,
            totalStudents: studentStats.length,
            averageAttendance: studentStats.length > 0
                ? Math.round(studentStats.reduce((a, s) => a + s.percentage, 0) / studentStats.length)
                : 0,
        });
    } catch (err) {
        console.error('getCourseSummary error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};
