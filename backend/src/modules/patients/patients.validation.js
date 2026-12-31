const { z } = require("zod");

const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(value);
    return !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value;
  }, "Invalid date");

const phoneSchema = z.string().regex(
  /^\+?\d{10,14}$/, "Use 10-14 digits, optionally prefixed with +",
);

const patientFields = {
  full_name: z.string().trim().min(1).max(150),
  date_of_birth: dateSchema.nullable().optional(),
  // The database requires age. It can be derived when DOB is supplied.
  age: z.number().int().min(0).max(2147483647).optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  blood_group: z.string().trim().min(1).max(10).nullable().optional(),
  phone: phoneSchema,
  emergency_contact: phoneSchema.nullable().optional(),
  address: z.string().trim().min(1),
  id_proof_no: z.string().trim().min(1).max(30).nullable().optional(),
};

const createPatientSchema = z.object(patientFields).strict().refine(
  (data) => data.date_of_birth != null || data.age !== undefined,
  "Provide date_of_birth or age",
);

// PATCH accepts only mutable registration/demographic fields.
const updatePatientSchema = z.object(patientFields).partial().strict().refine(
  (data) => Object.keys(data).length > 0,
  "Provide at least one field to update",
);

const positiveInteger = (max) => z.string()
  .regex(/^[1-9]\d*$/, "Must be a positive integer")
  .transform(Number)
  .pipe(z.number().int().min(1).max(max));

const listPatientsSchema = z.object({
  page: positiveInteger(1000000).default(1),
  limit: positiveInteger(100).default(20),
  search: z.string().trim().min(1).max(150).optional(),
  uhid: z.string().trim().min(1).max(30).optional(),
}).strict();

const patientIdSchema = z.object({ id: z.string().uuid() }).strict();

module.exports = { createPatientSchema, updatePatientSchema, listPatientsSchema, patientIdSchema };
