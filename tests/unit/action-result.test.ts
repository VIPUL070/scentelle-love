import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { ActionError, fail, handleActionError, ok } from "@/lib/action-result";

describe("ok and fail", () => {
  it("wrap data and errors in the shared result shape", () => {
    expect(ok()).toEqual({ success: true, data: undefined });
    expect(ok({ id: 1 })).toEqual({ success: true, data: { id: 1 } });
    expect(fail("Nope", { email: ["Bad"] })).toEqual({ success: false, error: "Nope", fieldErrors: { email: ["Bad"] } });
  });
});

describe("handleActionError", () => {
  afterEach(() => vi.restoreAllMocks());

  it("passes an ActionError's message and field errors through", () => {
    expect(handleActionError(new ActionError("Out of stock", { items: ["Sold out"] }))).toEqual({
      success: false,
      error: "Out of stock",
      fieldErrors: { items: ["Sold out"] },
    });
  });

  it("turns a Zod error into the first message plus errors per field", () => {
    const parsed = z.object({ email: z.string().email("Bad email"), name: z.string().min(2, "Too short") }).safeParse({ email: "x", name: "a" });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const result = handleActionError(parsed.error);
    expect(result).toMatchObject({ success: false, error: "Bad email", fieldErrors: { email: ["Bad email"], name: ["Too short"] } });
  });

  it("explains known database errors in plain words", () => {
    expect(handleActionError({ code: "P2002", meta: { target: ["sku"] } })).toMatchObject({ error: "That sku is already in use." });
    expect(handleActionError({ code: "P2002" })).toMatchObject({ error: "That value is already in use." });
    expect(handleActionError({ code: "P2025" })).toMatchObject({ error: expect.stringContaining("no longer exists") });
    expect(handleActionError({ code: "P2003" })).toMatchObject({ error: expect.stringContaining("linked to other records") });
    expect(handleActionError({ code: "P2034" })).toMatchObject({ error: expect.stringContaining("try again") });
  });

  it("hides the details of an unexpected error from the customer, and logs it", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const result = handleActionError(new Error("connection string postgres://secret"), "checkout");
    expect(result).toEqual({ success: false, error: "Something went wrong on our side. Please try again in a moment.", fieldErrors: undefined });
    expect(JSON.stringify(result)).not.toContain("postgres://");
    expect(log).toHaveBeenCalled();
  });

  it("does not mistake an arbitrary object with a code for a database error", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(handleActionError({ code: "ENOENT" })).toMatchObject({ error: expect.stringContaining("Something went wrong") });
  });
});
