const mongoose = require('mongoose');

/**
 * AttendanceRequest — Student manually requests attendance for a missed class.
 * Teacher assigned to the course reviews and approves/rejects.
 */
const AttendanceRequestSchema = new mongoose.Schema({
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Student is required'],
    },
    teacherId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Teacher is required'],
    },
    courseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: [true, 'Course is required'],
    },
    attendanceDate: {
        type: Date,
        required: [true, 'Attendance date is required'],
    },
    status: {
        type: String,
        enum: ['Pending', 'Approved', 'Rejected'],
        default: 'Pending',
    },
    reason: {
        type: String,
        default: '',
        maxlength: [500, 'Reason cannot exceed 500 characters'],
    },
    approvedAt: {
        type: Date,
        default: null,
    },
    rejectedAt: {
        type: Date,
        default: null,
    },
    teacherNote: {
        type: String,
        default: '',
    },
}, {
    timestamps: true,
});

// Unique constraint: one request per student per course per date
AttendanceRequestSchema.index(
    { studentId: 1, courseId: 1, attendanceDate: 1 },
    { unique: true }
);

// For quick teacher-side queries
AttendanceRequestSchema.index({ teacherId: 1, status: 1 });
// For quick student-side queries
AttendanceRequestSchema.index({ studentId: 1, status: 1 });

module.exports = mongoose.model('AttendanceRequest', AttendanceRequestSchema);
