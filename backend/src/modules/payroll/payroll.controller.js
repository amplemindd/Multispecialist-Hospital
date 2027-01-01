const payrollService = require("./payroll.service");
const {
  generatePayrollSchema, payrollIdSchema, payPayrollSchema,
  listPayrollSchema, mySlipsSchema,
} = require("./payroll.validation");
const asyncHandler = require("../../utils/asyncHandler");
const { sendResponse } = require("../../utils/apiResponse");
const AppError = require("../../utils/AppError");

const validate = (schema, input) => {
  const validation = schema.safeParse(input);
  if (!validation.success) {
    throw new AppError("Validation failed", 400,
      validation.error.issues.map((issue) => ({
        field: issue.path.join("."), message: issue.message,
      })),
    );
  }
  return validation.data;
};

const generatePayroll = asyncHandler(async (req, res) => {
  const data = validate(generatePayrollSchema, req.body);
  const result = await payrollService.generatePayroll(data, req.user.id, req.ip);
  return sendResponse(res, 201, "Payroll generated successfully", result);
});

const getAllPayroll = asyncHandler(async (req, res) => {
  const filters = validate(listPayrollSchema, req.query);
  const result = await payrollService.getAllPayroll(filters);
  return sendResponse(res, 200, "Payroll records retrieved successfully", result);
});

const getPayrollById = asyncHandler(async (req, res) => {
  const { id } = validate(payrollIdSchema, req.params);
  const result = await payrollService.getPayrollById(id);
  return sendResponse(res, 200, "Payroll record retrieved successfully", result);
});

const getMySlips = asyncHandler(async (req, res) => {
  const filters = validate(mySlipsSchema, req.query);
  const result = await payrollService.getMySlips(req.user.id, filters);
  return sendResponse(res, 200, "Salary slips retrieved successfully", result);
});

const markPaid = asyncHandler(async (req, res) => {
  const { id } = validate(payrollIdSchema, req.params);
  // No client-supplied payment amount, status or date.
  validate(payPayrollSchema, req.body ?? {});
  const result = await payrollService.markPaid(id, req.user.id, req.ip);
  return sendResponse(res, 200, "Payroll marked as paid", result);
});

module.exports = { generatePayroll, getAllPayroll, getPayrollById, getMySlips, markPaid };
