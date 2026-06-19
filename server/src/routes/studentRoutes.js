const express = require('express');
const ctrl = require('../controllers/studentController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');
const router = express.Router();

router.use(protect, authorizeRoles('Student'));

router.get('/dashboard', ctrl.getDashboardStats);
router.get('/courses', ctrl.getMyCourses);
router.get('/attendance-history', ctrl.getAttendanceHistory);
router.post('/mark-attendance', ctrl.markAttendance);

module.exports = router;
