# Project Change Desk

[Live application](https://project-change-desk-dusky.vercel.app/) · [Sign in](https://project-change-desk-dusky.vercel.app/login) · [Projects API](https://project-change-desk-dusky.vercel.app/api/projects) · [GitHub repository](https://github.com/yogeshm01/Project-Change-Desk)

Designers upload revised real-estate briefs. Groq identifies changes and cites both versions. A reviewer decides each change separately. Only approved changes update current specifications and trigger department alerts.

Alpha and Beta share one application with separate projects and permissions. The API uses the same domain and session as the website. Opening the projects API while signed out returns HTTP 401.

## Try the demo

Use the test credentials shared separately. Use only the supplied synthetic documents.

| Account | Project | Access |
| --- | --- | --- |
| `designer@alpha.test` | Cedar Heights | Upload, compare and retry analysis |
| `reviewer@alpha.test` | Cedar Heights | Inspect evidence, approve or reject with a comment |
| `marketing@alpha.test` | Cedar Heights | View current facts, approved changes and Marketing alerts |
| `reviewer@beta.test` | Maple Court | Review Beta’s project only |

1. **Designer** — Open **Manage briefs** and check version history. For a fresh project, upload [Alpha V1](backend/fixtures/alpha-project-a-v1.txt) followed by [Alpha V2](backend/fixtures/alpha-project-a-v2.txt). Reuse existing versions if present. Select the pair and click **Compare with Groq**.
2. **Alpha Reviewer** — Open the [review queue](https://project-change-desk-dusky.vercel.app/review). Check each quotation against its source. Department assignments and suggested actions are AI inferences. Decisions are final, so use a fresh test project for a full rehearsal.
3. **Marketing** — Check the [approved feed](https://project-change-desk-dusky.vercel.app/approved) and [notifications](https://project-change-desk-dusky.vercel.app/notifications). Only approved changes assigned to Marketing generate Marketing alerts.
4. **Beta Reviewer** — Open [Maple Court](https://project-change-desk-dusky.vercel.app/projects/B), compare it with the [Beta brief](backend/fixtures/beta-project-b-v1.txt) and verify that [Alpha’s project API](https://project-change-desk-dusky.vercel.app/api/projects/A) returns HTTP 404.

| Expected change | Original | Revised |
| --- | --- | --- |
| Entrance facade | Limestone | Terracotta |
| Clubhouse area | 1,200 sqm | 1,350 sqm |
| Sales gallery opening | 15 March 2027 | 22 March 2027 |

The apartment mix stays at 2 and 3 BHK. Approving only the facade should leave the original area and opening date in effect.

[Dashboard screenshot](docs/screenshots/designer.png) · [Review queue](docs/screenshots/live-review.png) · [Marketing alert](docs/screenshots/live-alert.png)

## Architecture

```text
Browser → Next.js on Vercel → Session, organisation and role checks
                              ├── Prisma → Neon PostgreSQL
                              └── Groq → Schema and evidence validation

Reviewer decision → Database transaction → History, current facts and alerts
```

[Frontend](frontend/) · [Backend](backend/) · [Architecture](docs/planning/architecture.md) · [Database schema](backend/prisma/schema.prisma) · [Migration](backend/prisma/migrations/001_initial/migration.sql)

Server-side queries use the signed-in user’s organisation. The first upload establishes the baseline. Later uploads preserve the original files and version history. The server checks AI evidence against both documents and rejects missing, duplicate or unsupported changes. Failed analysis stays pending for retry. Approval checks the current value and prevents duplicate decisions.

## Local setup

Use Node.js 22.13+ and npm. Start with an empty Neon database or a dedicated development branch.

```bash
git clone https://github.com/yogeshm01/Project-Change-Desk.git
cd Project-Change-Desk
npm ci
node scripts/setup.mjs
```

The setup script creates a private `.env` from [.env.example](.env.example), generates test passwords and refuses to overwrite an existing file. Configure the following before migration.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled Neon connection for application queries |
| `DIRECT_URL` | Direct connection to the same database and branch for migrations |
| `GROQ_API_KEY` | Restricted server-side Groq test key |
| `GROQ_MODEL` | Defaults to `qwen/qwen3.8-27b` |
| `ALPHA_DESIGNER_PASSWORD`, `ALPHA_REVIEWER_PASSWORD`, `ALPHA_MARKETING_PASSWORD`, `BETA_REVIEWER_PASSWORD` | Generated credentials for initial seeding |
| `TEST_DATABASE_URL` | Local PostgreSQL connection for isolated tests |

```bash
npm run migrate
npm run seed
npm run dev
```

Open [localhost:3020](http://127.0.0.1:3020). Seeding creates both organisations, four accounts and Beta V1. Rerunning the seed preserves existing passwords and decisions. Never commit or share `.env`.

## Verification

| Command | Coverage |
| --- | --- |
| `npm run check && npm test` | TypeScript, document validation and AI evidence parsing |
| `npm run build` | Production build and sample-file packaging for pages and API routes |
| `npm run verify` | Neon configuration and seeded account checks |
| `npm run integration` | Access control, version history, timeout recovery, decisions and alerts |
| `npm run e2e` | Browser workflow with a simulated timeout and retry |
| `npm run live` | Real Groq comparison of the Alpha briefs |
| `npm run e2e:live` | Local production server, real Groq and a temporary Neon schema |

Install Chromium once with `npx playwright install chromium --only-shell` for integration and browser tests. Keep `npm run db` running in another terminal for `integration` and `e2e`. Build before either browser test. Live tests consume Groq quota.

## Deployment and limitations

Vercel deploys the frontend and API together from the repository root using the Next.js preset, `npm ci` and `npm run build`. Configure the database and Groq variables on the server. Run migrations from a trusted environment and seed a new database once. Keep seed passwords out of the hosted runtime.

- **Hosted verification** — Sign-in, tenant isolation, TXT uploads and live Groq comparison passed. The hosted PDF upload failed, and the browser test timed out before confirming approval. Use TXT for hosted comparisons. The full workflow has passed locally with live Groq and Neon.
- **Input limits** — Only the supplied synthetic briefs are accepted after whitespace normalization. Files are limited to 4 MiB and 30,000 extracted characters. Scanned PDFs and CAD files are unsupported.
- **Notifications** — Alerts are in-app only. Sales alerts are supported, but the four seeded accounts do not include a Sales login.

## Assessment notes

- **Time** — Initial implementation and verification took approximately 27 minutes (0.45 hours). This excludes subsequent testing and deployment work.
- **AI usage and cost** — One hosted comparison used 317 input and 441 output tokens. At the recorded rates of $0.80 and $4.00 per million tokens respectively, that is approximately $0.002 before any free allowance. Check [Groq pricing](https://console.groq.com/docs/models) for current rates.
- **Assistance and dependencies** — Codex assisted with planning, implementation, tests and documentation. Groq generates suggestions. Human reviewers control publication. Third-party packages include Next.js, React, Tailwind CSS, Prisma, bcryptjs, Zod, the Groq SDK, Vitest and Playwright. See the [dependency manifest](package.json) and [lockfile](package-lock.json) for the complete list and versions.
