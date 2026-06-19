const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const dotenv   = require('dotenv');
const dns      = require('dns');

// Fix for Windows: Node.js's internal DNS resolver (c-ares) sometimes fails to reach
// the system/router DNS server for SRV/TXT record lookups (querySrv ECONNREFUSED),
// even when the OS-level resolver (nslookup) works fine. Forcing Node.js to query
// Google's public DNS directly works around this.
try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    dns.setDefaultResultOrder('ipv4first');
} catch (e) { /* older Node versions don't support this — safe to ignore */ }

// Load .env FIRST before any other imports that read process.env
dotenv.config();

// ── Startup safety checks ─────────────────────────────────────────
// If JWT_SECRET is missing or is the placeholder value, tokens cannot be verified
// and ALL requests will return 401, logging every user out on their next API call.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'replace_this_with_a_long_random_secret_at_least_64_chars') {
    console.error('─────────────────────────────────────────────────────────────────');
    console.error('FATAL: JWT_SECRET is not set in your .env file.');
    console.error('Every request will fail with 401 — users will be logged out.');
    console.error('');
    console.error('Fix:');
    console.error('  1. Copy server/.env.example to server/.env');
    console.error('  2. Set JWT_SECRET to a long random string:');
    console.error('     node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"');
    console.error('  3. Restart the server.');
    console.error('─────────────────────────────────────────────────────────────────');
    process.exit(1); // Hard stop — running without a secret is worse than not running
}

const attendanceRoutes        = require('./routes/attendanceRoutes');
const authRoutes              = require('./routes/authRoutes');
const adminRoutes             = require('./routes/adminRoutes');
const studentRoutes           = require('./routes/studentRoutes');
const teacherRoutes           = require('./routes/teacherRoutes');
const attendanceRequestRoutes = require('./routes/attendanceRequestRoutes');
const { errorHandler, notFound } = require('./middlewares/errorMiddleware');

const app = express();

// ── Middlewares ───────────────────────────────────────────────────
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── Routes ────────────────────────────────────────────────────────
app.use('/api/auth',                authRoutes);
app.use('/api/attendance',          attendanceRoutes);
app.use('/api/admin',               adminRoutes);
app.use('/api/student',             studentRoutes);
app.use('/api/teacher',             teacherRoutes);
app.use('/api/attendance-requests', attendanceRequestRoutes);

// Health check
app.get('/', (req, res) => {
    res.json({ success: true, message: 'Cryptus API is running...' });
});

// 404 handler
app.use(notFound);

// Global error handler (must be last)
app.use(errorHandler);

// ── Database ──────────────────────────────────────────────────────
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/cryptus');
        console.log('✅  MongoDB connected');
        return true;
    } catch (err) {
        console.warn('⚠️  DATABASE OFFLINE — DB Connection error:', err.message);
        return false;
    }
};

const PORT = process.env.PORT || 3000;

// Wait for the DB connection attempt to finish before accepting requests.
// Previously app.listen() ran immediately while connectDB() was still in
// progress (mongoose+SRV/TLS handshake can take several seconds on first
// connect), so early requests (e.g. the very first login attempt) hit
// "buffering timed out" even though the DB connects successfully moments later.
connectDB().then(() => {
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀  Cryptus server running on port ${PORT}`);
    });
});
