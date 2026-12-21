import { it, expect } from "vitest";
import { a, b } from "./sample.mjs";
import { askGroq } from "../backend/lib/ai/groq";
import { verify } from "../backend/lib/ai/evidence";
it.skipIf(process.env.LIVE_GROQ !== "1")(
  "checks real Groq evidence on synthetic briefs",
  async () => {
    const response = await askGroq(
      a,
      b,
      process.env.GROQ_MODEL || "qwen/qwen3.8-27b",
    );
    const findings = verify(response.raw, a, b);
    expect(findings).toHaveLength(3);
    expect(
      findings.find((f) => f.field === "Entrance facade")?.affectedDepartments,
    ).toContain("Marketing");
  },
  30000,
);
