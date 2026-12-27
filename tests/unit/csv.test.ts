import { describe, expect, it } from "vitest";

import { csvCell, toCsv } from "@/lib/csv";

describe("csvCell", () => {
  it("leaves plain values alone and writes null/undefined as empty", () => {
    expect(csvCell("hello")).toBe("hello");
    expect(csvCell(42)).toBe("42");
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });

  it("quotes cells containing commas, quotes or line breaks, doubling inner quotes", () => {
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
    expect(csvCell("line1\r\nline2")).toBe('"line1\r\nline2"');
  });

  it.each(["=SUM(A1:A9)", "+1+1", "-2+3", "@cmd", "\tTAB", "\rCR"])("defuses the spreadsheet formula %j", (value) => {
    expect(csvCell(value).replace(/^"/, "").startsWith("'")).toBe(true);
  });

  it("defuses a formula that also needs quoting", () => {
    expect(csvCell('=HYPERLINK("http://evil","x")')).toBe(`"'=HYPERLINK(""http://evil"",""x"")"`);
  });

  it("writes dates as ISO text", () => {
    expect(csvCell(new Date("2026-10-19T06:30:00.000Z"))).toBe("2026-10-19T06:30:00.000Z");
  });
});

describe("toCsv", () => {
  it("joins rows with CRLF and ends with a final CRLF", () => {
    expect(toCsv(["email", "joined"], [["a@x.com", "2026-01-01"], ["b@x.com", null]])).toBe("email,joined\r\na@x.com,2026-01-01\r\nb@x.com,\r\n");
  });

  it("writes just the header for no rows", () => {
    expect(toCsv(["a", "b"], [])).toBe("a,b\r\n");
  });
});
