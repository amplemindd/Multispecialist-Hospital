import { z } from "zod";

export const departmentFormSchema = z.object({
  department_code: z
    .string()
    .trim()
    .min(2, "Department code must be at least 2 characters.")
    .max(20, "Department code must be at most 20 characters."),
  department_name: z
    .string()
    .trim()
    .min(2, "Department name must be at least 2 characters.")
    .max(120, "Department name must be at most 120 characters."),
  description: z.string().trim().max(500, "Description is too long.").optional(),
  head_staff_id: z.string().trim().optional(),
});

export type DepartmentFormValues = z.infer<typeof departmentFormSchema>;
