import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fields, extract } from "../backend/lib/documents";
it("extracts both supplied briefs without changing bytes", async () => {
  for (const n of [1, 2]) {
    const bytes = readFileSync(
      "backend/fixtures/alpha-project-a-v" + n + ".txt",
    );
    const parsed = await extract(
      new File([new Uint8Array(bytes)], "brief.txt"),
    );
    expect(parsed.bytes.equals(bytes)).toBe(true);
    expect(fields(parsed.text).size).toBe(5);
  }
});
it("rejects empty, disguised and oversize files", async () => {
  for (const f of [
    new File([], "x.txt"),
    new File(["no"], "x.pdf"),
    new File(["a".repeat(30001)], "x.txt"),
  ])
    await expect(extract(f)).rejects.toThrow();
});

it("rejects files above the hosted 4 MiB limit before parsing", async () => {
  const file = new File([new Uint8Array(4 * 1024 * 1024 + 1)], "large.txt");
  await expect(extract(file)).rejects.toMatchObject({ status: 413 });
});
