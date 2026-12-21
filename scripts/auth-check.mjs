import "dotenv/config";
import assert from "node:assert/strict";
const origin = process.env.TEST_ORIGIN || "http://127.0.0.1:3020";
for (const org of ["alpha", "beta"]) {
  const login = await fetch(origin + "/api/auth/login", {
    method: "POST",
    headers: { origin },
    body: JSON.stringify({
      email: "reviewer@" + org + ".test",
      password: process.env[org.toUpperCase() + "_REVIEWER_PASSWORD"],
    }),
  });
  assert.equal(login.status, 200);
  const headers = {
    cookie: login.headers.get("set-cookie").split(";")[0],
    origin,
  };
  const data = await (
    await fetch(origin + "/api/projects", { headers })
  ).json();
  assert.deepEqual(
    data.map((p) => p.org),
    [org],
  );
  assert.equal(
    (
      await fetch(origin + "/api/projects/" + (org === "alpha" ? "B" : "A"), {
        headers,
      })
    ).status,
    404,
  );
  await fetch(origin + "/api/auth/logout", { headers, method: "POST" });
  assert.equal(
    (await fetch(origin + "/api/projects", { headers })).status,
    401,
  );
  console.log(org, "passed");
}
