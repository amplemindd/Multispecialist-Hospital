const authService = require('./auth.service');
const asyncHandler = require('../../utils/asyncHandler');
const { sendResponse } = require('../../utils/apiResponse');

const login = asyncHandler(async (req, res) => {
  const result = await authService.login({
    email: req.body.email,
    password: req.body.password,
    device_info: req.headers['user-agent'],
    ip_address: req.ip,
  });
  sendResponse(res, 200, 'Login successful', result);
});

const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refresh(req.body.refreshToken);
  sendResponse(res, 200, 'Token refreshed', result);
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.body.refreshToken);
  sendResponse(res, 200, 'Logged out successfully');
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  sendResponse(res, 200, 'User profile fetched', user);
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user.id, {
    currentPassword: req.body.currentPassword,
    newPassword: req.body.newPassword,
  });
  sendResponse(res, 200, 'Password changed successfully. Please login again.');
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  sendResponse(res, 200, result.message, result.resetToken ? { resetToken: result.resetToken } : null);
});

const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword({
    token: req.body.token,
    newPassword: req.body.newPassword,
  });
  sendResponse(res, 200, 'Password reset successful. Please login with your new password.');
});

module.exports = {
  login,
  refresh,
  logout,
  getMe,
  changePassword,
  forgotPassword,
  resetPassword,
};