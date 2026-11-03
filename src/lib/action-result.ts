import { ZodError } from "zod";

/**
 * Uniform return type for every Server Action: `{ success, error?, data? }`.
 * It is a discriminated union, so `if (!result.success) return toast.error(result.error)`
 * narrows `data` correctly, while `result.error` / `result.data` stay readable without narrowing.
 */
export type ActionResult<T = undefined> =
  | { success: true; data: T; error?: undefined; fieldErrors?: undefined }
  | {
      success: false;
      error: string;
      data?: undefined;
      /** Per-field messages (dot-path keys, e.g. "shippingAddress.postalCode") for react-hook-form `setError`. */
      fieldErrors?: Record<string, string[]>;
    };

export function ok(): ActionResult<undefined>;
export function ok<T>(data: T): ActionResult<T>;
export function ok<T>(data?: T): ActionResult<T | undefined> {
  return { success: true, data };
}

export function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult<never> {
  return { success: false, error, fieldErrors };
}

/**
 * Throw this inside an action for an *expected*, user-facing failure
 * ("Amber Woods only has 2 left"). Its message is shown to the customer verbatim.
 */
export class ActionError extends Error {
  constructor(
    message: string,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ActionError";
  }
}

interface PrismaLikeError {
  code: string;
  meta?: { target?: unknown; modelName?: unknown; cause?: unknown };
}

// Duck-typed so this module stays importable from client code (no @prisma/client runtime import).
function isPrismaKnownError(error: unknown): error is PrismaLikeError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string" &&
    /^P\d{4}$/.test((error as { code: string }).code)
  );
}

function flattenZodError(error: ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

/**
 * Convert anything thrown inside a Server Action into a safe `ActionResult`.
 * Never leaks stack traces, SQL or internal ids to the browser.
 *
 *   try { ...; return ok(data) } catch (e) { return handleActionError(e) }
 */
export function handleActionError(error: unknown, context = "action"): ActionResult<never> {
  if (error instanceof ActionError) {
    return fail(error.message, error.fieldErrors);
  }

  if (error instanceof ZodError) {
    const fieldErrors = flattenZodError(error);
    const first = error.issues[0];
    return fail(first?.message ?? "Please check the highlighted fields.", fieldErrors);
  }

  if (isPrismaKnownError(error)) {
    switch (error.code) {
      case "P2002": {
        const target = Array.isArray(error.meta?.target) ? error.meta.target.join(", ") : "value";
        return fail(`That ${target} is already in use.`);
      }
      case "P2025":
        return fail("That record no longer exists. Please refresh and try again.");
      case "P2003":
        return fail("This item is linked to other records and can't be changed right now.");
      case "P2034":
        return fail("Another order was being processed at the same time. Please try again.");
      default:
        break;
    }
  }

  // Unknown failure: log full detail server-side, return a generic message.
  console.error(`[${context}]`, error);
  return fail("Something went wrong on our side. Please try again in a moment.");
}
