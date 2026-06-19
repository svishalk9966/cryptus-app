const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const dotenv   = require('dotenv');
const dns      = require('dns');

// Same fix as server.js: Node's internal DNS resolver sometimes fails to
// reach the system/router DNS server for SRV record lookups (the Atlas
// connection string uses mongodb+srv://, which requires an SRV lookup),
// even though the OS-level resolver works fine. Forcing Node to use
// Google's public DNS directly works around this. This MUST run before
// mongoose.connect() is called.
try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    dns.setDefaultResultOrder('ipv4first');
} catch (e) { /* older Node versions don't support this — safe to ignore */ }

dotenv.config();

const User       = require('./src/models/User');
const Course     = require('./src/models/Course');
const Attendance = require('./src/models/Attendance');
const CourseRequest = require('./src/models/CourseRequest');

async function seed() {
    await User.deleteMany({});
    await Course.deleteMany({});
    await Attendance.deleteMany({});
    await CourseRequest.deleteMany({});

    const hash = await bcrypt.hash('password123', 10);

    await User.create({
        name:      'Cryptus Admin',
        email:     'admin@cryptus.in',
        password:  hash,
        role:      'Admin',
        status:    'active',
        isApproved: true,
        isEnabled:  true,
    });

    console.log('\n✅ Seed complete!');
    console.log('👑 Admin: admin@cryptus.in / password123\n');
    process.exit();
}

// ── FIX: previously mongoose.connect() was fired-and-forgotten (only .then/.catch,
// never awaited) while seed() ran immediately afterwards. This created a race
// condition — seed() could start querying before the Atlas SRV lookup/connection
// had actually finished, intermittently surfacing as a misleading ECONNREFUSED.
// Now we explicitly await the connection before running any seed operations. ──
(async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/cryptus');
        console.log('MongoDB connected');
        await seed();
    } catch (e) {
        console.error('Seed failed:', e.message);
        process.exit(1);
    }
})();
