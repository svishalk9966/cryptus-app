const mongoose = require('mongoose');

const ClassScheduleSchema = new mongoose.Schema({
    courseID: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: true,
    },
    teacherID: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    date: {
        type: String, // 'YYYY-MM-DD'
        required: true,
    },
    // 'scheduled' = yellow (default), 'conducted' = green, 'cancelled' = red, 'missed' = teacher didn't act in time (grey)
    status: {
        type: String,
        enum: ['scheduled', 'conducted', 'cancelled', 'missed'],
        default: 'scheduled',
    },
}, { timestamps: true });

ClassScheduleSchema.index({ courseID: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('ClassSchedule', ClassScheduleSchema);
