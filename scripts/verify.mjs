import "dotenv/config";
import { createClient } from "../backend/lib/client.mjs";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
const pooled = new URL(process.env.DATABASE_URL);
const direct = new URL(process.env.DIRECT_URL);
assert(
  pooled.hostname.endsWith(".neon.tech") && pooled.hostname.includes("-pooler"),
  "Use the pooled Neon URL for the application",
);
assert(
  pooled.hostname.replace("-pooler", "") === direct.hostname &&
    pooled.pathname === direct.pathname,
  "Check Neon direct URL and branch",
);
const db = createClient();
try {
  const tenants = await db.organisation.findMany({
    where: { id: { in: ["alpha", "beta"] } },
    include: {
      users: true,
      projects: { include: { _count: { select: { versions: true } } } },
    },
  });
  assert.equal(tenants.length, 2);
  for (const tenant of tenants) {
    const roles =
      tenant.id === "alpha"
        ? ["Designer", "Reviewer", "Marketing"]
        : ["Reviewer"];
    for (const role of roles) {
      const user = tenant.users.find((u) => u.role === role);
      const pass =
        process.env[(tenant.id + "_" + role + "_PASSWORD").toUpperCase()];
      assert(
        user && pass && (await bcrypt.compare(pass, user.hash)),
        "Check " + tenant.name + " " + role + " credentials",
      );
    }
    console.log(
      tenant.name,
      roles.length,
      "accounts verified",
      tenant.projects.map(
        (p) => p.name + " • " + p._count.versions + " versions",
      ),
    );
  }
  console.log("Neon application connection verified");
  console.log(
    process.env.GROQ_API_KEY?.trim()
      ? "Key present. Run npm run live for real verification."
      : "Groq key missing",
  );
} finally {
  await db.$disconnect();
}
