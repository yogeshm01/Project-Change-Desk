import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import assert from "node:assert/strict";

// A local server can read files that are missing from a serverless deployment.
for (const route of ["[[...view]]/page", "api/[...path]/route"]) {
  const manifest = ".next/server/app/" + route + ".js.nft.json";
  const { files } = JSON.parse(readFileSync(manifest, "utf8"));
  const bundled = new Set(
    files.map((file) => resolve(dirname(manifest), file)),
  );
  for (const name of readdirSync("backend/fixtures").filter((name) =>
    name.endsWith(".txt"),
  )) {
    assert(
      bundled.has(resolve("backend/fixtures", name)),
      route + " missing " + name,
    );
  }
  console.log("Verified fixture packaging for", route);
}
