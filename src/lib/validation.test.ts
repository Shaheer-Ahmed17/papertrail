import { describe, it, expect } from "vitest";
import {
  UUID_RE,
  EMAIL_RE,
  ALLOWED_IMPORT,
  validateTitle,
  validatePermission,
  fileExtension,
} from "./validation";

describe("validation", () => {
  it("accepts valid UUIDs and rejects junk", () => {
    expect(UUID_RE.test("f092c22b-5937-479d-8169-42be9d2fe4e8")).toBe(true);
    expect(UUID_RE.test("not-a-uuid")).toBe(false);
  });

  it("validates emails", () => {
    expect(EMAIL_RE.test("shaheer@papertrail.demo")).toBe(true);
    expect(EMAIL_RE.test("nope")).toBe(false);
  });

  it("trims titles and rejects empty or too-long ones", () => {
    expect(validateTitle("  My doc  ")).toBe("My doc");
    expect(validateTitle("   ")).toBeNull();
    expect(validateTitle("x".repeat(121))).toBeNull();
    expect(validateTitle(42)).toBeNull();
  });

  it("only allows viewer or editor permissions", () => {
    expect(validatePermission("editor")).toBe("editor");
    expect(validatePermission("viewer")).toBe("viewer");
    expect(validatePermission("owner")).toBeNull();
    expect(validatePermission(undefined)).toBeNull();
  });

  it("restricts imports to txt, md and docx", () => {
    expect(ALLOWED_IMPORT.includes(fileExtension("notes.MD"))).toBe(true);
    expect(ALLOWED_IMPORT.includes(fileExtension("report.docx"))).toBe(true);
    expect(ALLOWED_IMPORT.includes(fileExtension("report.pdf"))).toBe(false);
  });
});