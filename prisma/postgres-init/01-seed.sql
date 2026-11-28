CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'DONE');

CREATE TYPE "TaskPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" VARCHAR(191) NOT NULL,
    "email" VARCHAR(191) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "projects" (
    "id" UUID NOT NULL,
    "name" VARCHAR(191) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "project_members" (
    "project_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_members_pkey" PRIMARY KEY ("project_id","user_id")
);

CREATE TABLE "tasks" (
    "id" UUID NOT NULL,
    "title" VARCHAR(191) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "priority" "TaskPriority" NOT NULL DEFAULT 'MEDIUM',
    "assignee_id" UUID,
    "project_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "due_date" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

CREATE INDEX "projects_created_by_id_idx" ON "projects"("created_by_id");

CREATE INDEX "project_members_user_id_idx" ON "project_members"("user_id");

CREATE INDEX "tasks_project_id_idx" ON "tasks"("project_id");

CREATE INDEX "tasks_assignee_id_idx" ON "tasks"("assignee_id");

CREATE INDEX "tasks_status_idx" ON "tasks"("status");

ALTER TABLE "projects" ADD CONSTRAINT "projects_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "project_members" ADD CONSTRAINT "project_members_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "project_members" ADD CONSTRAINT "project_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tasks" ADD CONSTRAINT "tasks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tasks" ADD CONSTRAINT "tasks_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "_prisma_migrations" (
    "id" VARCHAR(36) NOT NULL,
    "checksum" VARCHAR(64) NOT NULL,
    "finished_at" TIMESTAMPTZ,
    "migration_name" VARCHAR(255) NOT NULL,
    "logs" TEXT,
    "rolled_back_at" TIMESTAMPTZ,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "applied_steps_count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "_prisma_migrations_pkey" PRIMARY KEY ("id")
);

INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "started_at", "applied_steps_count")
VALUES ('11111111-1111-4111-8111-111111111111', '6c92b054d2fe90bdd78963eab97315365bd30409ca0613c41c041d4d397d1427', CURRENT_TIMESTAMP, '20261127100145_init', CURRENT_TIMESTAMP, 1);

INSERT INTO "users" ("id", "name", "email", "password_hash", "updated_at") VALUES
('aebc5f33-ec4a-4249-b86b-bda1cc213907', 'Maya Chen', 'maya@studio.co', '$2b$12$maS8nC0chwcLaGpArSAC8.T6leYBK7sWCcuOAIxg5H48c4WBHlz/2', CURRENT_TIMESTAMP),
('31bcff34-f70b-4844-9b74-7b70343353d5', 'Noah Patel', 'noah@studio.co', '$2b$12$maS8nC0chwcLaGpArSAC8.T6leYBK7sWCcuOAIxg5H48c4WBHlz/2', CURRENT_TIMESTAMP),
('d46dbeb3-803d-4cf4-b726-310d9248f4de', 'Olivia Kim', 'olivia@studio.co', '$2b$12$maS8nC0chwcLaGpArSAC8.T6leYBK7sWCcuOAIxg5H48c4WBHlz/2', CURRENT_TIMESTAMP),
('502e4ae9-e20a-4291-a3b4-93d426cd5a09', 'Ethan Ross', 'ethan@studio.co', '$2b$12$maS8nC0chwcLaGpArSAC8.T6leYBK7sWCcuOAIxg5H48c4WBHlz/2', CURRENT_TIMESTAMP);

INSERT INTO "projects" ("id", "name", "description", "created_by_id", "updated_at") VALUES
('058819b1-334c-45b8-9f86-0163cc37566b', 'Website refresh', 'Sharper messaging and a cleaner product story.', 'aebc5f33-ec4a-4249-b86b-bda1cc213907', CURRENT_TIMESTAMP),
('42ba6ff9-601d-490d-a8f4-7f3e5f4c2a5c', 'Mobile app', 'A faster everyday workflow for iOS and Android.', '31bcff34-f70b-4844-9b74-7b70343353d5', CURRENT_TIMESTAMP),
('5382f747-541b-4a04-aad9-800c94d2524b', 'Spring campaign', 'Launch assets for the seasonal campaign.', 'aebc5f33-ec4a-4249-b86b-bda1cc213907', CURRENT_TIMESTAMP);

INSERT INTO "project_members" ("project_id", "user_id") VALUES
('058819b1-334c-45b8-9f86-0163cc37566b', 'aebc5f33-ec4a-4249-b86b-bda1cc213907'),
('058819b1-334c-45b8-9f86-0163cc37566b', '31bcff34-f70b-4844-9b74-7b70343353d5'),
('058819b1-334c-45b8-9f86-0163cc37566b', 'd46dbeb3-803d-4cf4-b726-310d9248f4de'),
('42ba6ff9-601d-490d-a8f4-7f3e5f4c2a5c', '31bcff34-f70b-4844-9b74-7b70343353d5'),
('42ba6ff9-601d-490d-a8f4-7f3e5f4c2a5c', 'aebc5f33-ec4a-4249-b86b-bda1cc213907'),
('42ba6ff9-601d-490d-a8f4-7f3e5f4c2a5c', '502e4ae9-e20a-4291-a3b4-93d426cd5a09'),
('5382f747-541b-4a04-aad9-800c94d2524b', 'aebc5f33-ec4a-4249-b86b-bda1cc213907'),
('5382f747-541b-4a04-aad9-800c94d2524b', 'd46dbeb3-803d-4cf4-b726-310d9248f4de'),
('5382f747-541b-4a04-aad9-800c94d2524b', '502e4ae9-e20a-4291-a3b4-93d426cd5a09');

INSERT INTO "tasks" ("id", "title", "description", "status", "priority", "assignee_id", "project_id", "created_by_id", "due_date", "updated_at") VALUES
('cbc65821-522b-45b0-8a3b-3e5638ad7ee4', 'Audit current pages', 'Map the existing pages and note the biggest content gaps.', 'DONE', 'MEDIUM', 'aebc5f33-ec4a-4249-b86b-bda1cc213907', '058819b1-334c-45b8-9f86-0163cc37566b', 'aebc5f33-ec4a-4249-b86b-bda1cc213907', '2026-11-30', CURRENT_TIMESTAMP),
('24590678-e3b8-42db-9021-6e86deeb9c7e', 'Draft new design system', 'Define typography, spacing, and reusable UI patterns.', 'IN_PROGRESS', 'HIGH', 'd46dbeb3-803d-4cf4-b726-310d9248f4de', '058819b1-334c-45b8-9f86-0163cc37566b', 'aebc5f33-ec4a-4249-b86b-bda1cc213907', '2026-12-05', CURRENT_TIMESTAMP),
('71045f16-6a1a-4b9e-b944-b9a62c52a352', 'Rewrite onboarding copy', 'Simplify the first-run experience with clearer guidance.', 'TODO', 'LOW', '31bcff34-f70b-4844-9b74-7b70343353d5', '058819b1-334c-45b8-9f86-0163cc37566b', 'aebc5f33-ec4a-4249-b86b-bda1cc213907', '2026-12-10', CURRENT_TIMESTAMP),
('9dcf64f6-54d5-4769-bcad-268fa64b555b', 'Set up analytics events', 'Track the key activation and retention events.', 'TODO', 'MEDIUM', '31bcff34-f70b-4844-9b74-7b70343353d5', '058819b1-334c-45b8-9f86-0163cc37566b', 'aebc5f33-ec4a-4249-b86b-bda1cc213907', '2026-12-15', CURRENT_TIMESTAMP),
('1c7727b7-ca30-421b-af22-7314c3da4681', 'Prototype notification flow', 'Design the permission prompt and notification settings.', 'IN_PROGRESS', 'HIGH', '502e4ae9-e20a-4291-a3b4-93d426cd5a09', '42ba6ff9-601d-490d-a8f4-7f3e5f4c2a5c', '31bcff34-f70b-4844-9b74-7b70343353d5', '2026-12-08', CURRENT_TIMESTAMP),
('647b4068-2221-4650-ae26-9d3946d0089c', 'Test offline mode', 'Check cached data and error states without a connection.', 'TODO', 'MEDIUM', 'aebc5f33-ec4a-4249-b86b-bda1cc213907', '42ba6ff9-601d-490d-a8f4-7f3e5f4c2a5c', '31bcff34-f70b-4844-9b74-7b70343353d5', '2026-12-12', CURRENT_TIMESTAMP),
('97c8065d-a52b-4d13-a8aa-be8596787d46', 'Create launch checklist', 'List owners and deadlines for every launch dependency.', 'DONE', 'LOW', '502e4ae9-e20a-4291-a3b4-93d426cd5a09', '5382f747-541b-4a04-aad9-800c94d2524b', 'aebc5f33-ec4a-4249-b86b-bda1cc213907', '2026-11-29', CURRENT_TIMESTAMP),
('5c0e60d9-c9a2-4bbe-8526-687c8ca2b14b', 'Prepare social assets', 'Produce square and story crops for the announcement.', 'TODO', 'HIGH', 'd46dbeb3-803d-4cf4-b726-310d9248f4de', '5382f747-541b-4a04-aad9-800c94d2524b', 'aebc5f33-ec4a-4249-b86b-bda1cc213907', '2026-12-18', CURRENT_TIMESTAMP);
