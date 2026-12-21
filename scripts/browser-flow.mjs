import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import { changes } from "../tests/sample.mjs";
const live = process.env.DESK_TEST === "live";
if (
  (!live && process.env.DESK_TEST !== "1") ||
  !new URL(process.env.DATABASE_URL).searchParams
    .get("schema")
    ?.startsWith("check_")
)
  throw Error("Isolated test only");
let attempts = 0;
const mock = createServer(async (req, res) => {
  for await (const _ of req) {
  }
  res.setHeader("content-type", "application/json");
  if (++attempts === 1) {
    res.writeHead(504);
    return res.end("{}");
  }
  res.end(
    JSON.stringify({
      id: "test",
      choices: [{ message: { content: JSON.stringify({ changes }) } }],
    }),
  );
});
if (!live) {
  mock.listen(0, "127.0.0.1");
  await once(mock, "listening");
}
const port = 31378;
const origin = "http://127.0.0.1:" + port;
const app = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      APP_ORIGIN: origin,
      ...(live
        ? {}
        : {
            GROQ_API_KEY: "test-only",
            GROQ_BASE_URL: "http://127.0.0.1:" + mock.address().port,
          }),
    },
  },
);
let browser;
try {
  for (let i = 0; i < 50; i++) {
    if (app.exitCode !== null) throw Error("Server exited");
    if (
      await fetch(origin + "/login")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await sleep(200);
  }
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  page.setDefaultTimeout(live ? 35000 : 10000);
  page.on("pageerror", (err) => console.log(err.message.slice(0, 120)));
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function login(role, org = "alpha") {
    await page.goto(origin + "/login");
    await page.getByLabel("Work email").fill(role + "@" + org + ".test");
    await page
      .locator("input[name=password]")
      .fill(
        process.env[org.toUpperCase() + "_" + role.toUpperCase() + "_PASSWORD"],
      );
    await button("Sign in").click();
    await page.waitForURL("**/dashboard");
  }
  async function logout() {
    await button("Sign out").click();
    await page.waitForURL("**/login");
  }
  async function backup(name) {
    if (live)
      return page.screenshot({
        path: "docs/screenshots/live-" + name + ".png",
        fullPage: true,
      });
    await page.evaluate(() => {
      const el = document.createElement("div");
      el.id = "test-label";
      el.innerText = "Browser rehearsal · Simulated AI response";
      el.style.cssText =
        "text-align:center;background:#fff2cd;color:#614700;padding:8px;font:14px system-ui";
      document.body.prepend(el);
    });
    await page.screenshot({
      path: "docs/screenshots/rehearsal-" + name + ".png",
      fullPage: true,
    });
    await page.locator("#test-label").evaluate((el) => el.remove());
  }
  await login("designer");
  await page.getByText("Manage briefs").click();
  for (const n of [1, 2]) {
    if (n === 1)
      await page
        .locator("input[type=file]")
        .setInputFiles("backend/fixtures/alpha-project-a-v1.txt");
    else {
      const doc = await browser.newPage();
      const { b } = await import("../tests/sample.mjs");
      await doc.setContent("<p>" + b + "</p>");
      await page.locator("input[type=file]").setInputFiles({
        name: "revised.pdf",
        mimeType: "application/pdf",
        buffer: await doc.pdf(),
      });
      await doc.close();
    }
    await button("Upload version").click();
    await page.getByText("Version history · " + n).waitFor();
  }
  await page.reload();
  await button("Compare with Groq").click();
  if (!live) {
    await page.getByText(/Analysis paused/).waitFor();
    await backup("retry");
    await button("Retry analysis").click();
  }
  await page.getByText("3 changes detected").waitFor();
  assert.equal(await page.getByText(/Analysis timed out/).count(), 0);
  const result = await page.request.get(origin + "/api/changes");
  const findings = await result.json();
  assert.equal(findings.length, 3);
  for (const expected of changes) {
    const item = findings.find((c) => c.field === expected.field);
    assert.equal(item.status, "pending");
    assert.equal(item.oldValue, expected.oldValue);
    assert.equal(item.newValue, expected.newValue);
  }
  const first = findings.find((c) => c.field === "Entrance facade");
  assert(first.affectedDepartments.includes("Marketing"));
  console.log("Three correct pending changes");

  const denied = await page.request.post(
    origin + "/api/changes/" + first.id + "/decision",
    {
      headers: { origin },
      data: { comment: "Not allowed", verdict: "approved" },
    },
  );
  assert.equal(denied.status(), 403);
  await logout();
  await login("reviewer", "beta");
  assert.equal(
    (await page.request.get(origin + "/api/projects/A")).status(),
    404,
  );
  assert.equal(
    (
      await page.request.post(
        origin + "/api/changes/" + first.id + "/decision",
        {
          headers: { origin },
          data: { comment: "Wrong tenant", verdict: "approved" },
        },
      )
    ).status(),
    404,
  );
  await logout();
  await login("reviewer");
  await page.goto(origin + "/review");
  await backup("review");
  for (const [field, verdict] of [
    ["Entrance facade", "Approve"],
    ["Clubhouse area", "Reject"],
  ]) {
    const card = page.locator("article").filter({ hasText: field });
    await card.locator("textarea").fill("Checked both documents.");
    await card.getByRole("button", { name: verdict }).click();
    await card.waitFor({ state: "detached" });
  }
  const history = await (
    await page.request.get(origin + "/api/changes")
  ).json();
  for (const [field, status] of [
    ["Entrance facade", "approved"],
    ["Clubhouse area", "rejected"],
    ["Sales gallery opening", "pending"],
  ]) {
    const row = history.find((c) => c.field === field);
    assert.equal(row.status, status);
    if (status !== "pending")
      assert.equal(row.decision.comment, "Checked both documents.");
  }
  assert.equal(
    (
      await page.request.post(
        origin + "/api/changes/" + first.id + "/decision",
        {
          headers: { origin },
          data: { comment: "Duplicate", verdict: "approved" },
        },
      )
    ).status(),
    409,
  );
  console.log(
    "Tenant, role, decision history and duplicate protections passed",
  );
  await logout();
  await login("marketing");
  await page.goto(origin + "/notifications");
  await page.getByText("Entrance facade updated").waitFor();
  assert.equal(await page.locator("article").count(), 1);
  await backup("alert");
  await page.goto(origin + "/approved");
  assert.equal(await page.locator("article").count(), 1);
  assert(
    !/Checked both|1,350|22 March/.test(await page.locator("body").innerText()),
  );
  await page.goto(origin + "/projects/A");
  const facts = await page.locator("body").innerText();
  for (const value of [
    "terracotta",
    "1,200 sqm",
    "15 March 2027",
    "2 and 3 BHK",
  ])
    assert(facts.includes(value));
  assert.equal(
    (await page.request.get(origin + "/api/projects/A/versions")).status(),
    403,
  );
  await logout();
  if (live) console.log("Live Groq and Neon browser workflow passed");
  else {
    assert.equal(attempts, 2);
    console.log("Production browser flow passed using a local mock provider.");
  }
} finally {
  await browser?.close();
  app.kill();
  if (!live) mock.close();
}
