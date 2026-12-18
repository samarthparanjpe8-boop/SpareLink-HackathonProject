const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

const registerFactory = asyncHandler(async (req, res) => {
  const result = await authService.registerFactory(req.body);
  res.status(201).json({
    success: true,
    data: result,
  });
});

const registerSupplier = asyncHandler(async (req, res) => {
  const result = await authService.registerSupplier(req.body, req.files);
  res.status(201).json({
    success: true,
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const getMe = asyncHandler(async (req, res) => {
  const result = await authService.getCurrentUser(req.user, req.profile);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword({
    token: req.params.token,
    password: req.body.password,
  });
  res.status(200).json({
    success: true,
    ...result,
  });
});

module.exports = {
  registerFactory,
  registerSupplier,
  login,
  getMe,
  forgotPassword,
  resetPassword,
};
