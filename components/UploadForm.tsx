"use client";
import { useState } from "react";
import { UploadCloud, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
export default function UploadForm({ project }: { project: string }) {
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
      <label className="drop">
        {file ? <FileText /> : <UploadCloud />}
        <strong>{file?.name || "Choose a document"}</strong>
        <small>TXT or text-based PDF · 5 MB · 30,000 characters</small>
        <input
          required
          type="file"
          name="file"
          accept=".txt,.pdf"
          onChange={(e) => {
            setFile(e.target.files?.[0]);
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
