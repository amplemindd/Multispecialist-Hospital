const auditLogsService = require("./audit-logs.service");
const {
  auditLogIdSchema,
  listAuditLogsSchema,
} = require("./audit-logs.validation");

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

const getAllAuditLogs = asyncHandler(async (req, res) => {
  const filters = validate(listAuditLogsSchema, req.query);
  const result = await auditLogsService.listAuditLogs(filters);
  return sendResponse(res, 200, "Audit logs retrieved successfully", result);
});

const getAuditLogById = asyncHandler(async (req, res) => {
  const { id } = validate(auditLogIdSchema, req.params);
  const result = await auditLogsService.getAuditLogById(id);
  return sendResponse(res, 200, "Audit log retrieved successfully", result);
});

module.exports = {
  getAllAuditLogs,
  getAuditLogById,
};