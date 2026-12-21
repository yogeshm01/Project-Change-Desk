import { readFile } from "node:fs/promises";
import { db } from "./db";
import { Actor, allow, check, Problem, projectFor } from "./policy";

export const normalize = (s: string) => s.replace(/\s+/g, " ").trim();
export function fields(text: string) {
  const result = new Map<string, string>();
  for (const line of normalize(text).split(/\.\s+(?=[^:.]{1,80}:)/)) {
    const pos = line.indexOf(":");
    const field = line.slice(0, pos).trim(),
      value = line
        .slice(pos + 1)
        .trim()
        .replace(/\.$/, "");
    check(
      pos > 0 && value && !result.has(field),
      400,
      "Expected unique, labelled project specifications.",
    );
    result.set(field, value);
  }
  check(
    result.size > 1 && result.has("Project"),
    400,
    "Missing project details.",
  );
  return result;
}

export async function extract(file: File) {
  check(file instanceof File && file.size > 0, 400, "Choose a non-empty file.");
  check(file.size <= 4 * 1024 * 1024, 413, "Choose a file up to 4 MiB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const pdf = file.name.toLowerCase().endsWith(".pdf");
  const mime = pdf ? "application/pdf" : "text/plain";
  check(
    (pdf || /\.txt$/i.test(file.name)) &&
      (!file.type || file.type === mime) &&
      pdf === (bytes.subarray(0, 5).toString() === "%PDF-"),
    415,
    "Use a TXT or text-based PDF.",
  );
  let text: string;
  try {
    if (pdf) {
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: new Uint8Array(bytes) });
      try {
        text = (await parser.getText({ pageJoiner: "\n" })).text;
      } finally {
        await parser.destroy();
      }
    } else text = new TextDecoder("utf8", { fatal: true }).decode(bytes);
  } catch {
    throw new Problem(
      400,
      "Could not read this file. Use UTF-8 text or a readable PDF.",
    );
  }
  check(
    text.trim() && !text.includes("\0"),
    400,
    "No readable text. Scanned PDFs are unsupported.",
  );
  check(text.length <= 30000, 413, "Maximum 30,000 characters.");
  return { text, bytes, mime, filename: file.name.slice(0, 200) };
}
export async function samplesFor(projectName: string) {
  const all = await Promise.all(
    ["alpha-project-a-v1", "alpha-project-a-v2", "beta-project-b-v1"].map(
      async (name) => ({
        name: name + ".txt",
        text: await readFile(
          process.cwd() + "/backend/fixtures/" + name + ".txt",
          "utf8",
        ),
      }),
    ),
  );
  return all.filter(
    (item) => fields(item.text).get("Project") === projectName + " (fictional)",
  );
}
export async function upload(user: Actor, project: string, file: File) {
  allow(user, "Designer");
  const p = await projectFor(user, project);
  const data = await extract(file);
  const values = fields(data.text);
  check(
    values.get("Project") === p.name + " (fictional)",
    400,
    "This brief belongs to a different project.",
  );
  const samples = await samplesFor(p.name);
  check(
    samples.some((sample) => normalize(sample.text) === normalize(data.text)),
    400,
    "Use the supplied synthetic assessment briefs only.",
  );
  values.delete("Project");
  const org = user.org;
  return db.$transaction(async (tx) => {
    // Raw SQL does not inherit the adapter's schema qualification.
    const schema = new URL(process.env.DATABASE_URL!).searchParams.get(
      "schema",
    );
    if (schema)
      await tx.$queryRaw`SELECT set_config('search_path',quote_ident(${schema}),true)`;
    await tx.$queryRaw`SELECT id FROM "Project" WHERE id=${project} AND org=${org} FOR UPDATE`;
    const previous = await tx.version.findFirst({
      where: { org, project },
      orderBy: { number: "desc" },
      select: { number: true, text: true },
    });
    if (previous) {
      const old = fields(previous.text);
      check(
        old.size === values.size + 1 &&
          [...values.keys()].every((k) => old.has(k)),
        400,
        "Include all the same specification fields as the previous version.",
      );
    }
    const number = (previous?.number || 0) + 1;
    await tx.version.create({
      data: { ...data, number, org, project, author: user.id },
    });
    if (number === 1)
      await tx.fact.createMany({
        data: [...values].map(([field, value]) => ({
          org,
          project,
          number,
          field,
          value,
        })),
      });
    return { number };
  });
}
export async function versions(user: Actor, project: string) {
  allow(user, "Designer", "Reviewer");
  await projectFor(user, project);
  return db.version.findMany({
    where: { org: user.org, project },
    select: {
      number: true,
      text: true,
      filename: true,
      created: true,
      uploader: { select: { email: true } },
    },
    orderBy: { number: "desc" },
  });
}
