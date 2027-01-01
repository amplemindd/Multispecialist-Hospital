const { z } = require("zod");

const positiveInteger = (max) =>
  z
    .string()
    .regex(/^[1-9]\d*$/, "Must be a positive integer")
    .transform(Number)
    .pipe(z.number().int().min(1).max(max));

const labStatusEnum = z.enum(["PENDING", "SAMPLE_COLLECTED", "COMPLETED"]);

const labOrderIdSchema = z.object({ id: z.string().uuid() }).strict();

const createLabOrderSchema = z
  .object({
    visit_id: z.string().uuid(),
    patient_id: z.string().uuid(),
    test_name: z.string().trim().min(2).max(150),
    category: z.string().trim().min(2).max(50),
    price: z.coerce.number().min(0).max(999999999.99),
  })
  .strict();

const listLabOrdersSchema = z
  .object({
    page: positiveInteger(1000000).default(1),
    limit: positiveInteger(100).default(20),
    status: labStatusEnum.optional(),
    category: z.string().trim().min(1).max(50).optional(),
    patient_id: z.string().uuid().optional(),
    visit_id: z.string().uuid().optional(),
    search: z.string().trim().min(1).max(100).optional(),
  })
  .strict();

const updateLabStatusSchema = z
  .object({
    status: z.enum(["SAMPLE_COLLECTED", "COMPLETED"]),
  })
  .strict();

const uploadLabReportSchema = z
  .object({
    report_pdf_url: z.string().trim().url("Must be a valid URL"),
  })
  .strict();

module.exports = {
  labOrderIdSchema,
  createLabOrderSchema,
  listLabOrdersSchema,
  updateLabStatusSchema,
  uploadLabReportSchema,
};