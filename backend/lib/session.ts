import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { check } from "./policy";
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export async function limit(key: string, n: number, seconds: number) {
  const window = seconds * 1000,
    slot = Math.floor(Date.now() / window),
    id = digest(key) + slot;
  const row = await db.limit.upsert({
    where: { id },
    create: { id, count: 1, expires: new Date((slot + 1) * window) },
    update: { count: { increment: 1 } },
  });
  check(row.count <= n, 429, "Too many attempts. Try again in a few minutes.");
}
export async function login(email: string, password: string) {
  check(
    typeof email === "string" &&
      typeof password === "string" &&
      password.length <= 100 &&
      email.length <= 120,
    400,
    "Enter your account details.",
  );
  email = email.trim().toLowerCase();
  await limit("login:" + email, 15, 300);
  const user = await db.user.findUnique({ where: { email } });
  check(
    user && (await bcrypt.compare(password, user.hash)),
    401,
    "Incorrect email or password.",
  );
  await logout();
  const token = randomBytes(32).toString("hex"),
    expires = new Date(Date.now() + 8 * 3600000);
  await db.session.create({
    data: { token: digest(token), expires, userId: user.id },
  });
  (await cookies()).set("desk", token, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      !!process.env.VERCEL || process.env.APP_ORIGIN?.startsWith("https://"),
    expires,
    path: "/",
  });
}
async function key() {
  return digest((await cookies()).get("desk")?.value || "");
}
export async function logout() {
  await db.session.deleteMany({ where: { token: await key() } });
  (await cookies()).delete("desk");
}
export async function current() {
  if (!(await cookies()).has("desk")) return undefined;
  const s = await db.session.findFirst({
    where: { token: await key(), expires: { gt: new Date() } },
    select: {
      user: {
        select: { id: true, email: true, role: true, org: true, tenant: true },
      },
    },
  });
  return s?.user;
}
