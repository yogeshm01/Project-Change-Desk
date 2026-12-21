import "dotenv/config";
import { createClient } from "../lib/client.mjs";
import bcrypt from "bcryptjs";
import { readFileSync } from "node:fs";
const db = createClient();
const tenants = [
  [
    "alpha",
    "Alpha",
    "#174EA6",
    "A",
    "Cedar Heights",
    ["Designer", "Reviewer", "Marketing"],
  ],
  ["beta", "Beta", "#086454", "B", "Maple Court", ["Reviewer"]],
];
try {
  for (const [org, label, color, project, name, roles] of tenants) {
    await db.organisation.upsert({
      where: { id: org },
      create: { id: org, name: label, color },
      update: { name: label, color },
    });
    await db.project.upsert({
      where: { org_id: { org, id: project } },
      create: { org, id: project, name },
      update: {},
    });
    for (const role of roles) {
      const email = role.toLowerCase() + "@" + org + ".test";
      const password =
        process.env[(org + "_" + role + "_PASSWORD").toUpperCase()];
      if (!password || password.length < 12)
        throw Error("Set seed password for " + email);
      const hash = await bcrypt.hash(password, 12);
      await db.user.upsert({
        where: { email },
        create: { email, hash, org, role },
        update: {},
      });
    }
  }
  const filename = "beta-project-b-v1.txt",
    bytes = readFileSync("backend/fixtures/" + filename),
    text = bytes.toString();
  const scope = { org: "beta", project: "B", number: 1 };
  await db.$transaction(async (tx) => {
    if (await tx.version.findUnique({ where: { org_project_number: scope } }))
      return;
    await tx.version.create({
      data: { ...scope, filename, bytes, text, mime: "text/plain" },
    });
    for (const line of text.trim().split(". ").slice(1)) {
      const [field, value] = line.replace(/\.$/, "").split(": ");
      await tx.fact.create({ data: { ...scope, field, value } });
    }
  });
} finally {
  await db.$disconnect();
}
