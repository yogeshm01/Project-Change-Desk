import "dotenv/config";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const origin = process.env.TEST_ORIGIN || "http://127.0.0.1:3020";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 850 },
  });
  page.setDefaultTimeout(25000);
  page.on("pageerror", (e) => console.log(e.message.slice(0, 200)));
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname);
  });
  const snap = async (name) => {
    await page.screenshot({ path: "docs/screenshots/" + name + ".png", fullPage: true });
  };
  await page.goto(origin + "/login", { waitUntil: "networkidle" });
  await snap("login");
  for (const [org, role] of [
    ["alpha", "designer"],
    ["alpha", "marketing"],
    ["beta", "reviewer"],
  ]) {
    await page.getByLabel("Work email").fill(role + "@" + org + ".test");
    await page
      .locator("input[name=password]")
      .fill(process.env[(org + "_" + role + "_PASSWORD").toUpperCase()]);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/dashboard");
    await page
      .getByText(org === "beta" ? "Maple Court" : "Cedar Heights")
      .first()
      .waitFor();
    await snap(role);
    if (role === "designer") {
      await page.getByText("Manage briefs").click();
      await page.getByText("Upload a brief").waitFor();
      await snap("project");
      await page.setViewportSize({ width: 390, height: 844 });
      await snap("mobile");
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.setViewportSize({ width: 1366, height: 850 });
    } else {
      await page.goto(
        origin + (role === "marketing" ? "/review" : "/projects/A"),
      );
      await page.getByText("Page unavailable").waitFor();
      await page.getByText("Back to dashboard").click();
      await page.waitForURL("**/dashboard");
    }
    await page.getByText("Sign out").click();
    await page.waitForURL("**/login");
  }
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
