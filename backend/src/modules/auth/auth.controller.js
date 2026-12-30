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

module.exports = { login, refresh, logout, getMe };