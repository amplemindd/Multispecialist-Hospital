const { z } = require("zod");

const staffRoles = [
  "HOSPITAL_ADMIN",
  "HOSPITAL_MANAGER",
  "DEPARTMENT_HEAD",
  "FLOOR_MANAGER",
  "RECEPTIONIST",
  "DOCTOR",
  "FLOOR_STAFF",
  "LAB_TECH",
  "BILLING_STAFF",
];
const staffStatuses = ["ACTIVE", "ON_LEAVE", "TERMINATED"];

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(value);
    return !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value;
  }, "Invalid date");

const birthDateSchema = dateSchema.refine(
  (value) => value < new Date().toISOString().slice(0, 10),
  "Date of birth must be in the past",
);
const moneySchema = z.number().min(0).max(9999999999.99).multipleOf(0.01);
const shareSchema = z.number().min(0).max(100).multipleOf(0.01);
const phoneSchema = z.string().regex(/^\+?\d{10,14}$/);
const bankIfscSchema = z.string().regex(
  /^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC format",
);

// Profile fields shared by creation and editing.
const profileFields = {
  department_id: z.string().uuid(),
  first_name: z.string().trim().min(1).max(100),
  last_name: z.string().trim().min(1).max(100),
  date_of_birth: birthDateSchema,
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  phone: phoneSchema,
  emergency_contact: phoneSchema.optional(),
  address: z.string().trim().min(5),
  aadhaar_pan_no: z.string().trim().max(30).optional(),
  qualification: z.string().trim().optional(),
  designation: z.string().trim().min(1).max(100),
  joining_date: dateSchema,
  shift_time: z.enum(["MORNING", "EVENING", "NIGHT"]),
  medical_reg_no: z.string().trim().optional(),
  specialization: z.string().trim().optional(),
  consultation_fee: moneySchema.optional(),
  opd_room: z.string().trim().optional(),
  salary_type: z.enum(["FIXED_MONTHLY", "COMMISSION"]),
  base_salary: moneySchema,
  bank_account_no: z.string().min(1).max(30),
  bank_ifsc: bankIfscSchema,
};

// Preserve the existing registration contract.
const createStaffSchema = z.object({
  username: z.string().trim().min(3).max(80),
  email: z.string().trim().email().max(150),
  password: z.string().min(8).refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password exceeds bcrypt limit",
  ),
  role: z.enum(staffRoles),
  ...profileFields,
  consultation_share: shareSchema.default(0),
}).strict().superRefine((data, ctx) => {
  if (data.role === "DOCTOR") {
    if (!data.medical_reg_no?.length) {
      ctx.addIssue({
        code: "custom", path: ["medical_reg_no"],
        message: "Medical registration number is required for doctors",
      });
    }
    if (!data.specialization?.length) {
      ctx.addIssue({
        code: "custom", path: ["specialization"],
        message: "Specialization is required for doctors",
      });
    }
  }
});

const staffIdSchema = z.object({ id: z.string().uuid() }).strict();

const positiveInteger = (max) => z.string()
  .regex(/^[1-9]\d*$/, "Must be a positive integer")
  .transform(Number)
  .pipe(z.number().int().min(1).max(max));

// Express query parameters arrive as strings; reject arrays and invalid values.
const listStaffSchema = z.object({
  page: positiveInteger(1000000).default(1),
  limit: positiveInteger(100).default(20),
  search: z.string().trim().min(1).max(150).optional(),
  department_id: z.string().uuid().optional(),
  role: z.enum(staffRoles).optional(),
  status: z.enum(staffStatuses).optional(),
}).strict();

// PATCH intentionally cannot modify roles, account credentials, user IDs,
// employee codes, floor permissions or staff/account lifecycle status.
const updateStaffSchema = z.object({
  ...profileFields,
  // Nullable database fields can explicitly be cleared with null.
  emergency_contact: phoneSchema.nullable(),
  aadhaar_pan_no: z.string().trim().min(1).max(30).nullable(),
  qualification: z.string().trim().nullable(),
  medical_reg_no: z.string().trim().nullable(),
  specialization: z.string().trim().nullable(),
  consultation_fee: moneySchema.nullable(),
  opd_room: z.string().trim().nullable(),
  consultation_share: shareSchema,
}).partial().strict().refine(
  (data) => Object.keys(data).length > 0,
  "Provide at least one field to update",
);

module.exports = {
  createStaffSchema,
  staffIdSchema,
  listStaffSchema,
  updateStaffSchema,
};
