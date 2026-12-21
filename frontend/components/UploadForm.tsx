"use client";
import { useState } from "react";
import { UploadCloud, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
export default function UploadForm({
  project,
  samples,
}: {
  project: string;
  samples: { name: string; text: string }[];
}) {
  const router = useRouter();
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <form
      method="post"
      encType="multipart/form-data"
      className="panel stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setBusy(true);
        setMsg("");
        try {
          const res = await fetch("/api/projects/" + project + "/versions", {
            method: "POST",
            body: new FormData(form),
          });
          if (res.status === 413)
            throw Error(
              "File exceeds the upload limit. Choose a smaller brief.",
            );
          const result = await res.json();
          if (!res.ok) throw Error(result.error);
          setMsg("Version " + result.number + " saved.");
          form.reset();
          setFile(undefined);
          router.refresh();
        } catch (err) {
          setMsg(
            err instanceof Error ? err.message : "Upload failed. Try again.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>Upload a brief</h2>
      <div className="row">
        <small>Use demo briefs only</small>
        {samples.map((s, i) => (
          <a
            className="back underline"
            key={s.name}
            href={"data:text/plain;charset=utf-8," + encodeURIComponent(s.text)}
            download={s.name}
          >
            Download V{i + 1}
          </a>
        ))}
      </div>
      <label className="drop">
        {file ? <FileText /> : <UploadCloud />}
        <strong>{file?.name || "Choose a document"}</strong>
        <small>TXT or text-based PDF · 4 MiB · 30,000 characters</small>
        <input
          required
          type="file"
          name="file"
          accept=".txt,.pdf"
          onChange={(e) => {
            const selected = e.target.files?.[0];
            if (selected && selected.size > 4 * 1024 * 1024) {
              e.target.value = "";
              setFile(undefined);
              setMsg("Choose a file up to 4 MiB.");
              return;
            }
            setFile(selected);
            setMsg("");
          }}
        />
      </label>
      <button disabled={busy || !file}>
        {busy ? "Uploading…" : "Upload version"}
      </button>
      {msg && <p role="status">{msg}</p>}
    </form>
  );
}
