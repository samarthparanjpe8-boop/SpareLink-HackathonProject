const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { ROLES } = require('../constants/roles');
const User = require('../models/User');
const Industry = require('../models/Industry');
const FactoryProfile = require('../models/FactoryProfile');
const SupplierProfile = require('../models/SupplierProfile');
const { persistUploadedFile, persistUploadedFiles } = require('../middlewares/upload.middleware');
const { sendPasswordResetEmail } = require('./email.service');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 12;

function signToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

async function assertValidIndustries(industryIds) {
  const uniqueIds = [...new Set(industryIds.map(String))];
  const count = await Industry.countDocuments({
    _id: { $in: uniqueIds },
    isActive: true,
  });

  if (count !== uniqueIds.length) {
    throw new AppError(
      'One or more selected industries do not exist or are inactive',
      400,
      'INVALID_INDUSTRIES'
    );
  }
}

async function populateProfile(role, profileDoc) {
  if (!profileDoc) return null;
  if (role === ROLES.FACTORY) {
    return profileDoc.populate('industries', 'name slug icon subcategories relevantMachinery componentCategories');
  }
  if (role === ROLES.SUPPLIER) {
    return profileDoc.populate('industriesServed', 'name slug icon subcategories relevantMachinery componentCategories');
  }
  return profileDoc;
}

async function registerFactory(payload) {
  const existingUser = await User.findOne({ email: payload.email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS', {
      email: 'Email is already registered',
    });
  }

  await assertValidIndustries(payload.industries);

  const passwordHash = await bcrypt.hash(payload.password, SALT_ROUNDS);

  let createdUser = null;
  try {
    createdUser = await User.create({
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      passwordHash,
      role: ROLES.FACTORY,
    });

    const profile = await FactoryProfile.create({
      userId: createdUser._id,
      companyName: payload.companyName,
      description: payload.description || '',
      industries: payload.industries,
      machinery: payload.machinery || [],
      address: payload.address,
      city: payload.city,
      state: payload.state,
      pinCode: payload.pinCode,
      location: {
        type: 'Point',
        coordinates: payload.coordinates,
      },
      procurementPreferences: payload.procurementPreferences || {},
    });

    await populateProfile(ROLES.FACTORY, profile);
    const token = signToken(createdUser);

    return {
      token,
      user: createdUser.toJSON(),
      profile: profile.toJSON(),
    };
  } catch (error) {
    if (createdUser?._id) {
      await User.findByIdAndDelete(createdUser._id).catch(() => {});
    }
    throw error;
  }
}

async function registerSupplier(payload, files = {}) {
  const existingUser = await User.findOne({ email: payload.email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS', {
      email: 'Email is already registered',
    });
  }

  await assertValidIndustries(payload.industriesServed);

  let logoUrl = payload.logoUrl;
  if (files?.logo?.[0]) {
    const uploadedLogo = await persistUploadedFile(files.logo[0], 'supplier-logos');
    logoUrl = uploadedLogo?.url;
  }

  const verificationDocuments = [];
  if (Array.isArray(files?.verificationDocuments) && files.verificationDocuments.length > 0) {
    const uploadedDocs = await persistUploadedFiles(files.verificationDocuments, 'supplier-docs');
    files.verificationDocuments.forEach((file, index) => {
      if (uploadedDocs[index]?.url) {
        verificationDocuments.push({
          label: file.originalname || `Document ${index + 1}`,
          url: uploadedDocs[index].url,
        });
      }
    });
  }

  const passwordHash = await bcrypt.hash(payload.password, SALT_ROUNDS);

  let createdUser = null;
  try {
    createdUser = await User.create({
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      passwordHash,
      role: ROLES.SUPPLIER,
    });

    const profile = await SupplierProfile.create({
      userId: createdUser._id,
      businessName: payload.businessName,
      description: payload.description || '',
      supplierType: payload.supplierType,
      industriesServed: payload.industriesServed,
      machinerySupported: payload.machinerySupported || [],
      componentCategories: payload.componentCategories || [],
      brandsSupported: payload.brandsSupported || [],
      servicesOffered: payload.servicesOffered || [],
      address: payload.address,
      city: payload.city,
      state: payload.state,
      pinCode: payload.pinCode,
      location: {
        type: 'Point',
        coordinates: payload.coordinates,
      },
      gstNumber: payload.gstNumber,
      logoUrl,
      verificationDocuments,
      verificationStatus: verificationDocuments.length > 0 ? 'pending' : 'unverified',
    });

    await populateProfile(ROLES.SUPPLIER, profile);
    const token = signToken(createdUser);

    return {
      token,
      user: createdUser.toJSON(),
      profile: profile.toJSON(),
    };
  } catch (error) {
    if (createdUser?._id) {
      await User.findByIdAndDelete(createdUser._id).catch(() => {});
    }
    throw error;
  }
}

async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.role === ROLES.ADMIN) {
    throw new AppError(
      'Admin login is disabled on marketplace auth. The singular admin is configured from the backend only.',
      403,
      'ADMIN_LOGIN_DISABLED'
    );
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  let profile = null;
  if (user.role === ROLES.FACTORY) {
    profile = await FactoryProfile.findOne({ userId: user._id });
  } else if (user.role === ROLES.SUPPLIER) {
    profile = await SupplierProfile.findOne({ userId: user._id });
  }

  await populateProfile(user.role, profile);
  const token = signToken(user);

  return {
    token,
    user: user.toJSON(),
    profile: profile ? profile.toJSON() : null,
  };
}

async function getCurrentUser(user, profile) {
  await populateProfile(user.role, profile);
  return {
    user: user.toJSON(),
    profile: profile ? profile.toJSON() : null,
  };
}

async function forgotPassword({ email }) {
  const genericResponse = {
    message: 'If an account with that email exists, a password reset link has been sent.',
  };

  const user = await User.findOne({ email });
  if (!user || !user.isActive || user.role === ROLES.ADMIN) {
    return genericResponse;
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordTokenHash = tokenHash;
  user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  const baseClientUrl = (env.CLIENT_ORIGIN || 'http://localhost:5173').replace(/\/+$/, '');
  const resetUrl = `${baseClientUrl}/reset-password/${rawToken}`;

  try {
    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });
  } catch (err) {
    if (env.NODE_ENV !== 'test') {
      console.error('[Email] Failed to send password reset email:', err.message);
    }
  }

  return genericResponse;
}

async function resetPassword({ token, password }) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
    isActive: true,
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user || user.role === ROLES.ADMIN) {
    throw new AppError('Invalid or expired password reset token', 400, 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  return {
    message: 'Password has been reset successfully. You can now log in.',
  };
}

module.exports = {
  SALT_ROUNDS,
  signToken,
  assertValidIndustries,
  populateProfile,
  registerFactory,
  registerSupplier,
  loginUser,
  getCurrentUser,
  forgotPassword,
  resetPassword,
};
