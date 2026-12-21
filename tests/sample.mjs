import { readFileSync } from "node:fs";
export const [a, b] = [1, 2].map((n) =>
  readFileSync("backend/fixtures/alpha-project-a-v" + n + ".txt", "utf8"),
);
export const changes = [
  [
    "Entrance facade",
    "limestone",
    "terracotta",
    "Update the brochure imagery.",
  ],
  ["Clubhouse area", "1,200 sqm", "1,350 sqm", "Revise the sales fact sheet."],
  [
    "Sales gallery opening",
    "15 March 2027",
    "22 March 2027",
    "Update the launch invitations.",
  ],
].map(([field, oldValue, newValue, suggestedAction]) => ({
  field,
  oldValue,
  newValue,
  suggestedAction,
  oldEvidence: field + ": " + oldValue + ".",
  newEvidence: field + ": " + newValue + ".",
  affectedDepartments: ["Marketing", "Sales"],
  impactInferred: true,
  uncertain: false,
}));
