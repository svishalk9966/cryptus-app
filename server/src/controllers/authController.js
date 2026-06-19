const User   = require('../models/User');
const jwt    = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const generateToken = (id, role) =>
    jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const ok = (res, code, message, data = {}) =>
    res.status(code).json({ success: true, message, data });

// ── REGISTER ─────────────────────────────────────────────────────
exports.registerUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        if (!name || !email || !password || !role)
            return res.status(400).json({ success: false, message: 'All fields are required' });
        if (role === 'Admin')
            return res.status(403).json({ success: false, message: 'Admin registration not allowed' });
        if (!['Student', 'Teacher'].includes(role))
            return res.status(400).json({ success: false, message: 'Role must be Student or Teacher' });
        if (password.length < 6)
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
        if (await User.findOne({ email: email.toLowerCase() }))
            return res.status(400).json({ success: false, message: 'Email already registered' });

        const hashed = await bcrypt.hash(password, 10);
        const user = await User.create({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password: hashed,
            role,
            status: 'pending',
            isApproved: false,
        });

        ok(res, 201, 'Registration successful! Awaiting admin approval.', {
            _id: user._id, name: user.name, email: user.email, role: user.role, status: user.status,
        });
    } catch (e) {
        console.error('registerUser error:', e);
        if (e.code === 11000)
            return res.status(400).json({ success: false, message: 'Email already registered' });
        res.status(500).json({ success: false, message: e.message });
    }
};

// ── LOGIN ─────────────────────────────────────────────────────────
exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password)
            return res.status(400).json({ success: false, message: 'Email and password required' });

        // Find user
        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            console.log(`Login failed - user not found: ${email}`);
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            console.log(`Login failed - wrong password for: ${email}`);
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        // Admin always allowed
        if (user.role !== 'Admin') {
            if (user.status === 'pending')
                return res.status(403).json({ success: false, message: 'Your account is pending admin approval.', status: 'pending' });
            if (user.status === 'rejected')
                return res.status(403).json({ success: false, message: 'Your registration was rejected. Contact admin.', status: 'rejected' });
            if (!user.isEnabled)
                return res.status(403).json({ success: false, message: 'Your account is disabled. Contact admin.', status: 'disabled' });
        }

        console.log(`✅ Login success: ${user.email} | Role: ${user.role}`);

        ok(res, 200, 'Login successful', {
            _id:    user._id,
            name:   user.name,
            email:  user.email,
            role:   user.role,
            status: user.status,
            avatar: user.avatar,
            token:  generateToken(user._id, user.role),
        });
    } catch (e) {
        console.error('loginUser error:', e);
        res.status(500).json({ success: false, message: e.message });
    }
};

// ── GET ME ────────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        ok(res, 200, 'Profile fetched', user);
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

// ── UPDATE PROFILE ────────────────────────────────────────────────
exports.updateProfile = async (req, res) => {
    try {
        const { name, phone, bio, avatar } = req.body;
        const updates = {};
        if (name   !== undefined) updates.name   = name;
        if (phone  !== undefined) updates.phone  = phone;
        if (bio    !== undefined) updates.bio    = bio;
        if (avatar !== undefined) updates.avatar = avatar;
        const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select('-password');
        ok(res, 200, 'Profile updated', user);
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

// ── CHANGE PASSWORD ───────────────────────────────────────────────
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword)
            return res.status(400).json({ success: false, message: 'Both passwords required' });
        if (newPassword.length < 6)
            return res.status(400).json({ success: false, message: 'New password min 6 characters' });

        const user = await User.findById(req.user.id);
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch)
            return res.status(401).json({ success: false, message: 'Current password is incorrect' });

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();
        ok(res, 200, 'Password changed successfully');
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};
