import { vi } from "vitest";
import { compare, retry } from "../backend/lib/comparisons";
import { askGroq } from "../backend/lib/ai/groq";
import { changes } from "./sample.mjs";
import { Problem, projectFor } from "../backend/lib/policy";
import { changesFor, decide, alertsFor } from "../backend/lib/decisions";
vi.mock("../backend/lib/ai/groq", () => ({ askGroq: vi.fn() }));
import { it, expect } from "vitest";
import { db } from "../backend/lib/db";
import { upload, versions } from "../backend/lib/documents";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
it.skipIf(!process.env.DESK_TEST)(
  "isolated project workflow",
  async () => {
    const designer = await db.user.findUniqueOrThrow({
      where: { email: "designer@alpha.test" },
    });
    const read = (n: number) =>
      readFileSync("backend/fixtures/alpha-project-a-v" + n + ".txt", "utf8");
    await upload(designer, "A", new File([read(1)], "first.txt"));
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent("<p>" + read(2) + "</p>");
      const pdf = await page.pdf();
      await upload(designer, "A", new File([new Uint8Array(pdf)], "next.pdf"));
    } finally {
      await browser.close();
    }
    await db.$disconnect();
    expect((await versions(designer, "A")).map((v) => v.number)).toEqual([
      2, 1,
    ]);

    const reviewer = await db.user.findUniqueOrThrow({
      where: { email: "reviewer@alpha.test" },
    });
    const beta = await db.user.findUniqueOrThrow({
      where: { email: "reviewer@beta.test" },
    });
    const marketing = await db.user.findUniqueOrThrow({
      where: { email: "marketing@alpha.test" },
    });
    await expect(projectFor(beta, "A")).rejects.toMatchObject({ status: 404 });
    await expect(versions(marketing, "A")).rejects.toMatchObject({
      status: 403,
    });
    vi.mocked(askGroq)
      .mockRejectedValueOnce(new Problem(504, "Timeout"))
      .mockResolvedValueOnce({
        raw: JSON.stringify({ changes }),
        usage: { input: 10, output: 20, request: "test", latencyMs: 10 },
      });
    await expect(
      compare(designer, "A", { from: 1, to: 2 }),
    ).rejects.toMatchObject({ status: 504 });
    const pair = await db.comparison.findFirstOrThrow({
      where: { status: "pending" },
    });
    await retry(designer, pair.id);
    await compare(designer, "A", { from: 1, to: 2 });
    expect(askGroq).toHaveBeenCalledTimes(2);
    const pending = await changesFor(reviewer, "pending");
    expect(pending).toHaveLength(3);
    expect(await changesFor(marketing)).toHaveLength(0);
    const first = pending.find((c) => c.field === "Entrance facade")!.id;
    const second = pending.find((c) => c.field === "Clubhouse area")!.id;
    const approve = { verdict: "approved", comment: "Update the brochure." };
    await expect(decide(designer, first, approve)).rejects.toMatchObject({
      status: 403,
    });
    await expect(decide(beta, first, approve)).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      decide(reviewer, first, { ...approve, comment: " " }),
    ).rejects.toThrow();
    await decide(reviewer, first, approve);
    await expect(decide(reviewer, first, approve)).rejects.toMatchObject({
      status: 409,
    });
    await decide(reviewer, second, {
      verdict: "rejected",
      comment: "Retain previous area.",
    });
    expect(await alertsFor(marketing)).toHaveLength(1);
    expect(
      await db.notification.count({ where: { department: "Sales" } }),
    ).toBe(1);
    const published = await changesFor(marketing);
    expect(published).toHaveLength(1);
    expect(published[0].decision).not.toHaveProperty("comment");
    expect(await db.fact.count({ where: { org: "alpha", number: 2 } })).toBe(1);
    expect(await db.decision.count()).toBe(2);
  },
  30000,
);
