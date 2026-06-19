const Course            = require('../models/Course');
const CourseRequest     = require('../models/CourseRequest');
const Attendance        = require('../models/Attendance');
const User              = require('../models/User');
const AttendanceRequest = require('../models/AttendanceRequest');
const ClassSchedule     = require('../models/ClassSchedule');

const ok = (res, data, message = 'Success', statusCode = 200) =>
    res.status(statusCode).json({ success: true, message, data });

// ── Dashboard Stats ──────────────────────────────────────────────
exports.getDashboardStats = async (req, res) => {
    try {
        const teacherID = req.user._id;
        const courses = await Course.find({ teacherID }).populate('enrolledStudents', '_id');

        const totalStudents = new Set();
        courses.forEach(c => c.enrolledStudents.forEach(s => totalStudents.add(s._id.toString())));

        const courseIds = courses.map(c => c._id);
        // Classes conducted = ClassSchedule records with status="conducted"
        // This is the authoritative source — teacher taps calendar to mark class as conducted.
        const totalClassesConducted = await ClassSchedule.countDocuments({
            courseID: { $in: courseIds },
            status: 'conducted',
        });
        const allAttRecords = await Attendance.find({ courseID: { $in: courseIds } }).lean();

        const attApproved = allAttRecords.filter(r => r.status === 'approved').length;
        const pendingAtt  = allAttRecords.filter(r => r.status === 'pending').length;

        // BUG FIX: attendanceRate = approved / classesConducted
        // Old (wrong): approved / ALL records (included pending in denominator)
        const attendanceRate = totalClassesConducted > 0
            ? Math.min(100, Math.round((attApproved / totalClassesConducted) * 100))
            : 0;

        const [pendingRequests, attReqPending, attReqApproved, attReqRejected] = await Promise.all([
            CourseRequest.countDocuments({ teacher: teacherID, status: 'pending' }),
            AttendanceRequest.countDocuments({ teacherId: teacherID, status: 'Pending' }),
            AttendanceRequest.countDocuments({ teacherId: teacherID, status: 'Approved' }),
            AttendanceRequest.countDocuments({ teacherId: teacherID, status: 'Rejected' }),
        ]);

        ok(res, {
            assignedCourses: courses.length,
            totalStudents: totalStudents.size,
            attendanceRate,
            totalClassesConducted,
            pendingAttendance: pendingAtt,
            pendingRequests,
            attendanceRequests: { pending: attReqPending, approved: attReqApproved, rejected: attReqRejected },
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── My Courses ───────────────────────────────────────────────────
exports.getCoursesByTeacher = async (req, res) => {
    try {
        const courses = await Course.find({ teacherID: req.user._id })
            .populate('enrolledStudents', 'name email avatar');

        const result = courses.map(c => ({
            _id: c._id,
            title: c.title,
            description: c.description,
            subject: c.subject,
            studentCount: c.enrolledStudents?.length || 0,
            students: c.enrolledStudents || [],
        }));
        ok(res, result);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Available courses to request ─────────────────────────────────
exports.getAvailableCourses = async (req, res) => {
    try {
        const courses = await Course.find({ teacherID: { $ne: req.user._id } }).populate('teacherID', 'name');
        const myRequests = await CourseRequest.find({ teacher: req.user._id });
        const reqMap = Object.fromEntries(myRequests.map(r => [r.course.toString(), r.status]));

        const result = courses.map(c => ({
            _id: c._id, title: c.title, description: c.description, subject: c.subject,
            currentTeacher: c.teacherID?.name || null,
            requestStatus: reqMap[c._id.toString()] || null,
        }));
        ok(res, result);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Request course ───────────────────────────────────────────────
exports.requestCourse = async (req, res) => {
    try {
        const { courseId } = req.body;
        const course = await Course.findById(courseId);
        if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

        const existing = await CourseRequest.findOne({ teacher: req.user._id, course: courseId });
        if (existing) return res.status(400).json({ success: false, message: `Already ${existing.status}` });

        const request = await CourseRequest.create({ teacher: req.user._id, course: courseId, status: 'pending' });
        const populated = await CourseRequest.findById(request._id).populate('course', 'title subject');
        ok(res, populated, 'Request submitted', 201);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── My course requests ───────────────────────────────────────────
exports.getMyRequests = async (req, res) => {
    try {
        const requests = await CourseRequest.find({ teacher: req.user._id })
            .populate('course', 'title description subject').sort({ createdAt: -1 });
        ok(res, requests);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Students in a course ─────────────────────────────────────────
exports.getStudentsInCourse = async (req, res) => {
    try {
        const course = await Course.findOne({ _id: req.params.courseId, teacherID: req.user._id })
            .populate('enrolledStudents', 'name email avatar status');
        if (!course) return res.status(404).json({ success: false, message: 'Course not found or not yours' });

        // Get today's attendance for this course
        const start = new Date(); start.setHours(0,0,0,0);
        const end   = new Date(); end.setHours(23,59,59,999);
        const todayRecords = await Attendance.find({ courseID: course._id, date: { $gte: start, $lte: end } });
        const todayMap = Object.fromEntries(todayRecords.map(r => [r.studentID.toString(), r.status]));

        // Attendance % per student
        const allRecords = await Attendance.find({ courseID: course._id, status: { $in: ["approved","rejected"] } });
        const attMap = {};
        allRecords.forEach(r => { const k = r.studentID.toString(); if (!attMap[k]) attMap[k] = {p:0,t:0}; attMap[k].t++; if(r.status==="approved") attMap[k].p++; });
        const students = course.enrolledStudents.map(s => {
            const a = attMap[s._id.toString()];
            const attPercent = a && a.t > 0 ? Math.round((a.p / a.t) * 100) : 0;
            return {
                _id: s._id, name: s.name, email: s.email, avatar: s.avatar,
                todayAttendance: todayMap[s._id.toString()] || 'none',
                attPercent, attPresent: a?.p || 0, attTotal: a?.t || 0,
            };
        });
        ok(res, { course: { _id: course._id, title: course.title }, students });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Teacher marks attendance for students ────────────────────────
exports.markStudentAttendance = async (req, res) => {
    try {
        const { courseId, studentId, status, date } = req.body;
        if (!['present', 'absent', 'approved', 'rejected'].includes(status))
            return res.status(400).json({ success: false, message: 'Invalid status' });

        const course = await Course.findOne({ _id: courseId, teacherID: req.user._id });
        if (!course) return res.status(403).json({ success: false, message: 'Not your course' });

        const d = date ? new Date(date) : new Date();
        const start = new Date(d); start.setHours(0,0,0,0);
        const end   = new Date(d); end.setHours(23,59,59,999);

        const mappedStatus = status === 'present' ? 'approved' : status === 'absent' ? 'rejected' : status;

        const existing = await Attendance.findOne({ studentID: studentId, courseID: courseId, date: { $gte: start, $lte: end } });
        if (existing) {
            existing.status = mappedStatus;
            await existing.save();
            return ok(res, existing, 'Attendance updated');
        }

        const record = await Attendance.create({ studentID: studentId, courseID: courseId, status: mappedStatus, date: d });
        ok(res, record, 'Attendance marked', 201);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Bulk attendance for a course-day ─────────────────────────────
exports.markBulkAttendance = async (req, res) => {
    try {
        const { courseId, records, date } = req.body; // records: [{studentId, status}]
        const course = await Course.findOne({ _id: courseId, teacherID: req.user._id });
        if (!course) return res.status(403).json({ success: false, message: 'Not your course' });

        const d = date ? new Date(date) : new Date();
        const start = new Date(d); start.setHours(0,0,0,0);
        const end   = new Date(d); end.setHours(23,59,59,999);

        const results = await Promise.all(records.map(async ({ studentId, status }) => {
            const mappedStatus = status === 'present' ? 'approved' : status === 'absent' ? 'rejected' : status;
            const existing = await Attendance.findOne({ studentID: studentId, courseID: courseId, date: { $gte: start, $lte: end } });
            if (existing) {
                existing.status = mappedStatus;
                return existing.save();
            }
            return Attendance.create({ studentID: studentId, courseID: courseId, status: mappedStatus, date: d });
        }));

        ok(res, results, `${results.length} records saved`);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Pending attendance for approval ──────────────────────────────
exports.getPendingAttendance = async (req, res) => {
    try {
        const courseIds = (await Course.find({ teacherID: req.user._id })).map(c => c._id);
        const records = await Attendance.find({ courseID: { $in: courseIds }, status: 'pending' })
            .populate('studentID', 'name email')
            .populate('courseID', 'title').sort({ date: -1 });
        ok(res, records);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

function todayStr() {
    // IMPORTANT: use LOCAL date parts, not toISOString() (which is UTC and
    // shifts the date backward by up to a day in timezones ahead of UTC, e.g. IST).
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

// Convert a Date object to a local 'YYYY-MM-DD' string (never via toISOString/UTC).
function toLocalDateStr(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

// Mark any past 'scheduled' days (before today) as 'missed' — teacher did not act in time.
// Runs lazily whenever a course's schedule is read, so no cron job needed.
async function autoMarkMissedDays(courseId, startDate, endDate) {
    if (!startDate) return;
    const today = todayStr();
    const cap = endDate && endDate < today ? endDate : today;

    // Build the set of past dates (start..yesterday, capped at course end) that should exist
    const cur = new Date(startDate + 'T00:00:00');
    const capD = new Date(cap + 'T00:00:00');
    const pastDates = [];
    while (cur < capD) { // strictly before cap (today is handled separately, never auto-missed)
        pastDates.push(toLocalDateStr(cur));
        cur.setDate(cur.getDate() + 1);
    }
    if (!pastDates.length) return;

    const existing = await ClassSchedule.find({ courseID: courseId, date: { $in: pastDates } }).select('date status').lean();
    const existingMap = Object.fromEntries(existing.map(e => [e.date, e.status]));

    const toMissed = pastDates.filter(d => !existingMap[d] || existingMap[d] === 'scheduled');
    if (!toMissed.length) return;

    await ClassSchedule.bulkWrite(
        toMissed.map(date => ({
            updateOne: {
                filter: { courseID: courseId, date },
                update: { $setOnInsert: { courseID: courseId, date }, $set: { status: 'missed' } },
                upsert: true,
            },
        }))
    );
}

// ── Class Schedule: mark a day's class status ────────────────────
// Teacher can ONLY mark TODAY's class as 'conducted' or 'cancelled'.
// Past days are never editable by the teacher — they get auto-marked 'missed'.
exports.markClassDay = async (req, res) => {
    try {
        const { courseId, date, status } = req.body;
        if (!['conducted', 'cancelled'].includes(status))
            return res.status(400).json({ success: false, message: 'Invalid status' });

        const today = todayStr();
        if (date !== today)
            return res.status(400).json({ success: false, message: 'Only today\'s class can be marked. Past classes are locked.' });

        const course = await Course.findOne({ _id: courseId, teacherID: req.user._id });
        if (!course) return res.status(403).json({ success: false, message: 'Not your course' });

        const doc = await ClassSchedule.findOneAndUpdate(
            { courseID: courseId, date },
            { courseID: courseId, teacherID: req.user._id, date, status },
            { upsert: true, new: true }
        );
        ok(res, doc, 'Class day updated');
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Get schedule for a course ─────────────────────────────────────
exports.getCourseSchedule = async (req, res) => {
    try {
        const course = await Course.findOne({ _id: req.params.courseId, teacherID: req.user._id });
        if (!course) return res.status(403).json({ success: false, message: 'Not your course' });

        const startDate = course.startDate ? course.startDate.toISOString().split('T')[0] : null;
        const endDate   = course.endDate   ? course.endDate.toISOString().split('T')[0]   : null;

        // Lazily backfill any past unattended days as 'missed' before returning
        await autoMarkMissedDays(req.params.courseId, startDate, endDate);

        const schedules = await ClassSchedule.find({ courseID: req.params.courseId }).sort({ date: -1 }).lean();
        ok(res, { schedules });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── Total Classes Conducted (per course) ─────────────────────────
// ── Total Classes Conducted (per course) ─────────────────────────
exports.getClassesConducted = async (req, res) => {
    try {
        const teacherID = req.user._id;
        const courses = await Course.find({ teacherID }).lean();
        if (!courses.length) return ok(res, { courses: [], totalClasses: 0 });

        const courseIds = courses.map(c => c._id);

        // Source of truth for classes conducted = ClassSchedule with status='conducted'
        // Teacher taps a date on the calendar → sets it as 'conducted'
        // This is completely independent of whether students marked attendance.
        const scheduleRecords = await ClassSchedule.find({
            courseID: { $in: courseIds },
            status: 'conducted',
        }).lean();

        // Attendance records — for present/absent counts per student
        const attRecords = await Attendance.find({
            courseID: { $in: courseIds },
        }).lean();

        // Build courseMap from ClassSchedule (conducted dates only)
        const courseMap = {};
        courses.forEach(c => {
            courseMap[c._id.toString()] = {
                _id: c._id,
                title: c.title,
                subject: c.subject,
                studentCount: c.enrolledStudents?.length || 0,
                startDate: c.startDate ? c.startDate.toISOString().split('T')[0] : null,
                endDate:   c.endDate   ? c.endDate.toISOString().split('T')[0]   : null,
                dates: new Set(),
                totalPresent: 0,
                totalAbsent: 0,
            };
        });

        // Count conducted dates per course from ClassSchedule
        scheduleRecords.forEach(s => {
            const key = s.courseID.toString();
            if (!courseMap[key]) return;
            courseMap[key].dates.add(s.date); // date is already 'YYYY-MM-DD' string
        });

        // Count present/absent from Attendance records
        attRecords.forEach(r => {
            const key = r.courseID.toString();
            if (!courseMap[key]) return;
            if (r.status === 'approved') courseMap[key].totalPresent++;
            if (r.status === 'rejected') courseMap[key].totalAbsent++;
        });

        const result = Object.values(courseMap).map(c => ({
            _id: c._id,
            title: c.title,
            subject: c.subject,
            studentCount: c.studentCount,
            startDate: c.startDate,
            endDate:   c.endDate,
            classesConducted: c.dates.size,
            totalPresent: c.totalPresent,
            totalAbsent: c.totalAbsent,
            dates: Array.from(c.dates).sort().reverse(),
        }));

        const totalClasses = result.reduce((sum, c) => sum + c.classesConducted, 0);
        ok(res, { courses: result, totalClasses });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};
