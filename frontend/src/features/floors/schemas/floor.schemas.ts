import { z } from "zod";

export const floorFormSchema = z.object({
  floor_number: z
    .string()
    .trim()
    .regex(/^-?\d+$/, "Floor number must be a whole integer."),
  floor_name: z
    .string()
    .trim()
    .min(2, "Floor name must be at least 2 characters.")
    .max(120, "Floor name must be at most 120 characters."),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  manager_staff_id: z.string().trim().optional(),
});

export type FloorFormValues = z.infer<typeof floorFormSchema>;
