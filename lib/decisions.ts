import { z } from "zod";
import { db } from "./db";
import { Actor, allow, check, staff } from "./policy";
const schema = z.object({
  verdict: z.enum(["approved", "rejected"]),
  comment: z.string().trim().min(1).max(1000),
});
export async function decide(user: Actor, id: string, input: unknown) {
  allow(user, "Reviewer");
  const { verdict, comment } = schema.parse(input);
  const org = user.org;
  return db.$transaction(async (tx) => {
    const item = await tx.change.findFirst({
      where: { id, org, comparison: { status: "complete" } },
      include: { comparison: true },
    });
    check(item);
    const { project, field, comparison } = item;
    const updated = await tx.change.updateMany({
      where: { id, org, status: "pending" },
      data: { status: verdict },
    });
    check(updated.count, 409, "Already reviewed. Refresh to see the decision.");
    const scope = { org, project, changeId: id };
    await tx.decision.create({
      data: { ...scope, comment, verdict, author: user.id },
    });
    if (verdict === "approved") {
      const applied = await tx.fact.updateMany({
        where: {
          org,
          project,
          field,
          value: item.oldValue,
          number: { lt: comparison.to },
        },
        data: { value: item.newValue, number: comparison.to },
      });
      check(
        applied.count,
        409,
        "The approved value has changed. Compare against the current specification before approving.",
      );
      await tx.notification.createMany({
        data: item.affectedDepartments.map((department) => ({
          ...scope,
          department,
        })),
      });
    }
    return { id, status: verdict };
  });
}
export async function changesFor(
  user: Actor,
  status?: string,
  project?: string,
) {
  allow(user, "Designer", "Reviewer", "Marketing", "Sales");
  if (!staff(user))
    check(
      !status || status === "approved",
      403,
      "Only approved changes are available.",
    );
  const internal = staff(user);
  return db.change.findMany({
    where: { org: user.org, project, status: internal ? status : "approved" },
    orderBy: { comparison: { started: "desc" } },
    select: {
      id: true,
      project: true,
      status: true,
      field: true,
      oldValue: true,
      newValue: true,
      affectedDepartments: true,
      impactInferred: true,
      suggestedAction: true,
      uncertain: true,
      reason: true,
      oldEvidence: internal,
      newEvidence: internal,
      comparison: { select: { from: true, to: true } },
      decision: {
        select: {
          created: true,
          comment: internal,
          reviewer: internal ? { select: { email: true } } : false,
        },
      },
    },
  });
}
export async function alertsFor(user: Actor) {
  allow(user, "Marketing", "Sales");
  return db.notification.findMany({
    where: {
      org: user.org,
      department: user.role,
      change: { status: "approved" },
    },
    orderBy: { created: "desc" },
    select: {
      id: true,
      created: true,
      project: true,
      department: true,
      change: {
        select: {
          field: true,
          oldValue: true,
          newValue: true,
          suggestedAction: true,
        },
      },
    },
  });
}
