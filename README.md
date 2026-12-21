# Project Change Desk

Two independent real-estate clients use one application to compare revisions, approve individual facts and notify affected departments. The UI runs locally at [127.0.0.1:3020](http://127.0.0.1:3020). Hosting and Git publication are deferred by the candidate. Use the synthetic [fixtures](backend/fixtures/) only.

![Designer dashboard](docs/screenshots/designer.png)

## Folder guide and deployment

| Folder | Purpose |
| --- | --- |
| [frontend](frontend/) | React screens, components and styling |
| [backend](backend/) | API handler, access control, Groq, document processing, Prisma and synthetic briefs |
| [app](app/) | Next.js route entries and root layout |
| [scripts](scripts/) | Setup, verification and browser automation |
| [tests](tests/) | Automated checks |
| [docs](docs/) | Planning documents and screenshots |

Deploy **one Next.js project**. Set the hosting root to the repository root (`.`), where package.json lives. Run `npm ci` with development dependencies and `npm run build`. Use the Next.js preset with its default output settings. A self-hosted Node server starts with `npm start`. The frontend uses server-rendered pages and same-origin API routes. Keep both folders together and configure secrets only on the server.

## Current workspace

The local Next.js app uses Neon for its database. The initial implementation and verification took about 27 minutes (0.45 hours). The local PostgreSQL instance is for tests. The direct Groq check and full browser run passed with a live key. See the [live review](docs/screenshots/live-review.png) and [Marketing alert](docs/screenshots/live-alert.png). This workspace has no public deployment or Git remote by request. See docs/planning/memory.md for the latest verification status.

## Run from a clean checkout

Use Node.js 22.13+ and npm. The initial local checks also ran on Node 20.19.6, where one Prisma development dependency emits an engine warning.

1. Run `npm ci` and `node scripts/setup.mjs`. Setup creates a private, ignored `.env` with random account passwords and a local test URL. It refuses to overwrite an existing file.
2. Use a dedicated, empty Neon project. Set `DATABASE_URL` to its pooled connection and `DIRECT_URL` to the direct connection for the same branch, database and role. Alternatively, after signing in with the Neon CLI, run `node scripts/connect-neon.mjs PROJECT_ID`. The helper obtains both URLs without printing them. Keep TLS enabled.
3. Set `GROQ_API_KEY` to a restricted Groq test key. The default `GROQ_MODEL` is `qwen/qwen3.8-27b`. No secondary provider, client-side keys or runtime mock mode are used. Missing credentials leave analysis pending.
4. Run `npm run migrate`, then `npm run seed`. The seed creates the two tenants, two projects, four accounts and Beta V1. Rerunning does not reset decisions or replace existing passwords.
5. Run `npm run dev`. For a production rehearsal use `npm run build` then `npm start -- -H 127.0.0.1 -p 3020` after stopping the dev server. Restart after changing credentials.

### Accounts

| Sign-in email | Local password variable | Scope |
| --- | --- | --- |
| designer@alpha.test | ALPHA_DESIGNER_PASSWORD | Upload, compare, retry and inspect decisions |
| reviewer@alpha.test | ALPHA_REVIEWER_PASSWORD | Review Cedar Heights |
| marketing@alpha.test | ALPHA_MARKETING_PASSWORD | Published facts, approved feed and Marketing alerts |
| reviewer@beta.test | BETA_REVIEWER_PASSWORD | Review Maple Court |

Share only the appropriate account details through a secure channel. Never share the entire environment file. Sales is supported as a department and role. Its alerts are stored even though the assessment specifies no seeded Sales account.

## Demonstration

1. Sign in as Designer. Open **Manage briefs**, download V1 and V2 or use the Alpha files under fixtures. Upload V1 then V2. Inspect both extracts and click **Compare with Groq**. If analysis fails, correct the reported issue and retry the saved pair.
2. Expect changes to the facade, clubhouse area and sales gallery opening. The apartment mix must be absent. Review evidence on both sides. Suggested actions and department assignments are inferences.
3. Sign in as Alpha Reviewer. Approve a change assigned to Marketing with a comment, reject another and leave one pending. Verify each status tab and the current fact list.
4. Sign in as Marketing. Check approved changes and notifications. Rejected and pending revisions, internal comments and raw briefs remain private.
5. As Beta Reviewer visit `/projects/A` and `/api/projects/A`. Both deny access. A Designer attempting the decision API receives 403. See [Phases.md](docs/planning/Phases.md) for interview timing.

## Architecture

```text
Browser → Next.js pages / route handlers → session and role checks
                                           ├─ Prisma → Neon PostgreSQL
                                           └─ Groq → schema and evidence checks
Reviewer → atomic decision → current fact + department alerts
```

[Architecture](docs/planning/architecture.md) · [Prisma schema](backend/prisma/schema.prisma) · [Migration](backend/prisma/migrations/001_initial/migration.sql) · [Implementation log](docs/planning/memory.md)

Tenant identity comes from a hashed server session. Queries include the tenant, and composite foreign keys constrain related records. The first document supplies the baseline. Later versions are immutable proposals. Approval checks the old fact and revision number in a transaction, preventing duplicates or stale overwrites. Rejections retain history. Only approved facts and alerts are exposed to department accounts.

The model has no tools or approval privileges. The server checks exact quoted labels, values, field coverage, duplicates and omissions before saving changes. Unverified findings fail closed. A 20-second timeout, pending state, attempt ownership, rate limits and successful-result reuse protect retries. A stalled attempt is reclaimable after one minute.

## Checks

| Command | What it verifies |
| --- | --- |
| `npm run verify` | Check Neon branch consistency, tenant counts and all seeded passwords without printing secrets |
| `npm run check` | TypeScript |
| `npm test` | Fast file and evidence tests. Database and live tests are opt-in |
| `npm run db` | Starts persistent local PostgreSQL for automated tests only. Leave running in another terminal |
| `npx playwright install chromium --only-shell` | Installs the test browser once |
| `npm run integration` | Isolated database schema, PDF and TXT, access control, timeout, retry, approval, rejection, scoped alerts and duplicate prevention |
| `npm run build && npm run e2e` | Runs the production app on port 31378 against a temporary local schema and a loopback mock Groq endpoint. Simulates a 504 then completes the workflow through Chromium |
| `node scripts/auth-check.mjs` | Checks both reviewer sessions, cross-tenant denials and logout on the running local app |
| `node scripts/screens.mjs` | Refreshes desktop and mobile backup screenshots on the local demo |
| `npm run build && npm run e2e:live` | Runs the full Chromium workflow against Groq and a temporary Neon schema. Uses real quota, writes live screenshots and drops the temporary schema on exit. |
| `npm run live` | Sends the two synthetic Alpha briefs to the real Groq endpoint and validates all three changes. Consumes quota |
| `npm audit` | Dependency report |

Offline integration and browser tests use `TEST_DATABASE_URL` on loopback port 55438. They create and drop only their own random schema. The live check uses the configured application database for provider cooldowns. Never point test scripts at client systems.

## Cost and troubleshooting

Groq lists Qwen 3.8 27B at $0.80 per million input tokens and $4.00 per million output tokens in its [model catalogue](https://console.groq.com/docs/models). Estimate recorded 21 December 2026 using the workspace clock. An illustrative 600 input and 500 output tokens cost about $0.00248 at those rates. Free-plan allowance may cover this. Check [account limits](https://console.groq.com/docs/rate-limits) and actual usage. This estimate is not a bill.

Inspect server logs for request IDs, latency, status and token counts. Compare failures are recorded without raw credentials or prompts. For a timeout check provider availability, model access and quota before retrying. For database outages check Neon branch availability, connection settings and migration status. For a hosting outage check deployment logs and roll back the affected release. Never bypass approval during recovery.

## Future deployment and limitations

- Deploy this repository as a Next.js application on Vercel or equivalent. Set server-only connection and Groq variables, use a direct migration connection in a trusted release step, seed once and keep seed passwords off the runtime host. Set optional APP_ORIGIN to the exact HTTPS origin if behind a proxy. Verify cookies, route access, host upload limits and a real comparison before sharing a restricted URL.
- To onboard a tenant, add a unique organisation and project configuration in backend/prisma/seed.mjs, set the role passwords and add approved synthetic fixtures to the demo allowlist. Beta illustrates this path. For scale, automate provisioning, add database row-level security, shared queue workers, monitoring, retention policies, pagination and tenant quotas.
- Demo input is limited to the supplied briefs after whitespace normalization. TXT must be UTF-8. Text PDFs must yield the same labelled content. Maximum 5 MiB and 30,000 extracted characters. No OCR, BIM, CAD, email or WhatsApp. Decisions are final in this demo. Sessions expire after eight hours.
- Codex assisted with planning, application code, tests, visual styling and documentation. Groq supplies runtime comparison suggestions. Next.js, React, Tailwind, Lucide, Prisma, node-postgres, bcryptjs, Zod, pdf-parse, Groq SDK, embedded-postgres, Vitest and Playwright are third-party dependencies. Exact versions are locked in package-lock.json. The candidate is responsible for explaining and modifying the submission live.
- See [backup screenshots](docs/screenshots/) and [memory.md](docs/planning/memory.md) for actual elapsed time, verification and remaining external dependencies.


### Backup demonstration

The [retry](docs/screenshots/rehearsal-retry.png), [review queue](docs/screenshots/rehearsal-review.png) and [Marketing notification](docs/screenshots/rehearsal-alert.png) screenshots come from a production browser test with simulated Groq responses. They illustrate the workflow without claiming a live model result.
