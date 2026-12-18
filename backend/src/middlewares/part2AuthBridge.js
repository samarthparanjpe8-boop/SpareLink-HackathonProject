const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { Part2Error } = require('../utils/part2Helpers');

function tryLoadCoreAuthMiddleware() {
  const coreAuthPath = path.join(__dirname, 'auth.middleware.js');
  if (fs.existsSync(coreAuthPath)) {
    // eslint-disable-next-line global-require, import/no-dynamic-require
    return require(coreAuthPath);
  }
  return null;
}

/**
 * Fallback JWT protection used only before Part 1's auth.middleware.js is merged.
 * Strictly verifies Bearer JWT and loads active User + role-scoped profile from MongoDB.
 */
async function standaloneProtect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new Part2Error('Authentication required. Provide a Bearer token.', 401, 'UNAUTHORIZED'));
    }

    const token = authHeader.slice(7).trim();
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return next(new Part2Error('Server JWT configuration missing.', 500, 'SERVER_CONFIG_ERROR'));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch {
      return next(new Part2Error('Invalid or expired authentication token.', 401, 'INVALID_TOKEN'));
    }

    const User = mongoose.model('User');
    const user = await User.findById(decoded.userId).lean();
    if (!user || user.isActive === false) {
      return next(new Part2Error('User account not found or inactive.', 401, 'ACCOUNT_INACTIVE'));
    }

    let profile = null;
    if (user.role === 'factory') {
      const FactoryProfile = mongoose.model('FactoryProfile');
      profile = await FactoryProfile.findOne({ userId: user._id }).lean();
    } else if (user.role === 'supplier') {
      const SupplierProfile = mongoose.model('SupplierProfile');
      profile = await SupplierProfile.findOne({ userId: user._id }).lean();
    }

    if ((user.role === 'factory' || user.role === 'supplier') && !profile) {
      return next(new Part2Error('Organisation profile not found for authenticated user.', 403, 'PROFILE_MISSING'));
    }

    req.user = user;
    req.profile = profile;
    return next();
  } catch (err) {
    return next(err);
  }
}

function standaloneAuthorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        new Part2Error(
          `Access denied. Allowed roles: ${allowedRoles.join(', ')}.`,
          403,
          'FORBIDDEN_ROLE'
        )
      );
    }
    return next();
  };
}

function protect(req, res, next) {
  const core = tryLoadCoreAuthMiddleware();
  if (core && typeof core.protect === 'function') {
    return core.protect(req, res, (err) => {
      if (err) return next(err);
      if (
        (req.user?.role === 'factory' || req.user?.role === 'supplier') &&
        !req.profile
      ) {
        return next(
          new Part2Error(
            'Organisation profile not found for authenticated user.',
            403,
            'PROFILE_MISSING'
          )
        );
      }
      return next();
    });
  }
  return standaloneProtect(req, res, next);
}

function authorize(...roles) {
  const core = tryLoadCoreAuthMiddleware();
  if (core && typeof core.authorize === 'function') {
    return core.authorize(...roles);
  }
  return standaloneAuthorize(...roles);
}

module.exports = {
  protect,
  authorize,
};
