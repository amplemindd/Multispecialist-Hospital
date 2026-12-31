const { z } = require("zod");

const uuid = z.string().uuid();
const visitType = z.enum(["OPD", "IPD", "EMERGENCY"]);
const visitStatus = z.enum(["WAITING", "IN_CONSULTATION", "ADMITTED", "DISCHARGED", "COMPLETED"]);
const clinicalText = z.string().trim().min(1).max(10000);
const positiveNumber = z.number().finite().positive();
const pageNumber = (max) => z.string().regex(/^[1-9]\d*$/).transform(Number)
  .pipe(z.number().int().min(1).max(max));
const pageFields = {
  page: pageNumber(1000000).optional(),
  limit: pageNumber(100).optional(),
};

const createVisitSchema = z.object({
  patient_id: uuid,
  doctor_staff_id: uuid,
  department_id: uuid,
  visit_type: z.enum(["OPD", "EMERGENCY"]).default("OPD"),
  chief_complaint: clinicalText.optional(),
}).strict();

const idSchema = z.object({ id: uuid }).strict();
const listVisitsSchema = z.object({
  ...pageFields,
  patient_id: uuid.optional(),
  doctor_staff_id: uuid.optional(),
  department_id: uuid.optional(),
  floor_id: uuid.optional(),
  visit_type: visitType.optional(),
  status: visitStatus.optional(),
  search: z.string().trim().min(1).max(150).optional(),
}).strict();

const doctorsQuerySchema = z.object({
  ...pageFields,
  department_id: uuid.optional(),
}).strict();

const bedsQuerySchema = z.object({
  ...pageFields,
  floor_id: uuid.optional(),
}).strict();

const nonempty = (schema) => schema.refine((data) => Object.keys(data).length > 0,
  "Provide at least one field to update");

const receptionistPatchSchema = nonempty(z.object({
  chief_complaint: clinicalText,
}).strict().partial());

// A prescription is one current snapshot per visit, with multiple medicine lines.
const medicationText = (max) => z.string().trim().min(1).max(max);
const prescriptionItemSchema = z.object({
  medicine_name: medicationText(150),
  dosage: medicationText(100),
  frequency: medicationText(100),
  duration_days: z.number().int().min(1).max(2147483647),
  route: medicationText(80).optional(),
  instructions: medicationText(1000).optional(),
}).strict();
const prescriptionJsonSchema = z.object({
  medicines: z.array(prescriptionItemSchema).min(1).max(50),
  general_instructions: medicationText(2000).optional(),
}).strict();

const doctorPatchSchema = nonempty(z.object({
  chief_complaint: clinicalText.optional(),
  diagnosis: clinicalText.optional(),
  notes: clinicalText.optional(),
  prescription_json: prescriptionJsonSchema.optional(),
  status: z.enum(["IN_CONSULTATION", "ADMITTED", "COMPLETED", "DISCHARGED"]).optional(),
  bed_id: uuid.optional(),
}).strict().superRefine((data, ctx) => {
  if (data.status === "ADMITTED" && !data.bed_id) {
    ctx.addIssue({ code: "custom", path: ["bed_id"], message: "Bed ID is required for admission" });
  }
  if (data.bed_id && data.status !== "ADMITTED") {
    ctx.addIssue({ code: "custom", path: ["bed_id"], message: "Bed ID is only accepted with status ADMITTED" });
  }
}));

const floorPatchSchema = z.object({
  vitals_json: nonempty(z.object({
    bp: z.string().regex(/^\d{1,3}\/\d{1,3}$/, "Use systolic/diastolic format"),
    pulse: positiveNumber.int(),
    spo2: z.number().min(0).max(100),
    temp: z.number().finite(),
  }).strict().partial()),
}).strict();

module.exports = { createVisitSchema, idSchema, listVisitsSchema, doctorsQuerySchema,
  bedsQuerySchema, receptionistPatchSchema, doctorPatchSchema, floorPatchSchema };
