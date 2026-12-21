import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  LayoutGrid,
  FolderOpen,
  ClipboardList,
  CheckCircle2,
  Bell,
  ArrowUpRight,
  ShieldCheck,
  Layers3,
  Clock3,
  Files,
  ArrowRight,
  Inbox,
} from "lucide-react";
import { db } from "@/backend/lib/db";
import { current } from "@/backend/lib/session";
import { staff } from "@/backend/lib/policy";
import { versions, samplesFor } from "@/backend/lib/documents";
import { changesFor, alertsFor } from "@/backend/lib/decisions";
import { SignIn, SignOut, Compare, Retry } from "@/frontend/components/Actions";
import UploadForm from "@/frontend/components/UploadForm";
import { VersionHistory } from "@/frontend/components/VersionHistory";
import { Badge, ChangeCard } from "@/frontend/components/ChangeCard";
import { Blueprint, Brand } from "@/frontend/components/Blueprint";

function Login() {
  return (
    <main className="signin">
      <section className="art">
        <Brand />
        <div className="intro">
          <span className="eyebrow">Design coordination</span>
          <h1>
            Every revision,
            <br />
            in one place.
          </h1>
          <p>
            Compare project briefs, review changes and keep your teams up to
            date.
          </p>
        </div>
        <Blueprint />
      </section>
      <section className="right">
        <Brand />
        <div className="entry">
          <div className="glyph">
            <Layers3 />
          </div>
          <h1>Welcome back</h1>
          <p>Sign in to your project workspace.</p>
          <SignIn />
          <div className="secure">
            <ShieldCheck /> Access restricted to your organisation
          </div>
        </div>
      </section>
    </main>
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="empty">
      <Inbox />
      {children}
    </div>
  );
}
type Props = {
  params: Promise<{ view?: string[] }>;
  searchParams: Promise<{ status?: string; project?: string }>;
};
export default async function Page({ params, searchParams }: Props) {
  const u = await current();
  const [view = "dashboard", id, extra] = (await params).view || [];
  if (!u) return view === "login" ? <Login /> : redirect("/login");
  if (view === "login") redirect("/dashboard");
  const { org, role, tenant } = u,
    internal = staff(u),
    designer = role === "Designer",
    reviewer = role === "Reviewer";
  const nav = [
    { key: "dashboard", title: "Dashboard", icon: LayoutGrid },
    { key: "projects", title: "Projects", icon: FolderOpen },
    ...(internal
      ? [{ key: "review", title: "Review queue", icon: ClipboardList }]
      : []),
    { key: "approved", title: "Approved changes", icon: CheckCircle2 },
    ...(!internal
      ? [{ key: "notifications", title: "Notifications", icon: Bell }]
      : []),
  ];
  const active = nav.find((n) => n.key === view);
  if (!active || extra || (id && view !== "projects")) notFound();
  const projects = await db.project.findMany({
    where: { org },
    orderBy: { name: "asc" },
    include: { _count: { select: { versions: true } } },
  });
  const p = projects.find((v) => v.id === id);
  if (id && !p) notFound();
  const { status, project } = await searchParams;
  const filter =
    status && ["pending", "approved", "rejected"].includes(status)
      ? status
      : "pending";
  const [items, notifications, pending, history, pairs, facts] =
    await Promise.all([
      ["dashboard", "review", "approved"].includes(view)
        ? changesFor(
            u,
            view === "review"
              ? filter
              : view === "approved"
                ? "approved"
                : undefined,
            typeof project === "string" ? project : undefined,
          )
        : [],
      !internal && ["dashboard", "notifications"].includes(view)
        ? alertsFor(u)
        : [],
      internal ? db.change.count({ where: { org, status: "pending" } }) : 0,
      p && internal ? versions(u, p.id) : [],
      p && internal
        ? db.comparison.findMany({
            where: { org, project: p.id },
            orderBy: { started: "desc" },
            include: { _count: { select: { changes: true } } },
          })
        : [],
      p
        ? db.fact.findMany({
            where: { org, project: p.id },
            orderBy: { field: "asc" },
          })
        : [],
    ]);
  const name = (key: string) => projects.find((v) => v.id === key)?.name || "";
  const cards = (
    <div className="cards">
      {projects.map((v) => (
        <Link key={v.id} className="panel project" href={"/projects/" + v.id}>
          <div className="thumb">
            <Blueprint />
          </div>
          <div>
            <small>Project {v.id}</small>
            <h2>{v.name}</h2>
            <p>
              {internal
                ? v._count.versions + " document versions"
                : "View approved specifications"}
            </p>
          </div>
          <ArrowUpRight />
        </Link>
      ))}
    </div>
  );
  const stats = [
    {
      label: "Projects",
      value: projects.length,
      href: "projects",
      icon: FolderOpen,
    },
    internal
      ? {
          label: "Pending review",
          value: pending,
          href: "review",
          icon: Clock3,
        }
      : {
          label: "Department alerts",
          value: notifications.length,
          href: "notifications",
          icon: Bell,
        },
    {
      label: "Approved changes",
      value: items.filter((i) => i.status === "approved").length,
      href: "approved",
      icon: CheckCircle2,
    },
  ];
  return (
    <div
      className="workspace"
      style={{ "--brand": tenant.color } as React.CSSProperties}
    >
      <aside>
        <Brand />
        <nav>
          {nav.map((n) => (
            <Link
              key={n.key}
              aria-current={view === n.key ? "page" : undefined}
              href={"/" + n.key}
            >
              <n.icon />
              {n.title}
              {n.key === "review" && pending > 0 && <b>{pending}</b>}
            </Link>
          ))}
        </nav>
        <SignOut />
      </aside>
      <main className="content">
        <header>
          <span className="row">
            <span className="avatar">{tenant.name[0]}</span>
            {tenant.name} workspace
          </span>
          <div className="row">
            <span className="role">{role}</span>
            <small>{u.email}</small>
          </div>
        </header>
        <div className="body stack">
          <div className="spread">
            <div>
              {p && (
                <Link className="back" href="/projects">
                  ← All projects
                </Link>
              )}
              <h1>{p?.name || active.title}</h1>
            </div>
            {view === "dashboard" && designer && projects[0] && (
              <Link className="button" href={"/projects/" + projects[0].id}>
                <Files /> Manage briefs
              </Link>
            )}
          </div>
          {view === "dashboard" && (
            <>
              <div className="stats">
                {stats.map((s) => (
                  <Link className="panel stat" key={s.href} href={"/" + s.href}>
                    <div className="glyph">
                      <s.icon />
                    </div>
                    <div>
                      <p>{s.label}</p>
                      <h1>{s.value}</h1>
                    </div>
                  </Link>
                ))}
              </div>
              <h2>Your projects</h2>
              {cards}
              <div className="panel stack">
                <div className="spread">
                  <h2>{internal ? "Recent changes" : "Recently approved"}</h2>
                  <Link className="back row" href="/approved">
                    Approved feed <ArrowRight />
                  </Link>
                </div>
                {!items.length ? (
                  <Empty>
                    {internal
                      ? "No changes yet. Comparisons will appear here."
                      : "No approvals to display yet."}
                  </Empty>
                ) : (
                  items.slice(0, 6).map((c) => (
                    <Link
                      className="spread line"
                      key={c.id}
                      href={
                        c.status === "approved"
                          ? "/approved"
                          : "/review?status=" + c.status
                      }
                    >
                      <div>
                        <strong>{c.field}</strong>
                        <p>
                          {name(c.project)} · {c.oldValue} → {c.newValue}
                        </p>
                      </div>
                      <Badge status={c.status} />
                    </Link>
                  ))
                )}
              </div>
            </>
          )}
          {view === "projects" && !p && cards}
          {p && (
            <>
              {designer && (
                <div className="pair">
                  <UploadForm
                    project={p.id}
                    samples={await samplesFor(p.name)}
                  />
                  <Compare
                    key={
                      history.length +
                      "-" +
                      pairs.filter((pair) => pair.status === "complete").length
                    }
                    project={p.id}
                    numbers={history.map((v) => v.number)}
                  />
                </div>
              )}
              {pairs.length > 0 && (
                <section className="panel stack">
                  <h2>Analyses</h2>
                  {pairs.map((pair) => (
                    <div className="spread line" key={pair.id}>
                      <div>
                        <strong>
                          V{pair.from} → V{pair.to}
                        </strong>
                        <p>
                          {pair.status === "complete"
                            ? pair._count.changes
                              ? pair._count.changes + " changes detected"
                              : "No differences found"
                            : pair.error
                              ? "Analysis paused. Your files are saved. " +
                                pair.error
                              : "Processing · refresh for updates"}
                        </p>
                      </div>
                      {pair.status === "complete" && pair._count.changes > 0 ? (
                        <Link className="back" href={"/review?project=" + p.id}>
                          Review queue →
                        </Link>
                      ) : pair.status !== "complete" && designer ? (
                        <Retry id={pair.id} />
                      ) : null}
                    </div>
                  ))}
                </section>
              )}
              <section className="panel stack">
                <h2>Current specifications</h2>
                {facts.length ? (
                  facts.map((f) => (
                    <div className="spread line" key={f.field}>
                      <p>{f.field}</p>
                      <strong>
                        {f.value} <small>· V{f.number}</small>
                      </strong>
                    </div>
                  ))
                ) : (
                  <Empty>Waiting for the original brief.</Empty>
                )}
              </section>
              {internal && <VersionHistory items={history} />}
            </>
          )}
          {(view === "review" || view === "approved") && (
            <>
              {view === "review" && (
                <div className="row tabs">
                  {["pending", "approved", "rejected"].map((s) => (
                    <Link
                      key={s}
                      aria-current={filter === s ? "page" : undefined}
                      href={
                        "/review?status=" +
                        s +
                        (project
                          ? "&project=" + encodeURIComponent(project)
                          : "")
                      }
                    >
                      {s}
                    </Link>
                  ))}
                </div>
              )}
              {!items.length && (
                <Empty>
                  No {view === "review" ? filter : "approved"} changes.
                </Empty>
              )}
              {items.map((c) => (
                <ChangeCard
                  key={c.id}
                  item={c}
                  reviewer={reviewer}
                  name={name(c.project)}
                />
              ))}
            </>
          )}
          {view === "notifications" &&
            (notifications.length ? (
              notifications.map((n) => (
                <article key={n.id} className="panel stack">
                  <small>
                    {name(n.project)} · {role} · {n.created.toUTCString()}
                  </small>
                  <h2>{n.change.field} updated</h2>
                  <strong>
                    {n.change.oldValue} → {n.change.newValue}
                  </strong>
                  <p>Suggested action · {n.change.suggestedAction}</p>
                </article>
              ))
            ) : (
              <Empty>No alerts for {role} yet.</Empty>
            ))}
        </div>
      </main>
    </div>
  );
}
