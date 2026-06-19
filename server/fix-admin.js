/**
 * fix-admin.js — Run this ONCE if admin gets "Admin access only" error.
 *
 * What it does:
 *   1. Finds user with email admin@cryptus.in (or first Admin-role user)
 *   2. Forces role='Admin', status='active', isApproved=true, isEnabled=true
 *   3. Prints the result
 *
 * Usage:
 *   node fix-admin.js
 *   node fix-admin.js --email youradmin@email.com
 */

const mongoose = require('mongoose');
const dotenv   = require('dotenv');
dotenv.config();

const User = require('./src/models/User');

const email = process.argv.includes('--email')
    ? process.argv[process.argv.indexOf('--email') + 1]
    : 'admin@cryptus.in';

async function run() {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/cryptus');
    console.log('MongoDB connected');

    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
        // Try finding any user with role Admin
        user = await User.findOne({ role: 'Admin' });
    }

    if (!user) {
        console.error(`❌ No user found with email "${email}" and no Admin role user exists.`);
        console.error('   Run: node seed.js   to create the default admin.');
        process.exit(1);
    }

    const before = { email: user.email, role: user.role, status: user.status, isApproved: user.isApproved, isEnabled: user.isEnabled };

    user.role       = 'Admin';
    user.status     = 'active';
    user.isApproved = true;
    user.isEnabled  = true;
    await user.save();

    console.log('\n✅ Admin user fixed!');
    console.log('   Before:', before);
    console.log('   After: ', { email: user.email, role: user.role, status: user.status, isApproved: user.isApproved, isEnabled: user.isEnabled });
    console.log('\n⚠️  IMPORTANT: Log out and log back in — old tokens encode the old role.');
    console.log('   Login: admin@cryptus.in / (your password)\n');

    process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
