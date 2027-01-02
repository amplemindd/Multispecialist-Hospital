const express = require('express');
const router = express.Router();
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const departmentsController = require('./departments.controller');

// GET saare authenticated staff dekh sakte hain
router.use(authenticate);

router.get('/', departmentsController.getAllDepartments);
router.get('/:id', departmentsController.getDepartmentById);

// SUPER_ADMIN and HOSPITAL_ADMIN can create & update departments (including assigning head_staff_id)
router.post('/', authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN'), departmentsController.createDepartment);
router.patch('/:id', authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN'), departmentsController.updateDepartment);

// Only SUPER_ADMIN can permanently delete a department
router.delete('/:id', authorize('SUPER_ADMIN'), departmentsController.deleteDepartment);

module.exports = router;