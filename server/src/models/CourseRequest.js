const mongoose = require('mongoose');

/**
 * CourseRequest — Teacher requests to teach a course.
 * Admin can approve/reject the request.
 */
const CourseRequestSchema = new mongoose.Schema({
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: true,
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
    },
    // Admin who handled the request
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    reviewedAt: {
        type: Date,
        default: null,
    },
    message: {
        type: String,
        default: '',
    },
}, {
    timestamps: true,
});

// Ensure a teacher can only have one pending request per course
CourseRequestSchema.index({ teacher: 1, course: 1 }, { unique: true });

module.exports = mongoose.model('CourseRequest', CourseRequestSchema);
