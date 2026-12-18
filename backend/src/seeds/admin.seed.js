const bcrypt = require('bcrypt');
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const { ROLES } = require('../constants/roles');
const User = require('../models/User');
const { signToken, SALT_ROUNDS } = require('../services/auth.service');

/**
 * Ensures at most ONE singular admin exists in MongoDB, configured strictly from
 * backend environment variables (ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME).
 * Never exposed to frontend registration or public login.
 */
async function ensureSingleAdmin({
  name = env.ADMIN_NAME,
  email = env.ADMIN_EMAIL,
  password = env.ADMIN_PASSWORD,
} = {}) {
  if (!email || !password || password.length < 8) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD (>= 8 chars) must be set in backend/.env to configure the singular admin.'
    );
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const existingAdmin = await User.findOne({ role: ROLES.ADMIN });

  if (existingAdmin) {
    existingAdmin.name = name || existingAdmin.name;
    existingAdmin.email = email.toLowerCase();
    existingAdmin.passwordHash = passwordHash;
    existingAdmin.isActive = true;
    await existingAdmin.save();
    return existingAdmin;
  }

  return User.create({
    name: name || 'SpareLink System Admin',
    email: email.toLowerCase(),
    phone: '0000000000',
    passwordHash,
    role: ROLES.ADMIN,
    isActive: true,
  });
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await User.init();
      const admin = await ensureSingleAdmin();
      console.log(`[Admin] Singular backend admin configured: ${admin.email} (${admin._id})`);
      if (process.argv.includes('--token')) {
        console.log('[Admin] Backend API JWT:', signToken(admin));
      }
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('[Admin] Failed:', err.message);
      await disconnectDB().catch(() => {});
      process.exit(1);
    }
  })();
}

module.exports = { ensureSingleAdmin };
