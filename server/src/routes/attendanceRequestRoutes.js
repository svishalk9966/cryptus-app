const express = require('express');
const ctrl    = require('../controllers/attendanceRequestController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');
const router  = express.Router();

// ── Student routes ────────────────────────────────────────────────
router.post('/',       protect, authorizeRoles('Student'), ctrl.createRequest);
router.get('/student', protect, authorizeRoles('Student'), ctrl.getStudentRequests);

// ── Teacher routes ────────────────────────────────────────────────
router.get('/teacher',          protect, authorizeRoles('Teacher'), ctrl.getTeacherRequests);
// Support both PUT (legacy) and PATCH (correct REST semantics)
router.put('/teacher/:id/approve',   protect, authorizeRoles('Teacher'), ctrl.approveRequest);
router.put('/teacher/:id/reject',    protect, authorizeRoles('Teacher'), ctrl.rejectRequest);
router.patch('/teacher/:id/approve', protect, authorizeRoles('Teacher'), ctrl.approveRequest);
router.patch('/teacher/:id/reject',  protect, authorizeRoles('Teacher'), ctrl.rejectRequest);
// Legacy paths (kept for backward-compat, same handlers)
router.put('/:id/approve',   protect, authorizeRoles('Teacher'), ctrl.approveRequest);
router.put('/:id/reject',    protect, authorizeRoles('Teacher'), ctrl.rejectRequest);
router.patch('/:id/approve', protect, authorizeRoles('Teacher'), ctrl.approveRequest);
router.patch('/:id/reject',  protect, authorizeRoles('Teacher'), ctrl.rejectRequest);

// ── Admin routes ──────────────────────────────────────────────────
router.get('/admin', protect, authorizeRoles('Admin'), ctrl.getAdminRequests);

module.exports = router;
