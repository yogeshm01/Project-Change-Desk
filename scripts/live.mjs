import "dotenv/config";
import { execFileSync } from "node:child_process";
if (!process.env.GROQ_API_KEY?.trim())
  throw Error("Set GROQ_API_KEY in .env to verify live analysis");
delete process.env.GROQ_BASE_URL;
execFileSync("node_modules/.bin/vitest", ["run", "tests/live.test.ts"], {
  stdio: "inherit",
  env: { ...process.env, LIVE_GROQ: "1" },
});
