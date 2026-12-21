import { FileText } from "lucide-react";
import type { versions } from "../../backend/lib/documents";
export function VersionHistory({
  items,
}: {
  items: Awaited<ReturnType<typeof versions>>;
}) {
  return (
    <section className="panel stack">
      <h2>Version history · {items.length}</h2>
      {!items.length && (
        <p>No documents yet. Start with the original project brief.</p>
      )}
      {items.map((v) => (
        <details key={v.number}>
          <summary>
            <FileText size={18} /> V{v.number} · {v.filename}
          </summary>
          <small>
            {v.uploader?.email || "System import"} · {v.created.toUTCString()}
          </small>
          <p className="excerpt">{v.text}</p>
        </details>
      ))}
    </section>
  );
}
