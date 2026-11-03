import { z } from "zod";

import { emailSchema } from "@/lib/validations/checkout";

export const newsletterSchema = z.object({
  email: emailSchema,
  /** Honeypot: hidden from people, filled in by bots. Real submissions leave it empty. */
  company: z.string().max(200).optional(),
});

export type NewsletterInput = z.infer<typeof newsletterSchema>;
