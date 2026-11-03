/** Pure role helpers (no server-only import, so they can be unit-tested). */

/** Parse `ADMIN_EMAILS="a@x.com, B@y.com"` into a lowercase set. */
export function parseAdminEmails(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? "")
      .split(/[,\s;]+/)
      .map((email) => email.trim().toLowerCase())
      .filter((email) => email.length > 0),
  );
}

export function isListedAdminEmail(email: string, raw: string | undefined): boolean {
  return parseAdminEmails(raw).has(email.trim().toLowerCase());
}
