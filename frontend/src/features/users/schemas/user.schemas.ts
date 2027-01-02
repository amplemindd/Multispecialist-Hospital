import { z } from "zod";
import { ALL_USER_ROLES, type UserRole } from "@/constants/roles";

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(80, "Username is too long."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  role: z.enum(ALL_USER_ROLES as [UserRole, ...UserRole[]]),
});

export type CreateUserFormValues = z.infer<typeof createUserSchema>;

export const resetUserPasswordSchema = z
  .object({
    newPassword: z.string().min(6, "New password must be at least 6 characters."),
    confirmPassword: z.string().min(6, "Please confirm the new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type ResetUserPasswordFormValues = z.infer<typeof resetUserPasswordSchema>;
