const express = require('express');
const ctrl = require('../controllers/adminController');
const { getWeeklyReport } = require('../controllers/attendanceController');
const { protect, verifyAdmin } = require('../middlewares/authMiddleware');
const router = express.Router();

router.use(protect, verifyAdmin);

// Dashboard
router.get('/stats', ctrl.getStats);
router.get('/weekly-report', getWeeklyReport);

// Approval
router.get('/pending-users', ctrl.getPendingUsers);
router.patch('/approve/:id', ctrl.approveUser);
router.patch('/reject/:id', ctrl.rejectUser);
router.patch('/toggle-enabled/:id', ctrl.toggleUserEnabled);

// User CRUD
router.route('/users').get(ctrl.getUsers).post(ctrl.createUser);
router.route('/users/:id').put(ctrl.updateUser).patch(ctrl.updateUser).delete(ctrl.deleteUser);

// Courses
router.route('/courses').get(ctrl.getCourses).post(ctrl.createCourse);
router.route('/courses/:id').patch(ctrl.updateCourse).delete(ctrl.deleteCourse);

// Enrollment
router.patch('/assign-teacher', ctrl.assignTeacher);
router.post('/enroll', ctrl.enrollStudent);
router.post('/unenroll', ctrl.unenrollStudent);

// Course Requests
router.get('/requests', ctrl.getCourseRequests);
router.put('/requests/:id', ctrl.handleCourseRequest);

// Mappings
router.get('/student-teacher', ctrl.getStudentTeacherMapping);

// User Details (Teacher logs + Student attendance overview)
router.get('/user-details', ctrl.getUserDetails);
router.delete('/user-details/orphan-log/:id', ctrl.deleteOrphanedClassLog);
router.delete('/user-details/orphan-logs', ctrl.deleteAllOrphanedClassLogs);

module.exports = router;
