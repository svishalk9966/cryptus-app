const express = require('express');
const {
    markAttendance, approveAttendance, getPendingAttendance,
    getCourseAttendanceStats, getWeeklyReport,
    getAttendanceHistory, getCourseMonthlyAttendance,
    manualMarkAttendance, getCourseSummary,
} = require('../controllers/attendanceController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

// Student
router.post('/mark', protect, authorizeRoles('Student'), markAttendance);

// Teacher
router.patch('/:id/approve',   protect, authorizeRoles('Teacher'), approveAttendance);
router.get('/pending',         protect, authorizeRoles('Teacher'), getPendingAttendance);
router.get('/history',         protect, authorizeRoles('Teacher'), getAttendanceHistory);
router.get('/monthly',         protect, authorizeRoles('Teacher'), getCourseMonthlyAttendance);
router.post('/manual',         protect, authorizeRoles('Teacher'), manualMarkAttendance);
router.get('/summary',         protect, authorizeRoles('Teacher', 'Admin'), getCourseSummary);
router.get('/stats/:courseId', protect, authorizeRoles('Teacher', 'Admin'), getCourseAttendanceStats);

module.exports = router;
