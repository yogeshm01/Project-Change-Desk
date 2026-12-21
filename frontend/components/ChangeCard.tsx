import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import type { changesFor } from "../../backend/lib/decisions";
import { DecisionForm } from "./Actions";
export function Badge({ status }: { status: string }) {
  const Icon =
    status === "approved"
      ? CheckCircle2
      : status === "pending"
        ? Clock3
        : XCircle;
  return (
    <span className={"badge " + status}>
      <Icon />
      {status}
    </span>
  );
}
export function ChangeCard({
  item: c,
  reviewer,
  name,
}: {
  item: Awaited<ReturnType<typeof changesFor>>[number];
  reviewer: boolean;
  name: string;
}) {
  return (
    <article className="panel stack">
      <div className="spread">
        <div>
          <small>
            {name} · V{c.comparison.from} → V{c.comparison.to}
          </small>
          <h2>{c.field}</h2>
        </div>
        <Badge status={c.status} />
      </div>
      <div className="pair">
        {[c.oldValue, c.newValue].map((v, i) => (
          <div className={i ? "proposed fact" : "fact"} key={i}>
            <small>
              {i
                ? c.status === "approved"
                  ? "Approved"
                  : "Proposed"
                : "Previous"}
            </small>
            <h3>{v}</h3>
            {c.oldEvidence && <p>“{i ? c.newEvidence : c.oldEvidence}”</p>}
          </div>
        ))}
      </div>
      <div>
        <span className="badge inferred">
          Inferred impact · {c.affectedDepartments.join(" & ")}
        </span>
        {c.uncertain && <p>Uncertain · {c.reason}</p>}
        <p>Suggested action · {c.suggestedAction}</p>
      </div>
      {c.decision && (
        <div className="history">
          <small>
            {c.decision.reviewer?.email} {c.decision.created.toUTCString()}
          </small>
          <p>{c.decision.comment}</p>
        </div>
      )}
      {reviewer && c.status === "pending" && <DecisionForm id={c.id} />}
    </article>
  );
}
