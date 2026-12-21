import { it, expect } from "vitest";
import { a, b, changes } from "./sample.mjs";
import { verify } from "../backend/lib/ai/evidence";
it("requires all three factual changes and ignores unchanged specifications", () => {
  expect(verify(JSON.stringify({ changes }), a, b)).toEqual(changes);
  expect(verify('{"changes":[]}', a, a)).toEqual([]);
});
it("rejects fabrication, duplication, omissions and invalid JSON", () => {
  for (const raw of [
    "oops",
    '{"changes":[]}',
    JSON.stringify({ changes: [...changes, changes[0]] }),
    JSON.stringify({ changes }).replace("facade: limestone", "facade: brick"),
  ])
    expect(() => verify(raw, a, b)).toThrow();
});
