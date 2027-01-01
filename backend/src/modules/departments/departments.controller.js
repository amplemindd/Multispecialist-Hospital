const asyncHandler = require('../../utils/asyncHandler');
const departmentsService = require('./departments.service');

const getAllDepartments = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const departments = await departmentsService.getAllDepartments({ search });
  return res.status(200).json({
    success: true,
    message: 'Departments fetched successfully',
    data: departments,
  });
});

const getDepartmentById = asyncHandler(async (req, res) => {
  const department = await departmentsService.getDepartmentById(req.params.id);
  return res.status(200).json({
    success: true,
    message: 'Department fetched successfully',
    data: department,
  });
});

const createDepartment = asyncHandler(async (req, res) => {
  const department = await departmentsService.createDepartment(req.body || {}, req.user.id);
  return res.status(201).json({
    success: true,
    message: 'Department created successfully',
    data: department,
  });
});

const updateDepartment = asyncHandler(async (req, res) => {
  const department = await departmentsService.updateDepartment(
    req.params.id,
    req.body || {},
    req.user.id
  );
  return res.status(200).json({
    success: true,
    message: 'Department updated successfully',
    data: department,
  });
});

const deleteDepartment = asyncHandler(async (req, res) => {
  const result = await departmentsService.deleteDepartment(req.params.id, req.user.id);
  return res.status(200).json({
    success: true,
    message: 'Department deleted successfully',
    data: result,
  });
});

module.exports = {
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};