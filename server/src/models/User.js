const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        // minlength NAHI rakhte - bcrypt hash store hota hai (60+ chars)
        // Validation controller mein hoti hai plain text pe
    },
    role: {
        type: String,
        enum: ['Admin', 'Teacher', 'Student'],
        default: 'Student',
    },
    status: {
        type: String,
        enum: ['pending', 'active', 'rejected'],
        default: 'pending',
    },
    isApproved: { type: Boolean, default: false },
    isEnabled:  { type: Boolean, default: true  },
    phone:      { type: String,  default: ''    },
    bio:        { type: String,  default: ''    },
    avatar:     { type: String,  default: ''    },
    enrolledCourses:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course'        }],
    teachingCourses:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course'        }],
    requestedCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CourseRequest' }],
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
