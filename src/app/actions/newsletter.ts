"use server";

import { handleActionError, ok, type ActionResult } from "@/lib/action-result";
import { db } from "@/lib/db";
import { newsletterSchema, type NewsletterInput } from "@/lib/validations/newsletter";

/**
 * Footer newsletter sign-up. Idempotent: signing up twice succeeds both times, so the form
 * can't be used to discover who is already subscribed.
 */
export async function subscribeToNewsletter(input: NewsletterInput): Promise<ActionResult> {
  try {
    // Honeypot tripped → pretend it worked and store nothing.
    if (typeof input.company === "string" && input.company.trim().length > 0) {
      return ok();
    }

    const { email } = newsletterSchema.parse(input);

    await db.subscriber.upsert({
      where: { email },
      update: {},
      create: { email, source: "footer" },
    });

    return ok();
  } catch (error) {
    return handleActionError(error, "subscribeToNewsletter");
  }
}
