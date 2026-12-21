import { z } from "zod";
import { db } from "./db";
import { Actor, allow, check, Problem, projectFor } from "./policy";
import { limit } from "./session";
import { askGroq } from "./ai/groq";
import { verify } from "./ai/evidence";
const pairSchema = z
  .object({
    from: z.number().int().positive(),
    to: z.number().int().positive(),
  })
  .refine((x) => x.from < x.to);
export async function compare(user: Actor, project: string, input: unknown) {
  allow(user, "Designer");
  await projectFor(user, project);
  const { from, to } = pairSchema.parse(input),
    org = user.org;
  const scope = { org, project, from, to };
  const docs = await db.version.findMany({
    where: { org, project, number: { in: [from, to] } },
    orderBy: { number: "asc" },
    select: { text: true },
  });
  check(docs.length === 2, 400, "Choose two existing versions.");
  const pair = await db.comparison.upsert({
    where: { org_project_from_to: scope },
    create: scope,
    update: {},
  });
  if (pair.status === "complete") return { id: pair.id };
  await limit("ai:" + user.id, 8, 300);
  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
  const attempt = pair.attempt + 1;
  const claim = await db.comparison.updateMany({
    where: {
      org,
      id: pair.id,
      attempt: pair.attempt,
      OR: [
        { status: "pending" },
        { status: "processing", started: { lt: new Date(Date.now() - 60000) } },
      ],
    },
    data: {
      status: "processing",
      attempt,
      started: new Date(),
      error: null,
      model,
    },
  });
  check(claim.count, 409, "Analysis already running. Refresh in a minute.");
  const where = { id: pair.id, org, attempt, status: "processing" };
  try {
    const [a, b] = docs.map((d) => d.text);
    const { raw, usage } = await askGroq(a, b, model);
    let changes;
    try {
      changes = verify(raw, a, b);
    } catch {
      throw new Problem(
        502,
        "AI evidence could not be verified. Retry analysis.",
      );
    }
    await db.$transaction(async (tx) => {
      const lock = await tx.comparison.updateMany({
        where,
        data: { status: "complete", usage },
      });
      check(lock.count, 409, "Another attempt replaced this run.");
      if (changes.length)
        await tx.change.createMany({
          data: changes.map((c) => ({ ...c, org, project, pair: pair.id })),
        });
    });
    return { id: pair.id };
  } catch (e) {
    const error =
      e instanceof Problem ? e.message : "Analysis interrupted. Retry later.";
    await db.comparison.updateMany({
      where,
      data: { status: "pending", error },
    });
    throw e;
  }
}
export async function retry(user: Actor, id: string) {
  allow(user, "Designer");
  const pair = await db.comparison.findFirst({ where: { org: user.org, id } });
  check(pair);
  return compare(user, pair.project, pair);
}
