const express = require('express');
const router = express.Router();
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const departmentsController = require('./departments.controller');

// GET saare authenticated staff dekh sakte hain, CRUD sirf SUPER_ADMIN
router.use(authenticate);

router.get('/', departmentsController.getAllDepartments);
router.get('/:id', departmentsController.getDepartmentById);

router.post('/', authorize('SUPER_ADMIN'), departmentsController.createDepartment);
router.patch('/:id', authorize('SUPER_ADMIN'), departmentsController.updateDepartment);
router.delete('/:id', authorize('SUPER_ADMIN'), departmentsController.deleteDepartment);

module.exports = router;