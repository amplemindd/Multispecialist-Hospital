import { z } from "zod";

export const STAFF_ROLES = [
  "RECEPTIONIST",
  "DOCTOR",
  "FLOOR_STAFF",
  "LAB_TECH",
  "BILLING_STAFF",
] as const;

export const STAFF_STATUSES = ["ACTIVE", "ON_LEAVE", "TERMINATED"] as const;
export const STAFF_GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export const STAFF_SHIFTS = ["MORNING", "EVENING", "NIGHT"] as const;
export const SALARY_TYPES = ["FIXED_MONTHLY", "COMMISSION"] as const;

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const phoneRegex = /^\+?\d{10,14}$/;
const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;

function isValidCalendarDate(value: string): boolean {
  if (!dateRegex.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

const MAX_MONEY = 9999999999.99;

function isValidMoney(value: string): boolean {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return false;
  return Number(value) <= MAX_MONEY;
}

export const createStaffSchema = z
  .object({
    username: z.string().trim().min(3, "Minimum 3 characters.").max(80),
    email: z.string().trim().email("Enter a valid email address."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    role: z.enum(STAFF_ROLES),
    department_id: z.string().min(1, "Please select a department."),
    first_name: z.string().trim().min(1, "First name is required.").max(100),
    last_name: z.string().trim().min(1, "Last name is required.").max(100),
    date_of_birth: z
      .string()
      .regex(dateRegex, "Use YYYY-MM-DD format.")
      .refine((v) => v < new Date().toISOString().slice(0, 10), "Must be in the past."),
    gender: z.enum(STAFF_GENDERS),
    phone: z.string().trim().regex(phoneRegex, "Enter 10–14 digits (optional +)."),
    emergency_contact: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || phoneRegex.test(v), "Enter 10–14 digits (optional +)."),
    address: z.string().trim().min(5, "Address must be at least 5 characters."),
    aadhaar_pan_no: z
      .string()
      .trim()
      .max(30, "Must be at most 30 characters.")
      .optional(),
    qualification: z.string().trim().optional(),
    designation: z.string().trim().min(1, "Designation is required.").max(100),
    joining_date: z.string().regex(dateRegex, "Use YYYY-MM-DD format."),
    shift_time: z.enum(STAFF_SHIFTS),
    medical_reg_no: z.string().trim().optional(),
    specialization: z.string().trim().optional(),
    consultation_fee: z
      .string()
      .trim()
      .optional()
      .refine(
        (v) => !v || /^\d+(?:\.\d{1,2})?$/.test(v),
        "Enter a valid non-negative amount."
      ),
    opd_room: z.string().trim().optional(),
    salary_type: z.enum(SALARY_TYPES),
    base_salary: z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a valid non-negative salary."),
    consultation_share: z
      .string()
      .trim()
      .optional()
      .refine(
        (v) => !v || (/^\d+(?:\.\d{1,2})?$/.test(v) && Number(v) <= 100),
        "Must be between 0 and 100."
      ),
    bank_account_no: z
      .string()
      .trim()
      .min(1, "Bank account number is required.")
      .max(30),
    bank_ifsc: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => ifscRegex.test(v), "Enter valid IFSC (e.g. HDFC0001234)."),
  })
  .superRefine((data, ctx) => {
    if (data.role === "DOCTOR") {
      if (!data.medical_reg_no?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["medical_reg_no"],
          message: "Required for doctors.",
        });
      }
      if (!data.specialization?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["specialization"],
          message: "Required for doctors.",
        });
      }
    }
  });

export type CreateStaffFormValues = z.infer<typeof createStaffSchema>;

export function buildEditStaffSchema(isDoctor: boolean) {
  return z
    .object({
      department_id: z.string().min(1, "Please select a department."),
      first_name: z.string().trim().min(1, "First name is required.").max(100),
      last_name: z.string().trim().min(1, "Last name is required.").max(100),
      date_of_birth: z
        .string()
        .regex(dateRegex, "Use YYYY-MM-DD format.")
        .refine(isValidCalendarDate, "Enter a valid calendar date.")
        .refine(
          (v) => v < getTodayIsoDate(),
          "Date of birth must be earlier than today."
        ),
      gender: z.enum(STAFF_GENDERS),
      phone: z.string().trim().regex(phoneRegex, "Enter 10–14 digits (optional +)."),
      emergency_contact: z
        .string()
        .trim()
        .optional()
        .refine((v) => !v || phoneRegex.test(v), "Enter 10–14 digits (optional +)."),
      address: z.string().trim().min(5, "Address must be at least 5 characters."),
      aadhaar_pan_no: z
        .string()
        .trim()
        .max(30, "Must be at most 30 characters.")
        .optional(),
      qualification: z.string().trim().optional(),
      designation: z.string().trim().min(1, "Designation is required.").max(100),
      joining_date: z
        .string()
        .regex(dateRegex, "Use YYYY-MM-DD format.")
        .refine(isValidCalendarDate, "Enter a valid calendar date."),
      shift_time: z.enum(STAFF_SHIFTS),
      medical_reg_no: z.string().trim().optional(),
      specialization: z.string().trim().optional(),
      consultation_fee: z
        .string()
        .trim()
        .optional()
        .refine(
          (v) => !v || isValidMoney(v),
          "Enter a valid non-negative amount (max 2 decimals)."
        ),
      opd_room: z.string().trim().optional(),
      salary_type: z.enum(SALARY_TYPES),
      base_salary: z
        .string()
        .trim()
        .refine(
          isValidMoney,
          "Enter a valid non-negative salary (max 2 decimals)."
        ),
      consultation_share: z
        .string()
        .trim()
        .optional()
        .refine(
          (v) => !v || (/^\d+(?:\.\d{1,2})?$/.test(v) && Number(v) <= 100),
          "Must be between 0 and 100."
        ),
      bank_account_no: z
        .string()
        .trim()
        .max(30, "Must be at most 30 characters.")
        .optional(),
      bank_ifsc: z
        .string()
        .trim()
        .transform((v) => v.toUpperCase())
        .optional()
        .refine(
          (v) => !v || ifscRegex.test(v),
          "Enter valid IFSC (e.g. HDFC0001234)."
        ),
    })
    .superRefine((data, ctx) => {
      if (isDoctor) {
        if (!data.medical_reg_no?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["medical_reg_no"],
            message: "Medical registration number is required for doctors.",
          });
        }
        if (!data.specialization?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["specialization"],
            message: "Specialization is required for doctors.",
          });
        }
      }
    });
}

export const editStaffSchema = buildEditStaffSchema(false);

export type EditStaffFormValues = z.infer<typeof editStaffSchema>;
