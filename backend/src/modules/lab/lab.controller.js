const labService = require("./lab.service");
const {
  labOrderIdSchema,
  createLabOrderSchema,
  listLabOrdersSchema,
  updateLabStatusSchema,
  uploadLabReportSchema,
} = require("./lab.validation");

const asyncHandler = require("../../utils/asyncHandler");
const { sendResponse } = require("../../utils/apiResponse");
const AppError = require("../../utils/AppError");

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

const createLabOrder = asyncHandler(async (req, res) => {
  const data = validate(createLabOrderSchema, req.body);
  const result = await labService.createLabOrder(data, req.user.id, req.ip);
  return sendResponse(res, 201, "Lab order created successfully", result);
});

const getAllLabOrders = asyncHandler(async (req, res) => {
  const filters = validate(listLabOrdersSchema, req.query);
  const result = await labService.listLabOrders(filters);
  return sendResponse(res, 200, "Lab orders retrieved successfully", result);
});

const getLabOrderById = asyncHandler(async (req, res) => {
  const { id } = validate(labOrderIdSchema, req.params);
  const result = await labService.getLabOrderById(id);
  return sendResponse(res, 200, "Lab order retrieved successfully", result);
});

const updateLabStatus = asyncHandler(async (req, res) => {
  const { id } = validate(labOrderIdSchema, req.params);
  const { status } = validate(updateLabStatusSchema, req.body);
  const result = await labService.updateLabStatus(
    id,
    status,
    req.user.id,
    req.ip,
  );
  return sendResponse(
    res,
    200,
    "Lab order status updated successfully",
    result,
  );
});

const uploadLabReport = asyncHandler(async (req, res) => {
  const { id } = validate(labOrderIdSchema, req.params);
  const { report_pdf_url } = validate(uploadLabReportSchema, req.body);
  const result = await labService.uploadLabReport(
    id,
    report_pdf_url,
    req.user.id,
    req.ip,
  );
  return sendResponse(res, 200, "Lab report uploaded successfully", result);
});

module.exports = {
  createLabOrder,
  getAllLabOrders,
  getLabOrderById,
  updateLabStatus,
  uploadLabReport,
};