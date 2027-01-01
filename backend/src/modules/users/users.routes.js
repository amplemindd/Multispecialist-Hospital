const express = require('express');
const router = express.Router();
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const usersController = require('./users.controller');

// Saare user-management routes sirf SUPER_ADMIN ke liye
router.use(authenticate, authorize('SUPER_ADMIN'));

router.get('/', usersController.getAllUsers);
router.get('/:id', usersController.getUserById);
router.post('/', usersController.createUser);
router.patch('/:id/role', usersController.updateUserRole);
router.patch('/:id/status', usersController.updateUserStatus);
router.patch('/:id/floors', usersController.updateUserFloors);
router.patch('/:id/reset-password', usersController.resetUserPassword);
router.patch('/:id/unlock', usersController.unlockUser);

module.exports = router;