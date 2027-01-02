const staffService = require("./staff.service");
const {
  createStaffSchema,
  staffIdSchema,
  listStaffSchema,
  updateStaffSchema,
} = require("./staff.validation");

const asyncHandler = require("../../utils/asyncHandler");
const { sendResponse } = require("../../utils/apiResponse");
const AppError = require("../../utils/AppError");

// Reuse one validation/error format for body, route parameters and query.
const validate = (schema, input) => {
  const validation = schema.safeParse(input);
  if (!validation.success) {
    const errors = validation.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    throw new AppError("Validation failed", 400, errors);
  }
  return validation.data;
};

const createStaff = asyncHandler(async (req, res) => {
  const data = validate(createStaffSchema, req.body);
  const result = await staffService.createStaff(data, req.user.id, req.ip);
  return sendResponse(res, 201, "Staff registered successfully", result);
});

const getAllStaff = asyncHandler(async (req, res) => {
  const filters = validate(listStaffSchema, req.query);
  const result = await staffService.getAllStaff(filters, req.user);
  return sendResponse(res, 200, "Staff retrieved successfully", result);
});

const getStaffById = asyncHandler(async (req, res) => {
  const { id } = validate(staffIdSchema, req.params);
  const result = await staffService.getStaffById(id, req.user);
  return sendResponse(res, 200, "Staff retrieved successfully", result);
});

const updateStaff = asyncHandler(async (req, res) => {
  const { id } = validate(staffIdSchema, req.params);
  const data = validate(updateStaffSchema, req.body);
  const result = await staffService.updateStaff(id, data, req.user.id, req.ip);
  return sendResponse(res, 200, "Staff updated successfully", result);
});

const deleteStaff = asyncHandler(async (req, res) => {
  const { id } = validate(staffIdSchema, req.params);
  const result = await staffService.deleteStaff(id, req.user.id, req.ip);
  return sendResponse(res, 200, "Staff terminated successfully", result);
});

module.exports = {
  createStaff,
  getAllStaff,
  getStaffById,
  updateStaff,
  deleteStaff,
};