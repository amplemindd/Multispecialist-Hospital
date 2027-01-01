const asyncHandler = require('../../utils/asyncHandler');
const usersService = require('./users.service');

const getAllUsers = asyncHandler(async (req, res) => {
  const { role, status, search } = req.query;
  const users = await usersService.getAllUsers({ role, status, search });
  return res.status(200).json({
    success: true,
    message: 'Users fetched successfully',
    data: users,
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await usersService.getUserById(req.params.id);
  return res.status(200).json({
    success: true,
    message: 'User fetched successfully',
    data: user,
  });
});

const createUser = asyncHandler(async (req, res) => {
  const user = await usersService.createUser(req.body || {}, req.user.id);
  return res.status(201).json({
    success: true,
    message: 'User created successfully',
    data: user,
  });
});

const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body || {};
  const user = await usersService.updateUserRole(req.params.id, role, req.user.id);
  return res.status(200).json({
    success: true,
    message: 'User role updated successfully',
    data: user,
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  const user = await usersService.updateUserStatus(req.params.id, status, req.user.id);
  return res.status(200).json({
    success: true,
    message: 'User status updated successfully',
    data: user,
  });
});

const updateUserFloors = asyncHandler(async (req, res) => {
  const { allowed_floor_ids } = req.body || {};
  const user = await usersService.updateUserFloors(
    req.params.id,
    allowed_floor_ids,
    req.user.id
  );
  return res.status(200).json({
    success: true,
    message: 'User floor access updated successfully',
    data: user,
  });
});

const resetUserPassword = asyncHandler(async (req, res) => {
  const { newPassword } = req.body || {};
  const user = await usersService.resetUserPassword(req.params.id, newPassword, req.user.id);
  return res.status(200).json({
    success: true,
    message: 'User password reset successfully',
    data: user,
  });
});

const unlockUser = asyncHandler(async (req, res) => {
  const user = await usersService.unlockUser(req.params.id, req.user.id);
  return res.status(200).json({
    success: true,
    message: 'User account unlocked successfully',
    data: user,
  });
});

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUserRole,
  updateUserStatus,
  updateUserFloors,
  resetUserPassword,
  unlockUser,
};