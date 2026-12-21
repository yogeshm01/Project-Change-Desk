import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const secret = () => randomBytes(15).toString("hex");
const url = "postgresql://postgres:" + secret() + "@127.0.0.1:55438/postgres";
writeFileSync(
  ".env",
  readFileSync(".env.example", "utf8")
    .replace(/^(DATABASE_URL|DIRECT_URL)=$/gm, "$1=" + url)
    .replace(/_PASSWORD=$/gm, () => "_PASSWORD=" + secret()),
  { flag: "wx", mode: 0o600 },
);
