const { z } = require("zod");
const uuid = z.string().uuid();
const amount = z.union([z.string(), z.number().finite()]).transform(String)
  .pipe(z.string().regex(/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/, "Use non-negative amount with at most two decimal places"));
const pageNumber = (max) => z.string().regex(/^[1-9]\d*$/).transform(Number)
  .pipe(z.number().int().min(1).max(max));
const pageFields = { page: pageNumber(1000000).optional(), limit: pageNumber(100).optional() };
const status = z.enum(["DRAFT", "PARTIAL", "PAID", "CANCELLED"]);
const idSchema = z.object({ id: uuid }).strict();
const billableVisitsQuery = z.object({
  ...pageFields, patient_id: uuid.optional(), visit_type: z.enum(["OPD", "IPD", "EMERGENCY"]).optional(),
  search: z.string().trim().min(1).max(150).optional(),
}).strict();
const listInvoicesSchema = z.object({
  ...pageFields, patient_id: uuid.optional(), visit_id: uuid.optional(), status: status.optional(),
  search: z.string().trim().min(1).max(150).optional(),
}).strict();
const createInvoiceSchema = z.object({
  visit_id: uuid,
  subtotal: amount,
  discount: amount.optional(),
  tax: amount.optional(),
  discount_reason: z.string().trim().min(1).max(500).optional(),
}).strict();
const updateInvoiceSchema = z.object({
  subtotal: amount.optional(), discount: amount.optional(), tax: amount.optional(),
  discount_reason: z.string().trim().min(1).max(500).optional(),
}).strict().refine(data => ["subtotal","discount","tax"].some(k => Object.hasOwn(data,k)), "Provide at least one amount to update");

const recordPaymentSchema = z.object({
  request_id: uuid,
  amount,
  mode: z.enum(["CASH","UPI","CARD"]),
  ref: z.string().trim().min(1).max(150).optional(),
}).strict().superRefine((data, ctx) => {
  if (data.mode !== "CASH" && !data.ref) ctx.addIssue({ code:"custom",path:["ref"],message:"Payment reference is required for UPI/CARD" });
});
const cancelInvoiceSchema = z.object({
  reason: z.string().trim().min(1).max(500),
}).strict();
module.exports = { idSchema, billableVisitsQuery, listInvoicesSchema, createInvoiceSchema, updateInvoiceSchema, recordPaymentSchema, cancelInvoiceSchema };
