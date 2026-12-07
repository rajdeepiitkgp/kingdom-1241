import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { isGovernorId, normalizeGovernorId } from "@/lib/retro/form";
import { GOVERNOR_ID_PATTERN } from "@/lib/retro/governor-pattern";

describe("the Governor ID field's pattern", () => {
  // Browsers compile the pattern attribute with the v flag and match the whole value.
  const field = new RegExp(`^(?:${GOVERNOR_ID_PATTERN})$`, "v");

  it("takes digits with the usual separators, as the server does", () => {
    for (const typed of ["12345678", "123-456-789", "12 345 678", "12.345.678", "12_345_678"]) {
      expect(field.test(typed), typed).toBe(true);
      expect(isGovernorId(normalizeGovernorId(typed)), typed).toBe(true);
    }
    for (const typed of ["123", "12a45678", "1234\\5678", "1234]5678", "1234^5678"]) expect(field.test(typed), typed).toBe(false);
  });

  it("is the one every form uses", () => {
    for (const file of ["src/components/retro/RetroForm.tsx", "src/components/ministry/MinistrySignup.tsx", "src/components/joiners/JoinerSurvey.tsx"]) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source, file).toContain("pattern={GOVERNOR_ID_PATTERN}");
      expect(source, file).not.toMatch(/pattern="/);
    }
  });
});
