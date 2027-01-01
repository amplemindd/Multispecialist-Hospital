const { z } = require("zod");

const positiveInteger = (max) =>
  z
    .string()
    .regex(/^[1-9]\d*$/, "Must be a positive integer")
    .transform(Number)
    .pipe(z.number().int().min(1).max(max));

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(value);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Invalid date");

const auditLogIdSchema = z.object({ id: z.string().uuid() }).strict();

const listAuditLogsSchema = z
  .object({
    page: positiveInteger(1000000).default(1),
    limit: positiveInteger(100).default(20),
    action: z.string().trim().min(1).max(100).optional(),
    entity_type: z.string().trim().min(1).max(100).optional(),
    entity_id: z.string().trim().min(1).max(100).optional(),
    actor_user_id: z.string().uuid().optional(),
    from_date: dateSchema.optional(),
    to_date: dateSchema.optional(),
  })
  .strict()
  .refine(
    (data) =>
      !data.from_date || !data.to_date || data.from_date <= data.to_date,
    {
      message: "from_date cannot be after to_date",
      path: ["from_date"],
    },
  );

module.exports = {
  auditLogIdSchema,
  listAuditLogsSchema,
};