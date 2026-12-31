const { z } = require("zod");

const monthYearSchema = z.string()
  .regex(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/, "Use YYYY-MM format");

const moneySchema = z.number().min(0).max(9999999999.99).multipleOf(0.01);

const positiveInteger = (max) => z.string()
  .regex(/^[1-9]\d*$/, "Must be a positive integer")
  .transform(Number)
  .pipe(z.number().int().min(1).max(max));

const generatePayrollSchema = z.object({
  staff_id: z.string().uuid(),
  month_year: monthYearSchema,
  deductions: moneySchema.default(0),
  // Optional approved base amount; mandatory for mid-month joiners.
  base_payable: moneySchema.optional(),
  // Approved eligible OPD revenue, not total hospital invoice revenue.
  // Required only for COMMISSION doctors; zero is valid.
  eligible_opd_revenue: moneySchema.optional(),
}).strict();

const payrollIdSchema = z.object({ id: z.string().uuid() }).strict();
const payPayrollSchema = z.object({}).strict();

const commonListFields = {
  page: positiveInteger(1000000).default(1),
  limit: positiveInteger(100).default(20),
  month_year: monthYearSchema.optional(),
  payment_status: z.enum(["PENDING", "PAID"]).optional(),
};

const listPayrollSchema = z.object({
  ...commonListFields,
  staff_id: z.string().uuid().optional(),
}).strict();

// Never accept staff_id or user_id on the self-service endpoint.
const mySlipsSchema = z.object(commonListFields).strict();

module.exports = {
  generatePayrollSchema, payrollIdSchema, payPayrollSchema,
  listPayrollSchema, mySlipsSchema,
};
