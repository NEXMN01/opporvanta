import { describe, expect, it } from "vitest";
import { validateEmail, validateName, validatePassword, safeRedirect } from "@/lib/auth-rules";

describe("account input validation", () => {
  it("requires a valid email", () => {
    expect(validateEmail("not-email")).not.toBeNull();
    expect(validateEmail("student@example.com")).toBeNull();
  });
  it("rejects blank and overlong profile names", () => {
    expect(validateName("  ")).not.toBeNull();
    expect(validateName("a".repeat(121))).not.toBeNull();
    expect(validateName("Moise")).toBeNull();
  });
  it("enforces the displayed password policy", () => {
    expect(validatePassword("Abc1234")).not.toBeNull();
    expect(validatePassword("abcdefgh")).not.toBeNull();
    expect(validatePassword("12345678")).not.toBeNull();
    expect(validatePassword("Abc12345")).toBeNull();
  });
  it("never redirects sign-in to an external origin", () => {
    expect(safeRedirect("https://evil.example")).toBeUndefined();
    expect(safeRedirect("//evil.example")).toBeUndefined();
    expect(safeRedirect("/\\evil.example")).toBeUndefined();
    expect(safeRedirect("/dashboard")).toBe("/dashboard");
  });
});
