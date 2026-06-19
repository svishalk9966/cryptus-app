const AttendanceRequest = require('../models/AttendanceRequest');
const Attendance        = require('../models/Attendance');
const Course            = require('../models/Course');
const User              = require('../models/User');

const ok = (res, data, message = 'Success', statusCode = 200) =>
    res.status(statusCode).json({ success: true, message, data });

// ── POST /api/attendance-requests ───────────────────────────────────
// Student submits a request
exports.createRequest = async (req, res) => {
    try {
        const { courseId, attendanceDate, reason } = req.body;
        const studentId = req.user._id;

        if (!courseId || !attendanceDate)
            return res.status(400).json({ success: false, message: 'courseId and attendanceDate are required' });

        // Future date check
        const reqDate = new Date(attendanceDate);
        reqDate.setHours(0, 0, 0, 0);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (reqDate > today)
            return res.status(400).json({ success: false, message: 'Cannot request attendance for a future date' });

        // Student enrolled check
        const student = await User.findById(studentId);
        if (!student)
            return res.status(404).json({ success: false, message: 'Student not found' });

        const isEnrolled = student.enrolledCourses.some(c => c.toString() === courseId.toString());
        if (!isEnrolled)
            return res.status(403).json({ success: false, message: 'You are not enrolled in this course' });

        // Course existence + teacher check
        const course = await Course.findById(courseId);
        if (!course)
            return res.status(404).json({ success: false, message: 'Course not found' });
        if (!course.teacherID)
            return res.status(400).json({ success: false, message: 'No teacher assigned to this course yet' });

        // Course duration check (if startDate/endDate set)
        if (course.startDate && reqDate < new Date(course.startDate).setHours(0, 0, 0, 0))
            return res.status(400).json({ success: false, message: 'Date is before course start date' });
        if (course.endDate && reqDate > new Date(course.endDate).setHours(23, 59, 59, 999))
            return res.status(400).json({ success: false, message: 'Date is after course end date' });

        // Duplicate request check (unique index will also catch this)
        const existing = await AttendanceRequest.findOne({ studentId, courseId, attendanceDate: reqDate });
        if (existing)
            return res.status(400).json({ success: false, message: 'You already submitted a request for this date' });

        const request = await AttendanceRequest.create({
            studentId,
            teacherId: course.teacherID,
            courseId,
            attendanceDate: reqDate,
            reason: reason || '',
            status: 'Pending',
        });

        const populated = await AttendanceRequest.findById(request._id)
            .populate('courseId', 'title subject')
            .populate('teacherId', 'name email');

        ok(res, populated, 'Attendance request submitted successfully', 201);
    } catch (err) {
        if (err.code === 11000)
            return res.status(400).json({ success: false, message: 'Request already exists for this date' });
        console.error('createRequest error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── GET /api/attendance-requests/student ────────────────────────────
// Student views their own requests
exports.getStudentRequests = async (req, res) => {
    try {
        const { status } = req.query;
        const query = { studentId: req.user._id };
        if (status && ['Pending', 'Approved', 'Rejected'].includes(status))
            query.status = status;

        const requests = await AttendanceRequest.find(query)
            .populate('courseId', 'title subject')
            .populate('teacherId', 'name email')
            .sort({ createdAt: -1 });

        // Summary counts
        const [pending, approved, rejected] = await Promise.all([
            AttendanceRequest.countDocuments({ studentId: req.user._id, status: 'Pending' }),
            AttendanceRequest.countDocuments({ studentId: req.user._id, status: 'Approved' }),
            AttendanceRequest.countDocuments({ studentId: req.user._id, status: 'Rejected' }),
        ]);

        ok(res, { requests, summary: { pending, approved, rejected, total: pending + approved + rejected } });
    } catch (err) {
        console.error('getStudentRequests error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── GET /api/attendance-requests/teacher ────────────────────────────
// Teacher views requests assigned to them — supports ?status=Pending|Approved|Rejected
exports.getTeacherRequests = async (req, res) => {
    try {
        const { status } = req.query;
        const query = { teacherId: req.user._id };
        if (status && ['Pending', 'Approved', 'Rejected'].includes(status))
            query.status = status;

        const requests = await AttendanceRequest.find(query)
            .populate('studentId', 'name email avatar')
            .populate('courseId', 'title subject')
            .sort({ createdAt: -1 });

        const [pending, approved, rejected] = await Promise.all([
            AttendanceRequest.countDocuments({ teacherId: req.user._id, status: 'Pending' }),
            AttendanceRequest.countDocuments({ teacherId: req.user._id, status: 'Approved' }),
            AttendanceRequest.countDocuments({ teacherId: req.user._id, status: 'Rejected' }),
        ]);

        ok(res, { requests, summary: { pending, approved, rejected, total: pending + approved + rejected } });
    } catch (err) {
        console.error('getTeacherRequests error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── PATCH /api/attendance-requests/:id/approve ──────────────────────
// Teacher approves a pending request and creates/updates the Attendance record
exports.approveRequest = async (req, res) => {
    try {
        const { teacherNote } = req.body;
        const request = await AttendanceRequest.findById(req.params.id)
            .populate('studentId', 'name email')
            .populate('courseId', 'title subject');

        if (!request)
            return res.status(404).json({ success: false, message: 'Request not found' });

        // Authorization: only the teacher assigned to this request may approve
        if (request.teacherId.toString() !== req.user._id.toString())
            return res.status(403).json({ success: false, message: 'Not authorized to action this request' });

        // Idempotency guard — prevent double-processing
        if (request.status !== 'Pending')
            return res.status(400).json({ success: false, message: `Request is already ${request.status}` });

        request.status     = 'Approved';
        request.approvedAt = new Date();
        if (teacherNote) request.teacherNote = teacherNote;
        await request.save();

        // Create or update the corresponding Attendance record to 'approved'
        const dateStart = new Date(request.attendanceDate); dateStart.setHours(0, 0, 0, 0);
        const dateEnd   = new Date(request.attendanceDate); dateEnd.setHours(23, 59, 59, 999);

        const existing = await Attendance.findOne({
            studentID: request.studentId,
            courseID:  request.courseId,
            date: { $gte: dateStart, $lte: dateEnd },
        });

        if (existing) {
            existing.status = 'approved';
            existing.attendanceRequestId = request._id;
            await existing.save();
        } else {
            await Attendance.create({
                studentID: request.studentId,
                courseID:  request.courseId,
                date: request.attendanceDate,
                status: 'approved',
                markedBy: 'teacher',
                attendanceRequestId: request._id,
            });
        }

        ok(res, request, 'Request approved successfully');
    } catch (err) {
        console.error('approveRequest error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── PATCH /api/attendance-requests/:id/reject ───────────────────────
// Teacher rejects a pending request
exports.rejectRequest = async (req, res) => {
    try {
        const { teacherNote } = req.body;
        const request = await AttendanceRequest.findById(req.params.id)
            .populate('studentId', 'name email')
            .populate('courseId', 'title subject');

        if (!request)
            return res.status(404).json({ success: false, message: 'Request not found' });

        if (request.teacherId.toString() !== req.user._id.toString())
            return res.status(403).json({ success: false, message: 'Not authorized to action this request' });

        if (request.status !== 'Pending')
            return res.status(400).json({ success: false, message: `Request is already ${request.status}` });

        request.status     = 'Rejected';
        request.rejectedAt = new Date();
        if (teacherNote) request.teacherNote = teacherNote;
        await request.save();

        ok(res, request, 'Request rejected');
    } catch (err) {
        console.error('rejectRequest error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};

// ── GET /api/attendance-requests/admin ──────────────────────────────
// Admin views all requests
exports.getAdminRequests = async (req, res) => {
    try {
        const { status, courseId } = req.query;
        const query = {};
        if (status) query.status = status;
        if (courseId) query.courseId = courseId;

        const requests = await AttendanceRequest.find(query)
            .populate('studentId', 'name email')
            .populate('teacherId', 'name email')
            .populate('courseId', 'title subject')
            .sort({ createdAt: -1 })
            .limit(200);

        const [pending, approved, rejected] = await Promise.all([
            AttendanceRequest.countDocuments({ status: 'Pending' }),
            AttendanceRequest.countDocuments({ status: 'Approved' }),
            AttendanceRequest.countDocuments({ status: 'Rejected' }),
        ]);

        ok(res, { requests, summary: { pending, approved, rejected, total: pending + approved + rejected } });
    } catch (err) {
        console.error('getAdminRequests error:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
};
