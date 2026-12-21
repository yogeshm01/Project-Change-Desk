import type { User } from "@prisma/client";
import { db } from "./db";
export type Actor = Pick<User, "id" | "org" | "role" | "email">;
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function check(
  ok: unknown,
  status = 404,
  message = "Resource unavailable",
): asserts ok {
  if (!ok) throw new Problem(status, message);
}
export function allow(user: Actor, ...roles: string[]) {
  check(roles.includes(user.role), 403, "Permission denied");
}
export function staff(user: Actor) {
  return ["Designer", "Reviewer"].includes(user.role);
}
export async function projectFor(user: Actor, id: string) {
  const project = await db.project.findFirst({ where: { id, org: user.org } });
  check(project);
  return project;
}
