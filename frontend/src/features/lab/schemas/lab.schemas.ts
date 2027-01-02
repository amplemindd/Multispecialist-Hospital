import { z } from "zod";

export const uploadLabReportSchema = z.object({
  report_pdf_url: z
    .string()
    .trim()
    .url("Enter a valid PDF report URL (including https://)."),
});

export type UploadLabReportFormValues = z.infer<typeof uploadLabReportSchema>;
