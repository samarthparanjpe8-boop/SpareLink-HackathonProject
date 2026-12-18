const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { ROLES } = require('../constants/roles');
const User = require('../models/User');
const FactoryProfile = require('../models/FactoryProfile');
const SupplierProfile = require('../models/SupplierProfile');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

async function loadUserProfile(user) {
  if (user.role === ROLES.FACTORY) {
    return FactoryProfile.findOne({ userId: user._id });
  }
  if (user.role === ROLES.SUPPLIER) {
    return SupplierProfile.findOne({ userId: user._id });
  }
  return null;
}

const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication token is required', 401, 'UNAUTHORIZED');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is required', 401, 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Authentication token has expired', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid authentication token', 401, 'INVALID_TOKEN');
  }

  const user = await User.findById(decoded.userId);
  if (!user || !user.isActive) {
    throw new AppError('User account is inactive or no longer exists', 401, 'UNAUTHORIZED');
  }

  const profile = await loadUserProfile(user);
  req.user = user;
  req.profile = profile;
  next();
});

function authorize(...allowedRoles) {
  return function roleGuard(req, _res, next) {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required role: ${allowedRoles.join(' or ')}`,
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}

module.exports = {
  protect,
  authorize,
  loadUserProfile,
};
