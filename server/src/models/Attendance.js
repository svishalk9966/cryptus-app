const mongoose = require('mongoose');

const AttendanceSchema = new mongoose.Schema({
    studentID: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Student is required'],
    },
    courseID: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: [true, 'Course is required'],
    },
    date: {
        type: Date,
        default: Date.now,
    },
    // approved = present, rejected = absent, pending = marked by student awaiting teacher
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
    },
    // Whether this was marked by teacher directly (manual) or by student request
    markedBy: {
        type: String,
        enum: ['student', 'teacher', 'system'],
        default: 'student',
    },
    // Link to AttendanceRequest if this was created from one
    attendanceRequestId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AttendanceRequest',
        default: null,
    },
}, {
    timestamps: true,
});

// Useful for daily attendance queries
AttendanceSchema.index({ studentID: 1, courseID: 1, date: 1 });

module.exports = mongoose.model('Attendance', AttendanceSchema);
