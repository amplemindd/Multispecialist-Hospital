import { z } from "zod";

export const WARD_TYPES = ["GENERAL", "SEMI_PRIVATE", "DELUXE", "ICU", "OT"] as const;
export const BED_STATUSES = [
  "AVAILABLE",
  "OCCUPIED",
  "CLEANING",
  "MAINTENANCE",
] as const;

export const wardBedFormSchema = z.object({
  floor_id: z.string().min(1, "Please select a floor."),
  ward_code: z
    .string()
    .trim()
    .min(2, "Ward code must be at least 2 characters.")
    .max(30, "Ward code is too long."),
  ward_name: z
    .string()
    .trim()
    .min(2, "Ward name must be at least 2 characters.")
    .max(120, "Ward name is too long."),
  ward_type: z.enum(WARD_TYPES),
  bed_number: z
    .string()
    .trim()
    .min(1, "Bed number is required.")
    .max(30, "Bed number is too long."),
  charge_per_day: z
    .string()
    .trim()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a valid non-negative daily charge."),
  status: z.enum(BED_STATUSES),
});

export type WardBedFormValues = z.infer<typeof wardBedFormSchema>;
