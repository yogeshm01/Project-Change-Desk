-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Organisation" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,

    CONSTRAINT "Organisation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "org" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "role" TEXT NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("token")
);

-- CreateTable
CREATE TABLE "Limit" (
    "id" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Limit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "org" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Version" (
    "id" TEXT NOT NULL,
    "org" TEXT NOT NULL,
    "project" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "filename" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "bytes" BYTEA NOT NULL,
    "text" TEXT NOT NULL,
    "author" TEXT,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Version_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Fact" (
    "org" TEXT NOT NULL,
    "project" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "number" INTEGER NOT NULL,

    CONSTRAINT "Fact_pkey" PRIMARY KEY ("org","project","field")
);

-- CreateTable
CREATE TABLE "Comparison" (
    "id" TEXT NOT NULL,
    "org" TEXT NOT NULL,
    "project" TEXT NOT NULL,
    "from" INTEGER NOT NULL,
    "to" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "attempt" INTEGER NOT NULL DEFAULT 0,
    "started" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "error" TEXT,
    "model" TEXT,
    "usage" JSONB,

    CONSTRAINT "Comparison_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Change" (
    "id" TEXT NOT NULL,
    "org" TEXT NOT NULL,
    "project" TEXT NOT NULL,
    "pair" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "oldValue" TEXT NOT NULL,
    "newValue" TEXT NOT NULL,
    "oldEvidence" TEXT NOT NULL,
    "newEvidence" TEXT NOT NULL,
    "affectedDepartments" TEXT[],
    "suggestedAction" TEXT NOT NULL,
    "impactInferred" BOOLEAN NOT NULL,
    "uncertain" BOOLEAN NOT NULL,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',

    CONSTRAINT "Change_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Decision" (
    "id" TEXT NOT NULL,
    "org" TEXT NOT NULL,
    "project" TEXT NOT NULL,
    "changeId" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "verdict" TEXT NOT NULL,
    "comment" TEXT NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Decision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "org" TEXT NOT NULL,
    "project" TEXT NOT NULL,
    "changeId" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_org_id_key" ON "User"("org", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Project_org_id_key" ON "Project"("org", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Version_org_project_number_key" ON "Version"("org", "project", "number");

-- CreateIndex
CREATE UNIQUE INDEX "Comparison_org_project_from_to_key" ON "Comparison"("org", "project", "from", "to");

-- CreateIndex
CREATE UNIQUE INDEX "Comparison_org_project_id_key" ON "Comparison"("org", "project", "id");

-- CreateIndex
CREATE INDEX "Change_org_status_idx" ON "Change"("org", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Change_pair_field_key" ON "Change"("pair", "field");

-- CreateIndex
CREATE UNIQUE INDEX "Change_org_project_id_key" ON "Change"("org", "project", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Decision_changeId_key" ON "Decision"("changeId");

-- CreateIndex
CREATE UNIQUE INDEX "Decision_org_project_changeId_key" ON "Decision"("org", "project", "changeId");

-- CreateIndex
CREATE INDEX "Notification_org_department_idx" ON "Notification"("org", "department");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_changeId_department_key" ON "Notification"("changeId", "department");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_org_fkey" FOREIGN KEY ("org") REFERENCES "Organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_org_fkey" FOREIGN KEY ("org") REFERENCES "Organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Version" ADD CONSTRAINT "Version_org_project_fkey" FOREIGN KEY ("org", "project") REFERENCES "Project"("org", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Version" ADD CONSTRAINT "Version_org_author_fkey" FOREIGN KEY ("org", "author") REFERENCES "User"("org", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Fact" ADD CONSTRAINT "Fact_org_project_number_fkey" FOREIGN KEY ("org", "project", "number") REFERENCES "Version"("org", "project", "number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comparison" ADD CONSTRAINT "Comparison_org_project_from_fkey" FOREIGN KEY ("org", "project", "from") REFERENCES "Version"("org", "project", "number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comparison" ADD CONSTRAINT "Comparison_org_project_to_fkey" FOREIGN KEY ("org", "project", "to") REFERENCES "Version"("org", "project", "number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Change" ADD CONSTRAINT "Change_org_project_pair_fkey" FOREIGN KEY ("org", "project", "pair") REFERENCES "Comparison"("org", "project", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Decision" ADD CONSTRAINT "Decision_org_project_changeId_fkey" FOREIGN KEY ("org", "project", "changeId") REFERENCES "Change"("org", "project", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Decision" ADD CONSTRAINT "Decision_org_author_fkey" FOREIGN KEY ("org", "author") REFERENCES "User"("org", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_org_project_changeId_fkey" FOREIGN KEY ("org", "project", "changeId") REFERENCES "Change"("org", "project", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

