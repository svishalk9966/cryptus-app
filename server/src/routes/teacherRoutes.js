const express = require('express');
const ctrl = require('../controllers/teacherController');
const attReqCtrl = require('../controllers/attendanceRequestController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');
const router = express.Router();

router.use(protect, authorizeRoles('Teacher'));

router.get('/dashboard', ctrl.getDashboardStats);
router.get('/my-courses', ctrl.getCoursesByTeacher);
router.get('/available-courses', ctrl.getAvailableCourses);
router.post('/request-course', ctrl.requestCourse);
router.get('/my-requests', ctrl.getMyRequests);
router.get('/courses/:courseId/students', ctrl.getStudentsInCourse);
router.post('/attendance/mark', ctrl.markStudentAttendance);
router.post('/attendance/bulk', ctrl.markBulkAttendance);
router.get('/attendance/pending', ctrl.getPendingAttendance);
router.get('/classes/conducted', ctrl.getClassesConducted);
router.get('/classes/:courseId/schedule', ctrl.getCourseSchedule);
router.post('/classes/mark-day', ctrl.markClassDay);

// ── Attendance Request endpoints (also accessible via /teacher prefix) ──
// GET  /api/teacher/attendance-requests         → pending requests for this teacher
// PATCH /api/teacher/attendance-requests/:id/approve
// PATCH /api/teacher/attendance-requests/:id/reject
router.get('/attendance-requests',             attReqCtrl.getTeacherRequests);
router.patch('/attendance-requests/:id/approve', attReqCtrl.approveRequest);
router.patch('/attendance-requests/:id/reject',  attReqCtrl.rejectRequest);

module.exports = router;
// Removed accidental duplicate — this line intentionally left blank
