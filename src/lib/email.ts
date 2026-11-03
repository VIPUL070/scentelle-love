import "server-only";

import type { ReactElement } from "react";
import { Resend } from "resend";

import { siteConfig } from "@/lib/config";
import { optionalEnv } from "@/lib/env";

let client: Resend | null = null;

/**
 * Send one email through Resend. Never throws: a mail problem must not fail a payment webhook or an admin
 * action. Returns whether Resend accepted the message. Without RESEND_API_KEY it logs and returns false,
 * so local development works with no email setup.
 */
export async function sendEmail(params: { to: string; subject: string; react: ReactElement }): Promise<boolean> {
  const apiKey = optionalEnv("RESEND_API_KEY");
  const from = optionalEnv("EMAIL_FROM");
  if (!apiKey || !from) {
    console.warn(`[email] RESEND_API_KEY or EMAIL_FROM is not set: skipped "${params.subject}"`);
    return false;
  }

  try {
    client ??= new Resend(apiKey);
    const { error } = await client.emails.send({
      from,
      to: params.to,
      replyTo: siteConfig.supportEmail,
      subject: params.subject,
      react: params.react,
    });
    if (error) {
      console.error("[email] Resend rejected the message", error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[email] send failed", error);
    return false;
  }
}
