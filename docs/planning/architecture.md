# Application architecture

## Stack and boundaries

Use one TypeScript Next.js App Router application with React, Tailwind CSS and Node.js route handlers running locally, ready for a later Vercel deployment. Use Neon PostgreSQL through Prisma for persistent relational storage. Use Vitest for automated tests. See [rules.md](rules.md) for dependency choices.

```text
Browser → Next.js pages and forms → Node.js handlers → session and policy checks
                                                    ↓
                                  project, comparison and review services
                                      ↙                          ↘
                       Prisma → PostgreSQL           AI adapter → Groq
```

The browser only talks to this application. Server components use the same authorized services as HTTP handlers. Keep user-specific responses private and uncached across users. Use pooled database connections for requests and a migration connection for deployment. Persist small original files as database bytes alongside extracted text so hosting filesystem lifetime is irrelevant.

## Screens and request flow

1. Login creates a server session. Redirect to the tenant dashboard with permitted project cards, counts and navigation. Logout invalidates the session.
2. Designer opens Projects → Project details → Upload. Verify tenant and role, validate file bytes, extract text and insert the next numbered immutable version. Show history and two ordered version selectors.
3. Compare creates or reuses a comparison for the project and version pair. Claim the attempt atomically, call the configured provider outside a database transaction, validate findings, then save the complete result together. Show a distinct successful empty result when appropriate.
4. Reviewer opens Review queue → Change detail, compares excerpts and submits a comment and decision. In one transaction check scope and pending status, record the decision, update current values on approval and create department alerts. Reject stale decisions if the old value no longer matches the current fact.
5. Approved changes and Notifications read scoped projections. Never send full pending documents to department users. History is available to Designer and Reviewer.

## Data model

All business records carry organisation scope. Use composite foreign keys including organisation and project where applicable to prevent cross-tenant links.

| Entity | Key fields and constraints |
| --- | --- |
| Organisation | id, unique slug, name, brand colour |
| User / Session | organisation, unique login, password hash, role, department / hashed opaque token, user, expiry |
| Project | organisation, project code, name, unique code per tenant |
| DocumentVersion | project, number, original bytes, filename, type, text, uploadedBy, createdAt. Unique project and number |
| Comparison | project, oldVersion, newVersion, status, attempt, startedAt, safe error, provider, model, token counts. Unique ordered pair |
| Change | comparison, field, old/new values, both excerpts, departments, action, inference and uncertainty flags, status |
| Decision | unique change, reviewer, verdict, comment, decidedAt. Append-only |
| CurrentFact | unique project and field, value, source version, optional approved decision |
| Notification | project, change, department, createdAt. Unique change and department |

Initialize baseline facts from V1's labelled fields. Never promote an entire revised document after a partial decision. Retain source versions for audit. A new comparison must not roll back an approved fact from a newer version.

## States and endpoints

- Comparison runs from pending to processing to complete. On failure return to pending with a safe error. Expired processing attempts can be reclaimed. Only the latest attempt may commit. A pending comparison cannot be approved.
- A validated change starts pending and ends approved or rejected. Use a conditional update to prevent concurrent decisions.
- POST /api/auth/login and /api/auth/logout manage sessions.
- GET /api/projects and GET /api/projects/[id] return role-filtered results.
- GET or POST /api/projects/[id]/versions lists or uploads versions.
- POST /api/projects/[id]/comparisons and POST /api/comparisons/[id]/retry run analysis.
- GET /api/changes supports permitted status and project filters. POST /api/changes/[id]/decision records review.
- GET /api/notifications returns department-specific alerts.

## Repository layout

```text
app/                       Next.js routing and root layout
frontend/
  screens/                  Workspace, ErrorPage, NotFound
  components/               shared controls, change cards, uploads, history
  styles/                   globals.css
backend/
  api/                      handler.ts for all API routes
  lib/                      policy, sessions, database and workflows
    ai/                     Groq client and evidence validation
  prisma/                   schema.prisma, migrations and seed.mjs
  fixtures/                 three synthetic briefs
scripts/                    setup, database, checks and browser automation
tests/                      Vitest tests and sample responses
docs/
  planning/                 PRD, architecture, rules, phases, design and memory
  screenshots/              live and simulated backup images
.env.example, .gitignore, README.md, prisma.config.ts
package.json, package-lock.json, tsconfig.json, next.config.mjs, postcss.config.mjs
```

Provision each new tenant through the same idempotent seed or onboarding service. Insert configuration, project and hashed user credentials. For 100 organisations, retain one deployment, index tenant and status queries, monitor per-tenant usage and test isolation continuously.
