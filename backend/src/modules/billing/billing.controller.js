const service = require("./billing.service");
const schemas = require("./billing.validation");
const asyncHandler = require("../../utils/asyncHandler");
const { sendResponse } = require("../../utils/apiResponse");
const AppError = require("../../utils/AppError");
const parse = (schema, value) => {
  const result = schema.safeParse(value);
  if (!result.success) throw new AppError("Validation failed", 400,
    result.error.issues.map(issue => ({ field: issue.path.join("."), message: issue.message })));
  return result.data;
};
const id = req => parse(schemas.idSchema, req.params).id;
const getBillableVisits = asyncHandler(async (req,res) => sendResponse(res,200,"Billable visits retrieved successfully",
  await service.getBillableVisits(parse(schemas.billableVisitsQuery,req.query),req.user)));
const createInvoice = asyncHandler(async (req,res) => sendResponse(res,201,"Invoice generated successfully",
  await service.createInvoice(parse(schemas.createInvoiceSchema,req.body),req.user,req.ip)));
const getAllInvoices = asyncHandler(async (req,res) => sendResponse(res,200,"Invoices retrieved successfully",
  await service.getAllInvoices(parse(schemas.listInvoicesSchema,req.query),req.user)));
const getInvoiceById = asyncHandler(async (req,res) => sendResponse(res,200,"Invoice retrieved successfully",
  await service.getInvoiceById(id(req),req.user)));
const updateInvoice = asyncHandler(async (req,res) => sendResponse(res,200,"Invoice updated successfully",
  await service.updateInvoice(id(req),parse(schemas.updateInvoiceSchema,req.body),req.user,req.ip)));
const recordPayment = asyncHandler(async (req,res) => {
  const result = await service.recordPayment(id(req),parse(schemas.recordPaymentSchema,req.body),req.user,req.ip);
  return sendResponse(res,200,result.idempotent_replay ? "Payment already recorded" : "Payment recorded successfully",result);
});
const cancelInvoice = asyncHandler(async (req,res) => sendResponse(res,200,"Invoice cancelled successfully",
  await service.cancelInvoice(id(req),parse(schemas.cancelInvoiceSchema,req.body),req.user,req.ip)));
module.exports = { getBillableVisits, createInvoice, getAllInvoices, getInvoiceById, updateInvoice, recordPayment, cancelInvoice };
