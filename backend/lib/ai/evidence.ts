import { z } from "zod";
import { fields, normalize } from "../documents";
const str = z.string().trim().min(1).max(500);
const schema = z
  .object({
    changes: z
      .array(
        z
          .object({
            field: str,
            oldValue: str,
            newValue: str,
            oldEvidence: str,
            newEvidence: str,
            affectedDepartments: z
              .array(z.enum(["Marketing", "Sales"]))
              .min(1)
              .max(2),
            suggestedAction: str,
            impactInferred: z.boolean(),
            uncertain: z.boolean(),
            reason: z.string().max(400).nullish(),
          })
          .strict(),
      )
      .max(100),
  })
  .strict();
export function verify(raw: string, a: string, b: string) {
  const before = fields(a),
    after = fields(b);
  const diff = new Set(
    [...before.keys()].filter(
      (k) => k !== "Project" && before.get(k) !== after.get(k),
    ),
  );
  const changes = schema.parse(JSON.parse(raw)).changes.map((item) => {
    const { field, oldValue, newValue, oldEvidence, newEvidence } = item;
    const matches = (text: string, value: string, excerpt: string) => {
      const phrase = normalize(excerpt).replace(/\.$/, "");
      return (
        phrase === field + ": " + value && normalize(text).includes(phrase)
      );
    };
    if (
      !diff.delete(field) ||
      before.get(field) !== oldValue ||
      after.get(field) !== newValue ||
      !matches(a, oldValue, oldEvidence) ||
      !matches(b, newValue, newEvidence) ||
      (item.uncertain && !item.reason?.trim())
    )
      throw Error("Unverified change");
    return {
      ...item,
      impactInferred: true,
      affectedDepartments: [...new Set(item.affectedDepartments)],
    };
  });
  if (diff.size) throw Error("Missing changes");
  return changes;
}
