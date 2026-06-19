const mongoose = require('mongoose');

const CourseSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Course title is required'],
        trim: true,
    },
    description: {
        type: String,
        default: '',
    },
    subject: {
        type: String,
        default: '',
    },
    // Teacher assigned to this course
    teacherID: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    // Students enrolled in this course
    enrolledStudents: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    }],
    // ── Feature 4: Course Duration Management ──────────────────────
    startDate: {
        type: Date,
        default: null,
    },
    endDate: {
        type: Date,
        default: null,
    },
    durationType: {
        type: String,
        enum: ['Days', 'Weeks', 'Months', null],
        default: null,
    },
    durationValue: {
        type: Number,
        default: null,
    },
    totalClasses: {
        type: Number,
        default: 0,
    },
    attendanceRequirementPercentage: {
        type: Number,
        default: 75,
        min: 0,
        max: 100,
    },
}, {
    timestamps: true,
});

module.exports = mongoose.model('Course', CourseSchema);
