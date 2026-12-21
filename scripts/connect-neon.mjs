import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "dotenv";
const id = process.argv[2];
if (!id || !/^[a-z0-9-]+$/.test(id))
  throw Error("Provide your dedicated Neon project ID.");
const config = readFileSync(".env", "utf8");
const previous = parse(config);
if (previous.DATABASE_URL && !previous.DATABASE_URL.includes("127.0.0.1"))
  throw Error("A remote database is already configured.");
function connection(pool) {
  const url = execFileSync(
    "neon",
    ["connection-string", "--project-id", id, ...(pool ? ["--pooled"] : [])],
    { encoding: "utf8" },
  ).trim();
  const parsed = new URL(url);
  if (
    !parsed.hostname.endsWith(".neon.tech") ||
    !parsed.password ||
    parsed.hostname.includes("-pooler") !== pool
  )
    throw Error("Unexpected Neon connection details");
  parsed.searchParams.set("sslmode", "verify-full");
  return parsed.href;
}
const direct = connection(false),
  pooled = connection(true);
writeFileSync(
  ".env",
  config
    .replace(/^DATABASE_URL=.*$/m, () => "DATABASE_URL=" + pooled)
    .replace(/^DIRECT_URL=.*$/m, () => "DIRECT_URL=" + direct),
  { mode: 0o600 },
);
console.log("Neon configured. Local tests remain isolated.");
