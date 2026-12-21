import "dotenv/config";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
const url = new URL(process.env.DATABASE_URL);
if (url.hostname !== "127.0.0.1") throw Error("Use a local database only.");
const schema = "check_" + randomUUID().replaceAll("-", "");
url.searchParams.set("schema", schema);
process.env.DATABASE_URL = process.env.DIRECT_URL = url.href;
process.env.DESK_TEST = "1";
delete process.env.GROQ_API_KEY;
const db = new PrismaClient();
try {
  for (const task of ["migrate", "seed", "test"])
    execFileSync("npm", ["run", task], { stdio: "inherit" });
} finally {
  await db.$executeRawUnsafe('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE');
  await db.$disconnect();
}
