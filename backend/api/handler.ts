import { decide, changesFor, alertsFor } from "@/backend/lib/decisions";
import { compare, retry } from "@/backend/lib/comparisons";
import { upload, versions } from "@/backend/lib/documents";
import { NextRequest, NextResponse } from "next/server";
import { current, login, logout, limit } from "@/backend/lib/session";
import { db } from "@/backend/lib/db";
import { check, Problem, projectFor, allow } from "@/backend/lib/policy";
import { ZodError } from "zod";
async function handle(req: NextRequest) {
  try {
    const post = req.method === "POST";
    const [, , resource, id, action, extra] = req.nextUrl.pathname.split("/");
    check(!extra);
    if (post) {
      const origin = req.headers.get("origin");
      check(
        origin &&
          origin ===
            (process.env.APP_ORIGIN ||
              req.nextUrl.protocol + "//" + req.headers.get("host")),
        403,
        "Invalid request origin.",
      );
      check(
        Number(req.headers.get("content-length") || 0) <=
          (action === "versions" ? 4 * 1024 * 1024 + 65536 : 16384),
        413,
        "Request too large.",
      );
      if (resource === "auth" && id === "login") {
        await limit(
          "signin:" + (req.headers.get("x-vercel-forwarded-for") || "local"),
          80,
          300,
        );
        const data = await req.json();
        await login(data?.email, data?.password);
        return NextResponse.json({ ok: true });
      }
      if (resource === "auth" && id === "logout") {
        await logout();
        return NextResponse.json({ ok: true });
      }
    }
    const user = await current();
    check(user, 401, "Sign in to continue.");
    allow(user, "Reviewer", "Designer", "Marketing", "Sales");
    const org = user.org;
    if (resource === "projects") {
      if (!id && !post)
        return NextResponse.json(await db.project.findMany({ where: { org } }));
      const p = await projectFor(user, id);
      if (!action && !post) return NextResponse.json(p);
      if (action === "versions") {
        if (!post) return NextResponse.json(await versions(user, id));
        allow(user, "Designer");
        const data = await req.formData().catch(() => {
          throw new Problem(400, "Choose a valid document.");
        });
        return NextResponse.json(
          await upload(user, id, data.get("file") as File),
          { status: 201 },
        );
      }
      if (post && action === "comparisons")
        return NextResponse.json(await compare(user, id, await req.json()));
    }
    if (post && resource === "comparisons" && action === "retry")
      return NextResponse.json(await retry(user, id));
    if (post && resource === "changes" && action === "decision")
      return NextResponse.json(await decide(user, id, await req.json()));
    if (!post && resource === "changes" && !id)
      return NextResponse.json(
        await changesFor(
          user,
          req.nextUrl.searchParams.get("status") || undefined,
          req.nextUrl.searchParams.get("project") || undefined,
        ),
      );
    if (!post && resource === "notifications" && !id)
      return NextResponse.json(await alertsFor(user));
    throw new Problem(404, "Resource unavailable");
  } catch (e) {
    if (e instanceof Problem)
      return NextResponse.json({ error: e.message }, { status: e.status });
    if (e instanceof ZodError || e instanceof SyntaxError)
      return NextResponse.json({ error: "Check your input." }, { status: 400 });
    const ref = crypto.randomUUID();
    console.error(
      "Request failed",
      ref,
      e instanceof Error ? e.name : "unknown",
    );
    return NextResponse.json(
      { error: "Request failed. Reference " + ref },
      { status: 500 },
    );
  }
}
export { handle as POST, handle as GET };
