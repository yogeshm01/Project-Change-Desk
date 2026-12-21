import "dotenv/config";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "../backend/lib/client.mjs";
const live = process.argv.includes("--live-browser");
const schema = "check_" + randomUUID().replaceAll("-", "");
for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
  const url = new URL(live ? process.env[key] : process.env.TEST_DATABASE_URL);
  if (
    live ? !url.hostname.endsWith(".neon.tech") : url.hostname !== "127.0.0.1"
  )
    throw Error("Unexpected database host");
  url.searchParams.set("schema", schema);
  process.env[key] = url.href;
}
process.env.DESK_TEST = "1";
delete process.env.LIVE_GROQ;
if (live) {
  if (!process.env.GROQ_API_KEY?.trim() || process.env.GROQ_BASE_URL)
    throw Error("Use the actual Groq service with a configured key");
  process.env.DESK_TEST = "live";
} else delete process.env.GROQ_API_KEY;
const db = createClient();
try {
  for (const task of [
    "migrate",
    "seed",
    live || process.argv.includes("--browser") ? "browser" : "test",
  ])
    execFileSync("npm", ["run", task], { stdio: "inherit" });
} finally {
  await db.$executeRawUnsafe('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE');
  console.log("Removed temporary test schema");
  await db.$disconnect();
}
