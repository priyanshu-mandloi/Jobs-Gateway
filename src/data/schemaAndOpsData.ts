import { ChecklistItem, RunCommandStep, SchemaTable } from '../types/phase1';

export const SCHEMA_TABLES: SchemaTable[] = [
  {
    name: 'users',
    module: 'User Management',
    purpose: 'Core account records with BCrypt password hashes and constrained roles.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK · gen_random_uuid()' },
      { name: 'email', type: 'VARCHAR(255)', constraints: 'NOT NULL · UNIQUE' },
      { name: 'password_hash', type: 'VARCHAR(255)', constraints: 'NOT NULL' },
      { name: 'full_name', type: 'VARCHAR(150)', constraints: 'NOT NULL' },
      { name: 'role', type: 'VARCHAR(32)', constraints: 'CHECK (USER, ADMIN)' },
      { name: 'is_active', type: 'BOOLEAN', constraints: 'DEFAULT TRUE' },
      { name: 'created_at / updated_at', type: 'TIMESTAMPTZ', constraints: 'NOT NULL · NOW()' },
    ],
    indexes: ['PK users_pkey', 'UNIQUE users_email_key'],
  },
  {
    name: 'user_profiles',
    module: 'User Management',
    purpose: 'Candidate contact details, compensation targets, notice period, and public profile links.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'user_id', type: 'UUID', constraints: 'UNIQUE · FK users(id)' },
      { name: 'location / current_title', type: 'VARCHAR(150)', constraints: 'NULLABLE' },
      { name: 'total_experience_years', type: 'NUMERIC(4,1)', constraints: 'CHECK >= 0' },
      { name: 'current_salary / expected_salary', type: 'NUMERIC(14,2)', constraints: 'NULLABLE' },
      { name: 'currency', type: 'VARCHAR(3)', constraints: 'DEFAULT INR' },
      { name: 'notice_period_days', type: 'INTEGER', constraints: 'CHECK >= 0' },
    ],
    indexes: ['UNIQUE user_profiles_user_id_key'],
  },
  {
    name: 'resumes',
    module: 'Resume Management',
    purpose: 'Uploaded PDF metadata, extracted plain text, and validated JSON structured profile.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'user_id', type: 'UUID', constraints: 'FK users(id)' },
      { name: 'file_name / storage_key', type: 'VARCHAR / TEXT', constraints: 'NOT NULL' },
      { name: 'mime_type / file_size_bytes', type: 'VARCHAR / BIGINT', constraints: 'CHECK size > 0' },
      { name: 'raw_text', type: 'TEXT', constraints: 'NULLABLE' },
      { name: 'parsed_json', type: 'JSONB', constraints: 'NULLABLE' },
      { name: 'is_primary', type: 'BOOLEAN', constraints: 'DEFAULT FALSE' },
    ],
    indexes: ['idx_resumes_user_id'],
  },
  {
    name: 'resume_skills',
    module: 'Resume Management',
    purpose: 'Normalized technical and domain skills linked to a specific resume.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'resume_id', type: 'UUID', constraints: 'FK resumes(id)' },
      { name: 'skill_name', type: 'VARCHAR(120)', constraints: 'NOT NULL' },
      { name: 'category / proficiency_level', type: 'VARCHAR', constraints: 'NULLABLE' },
    ],
    indexes: ['uq_resume_skill (resume_id, skill_name)'],
  },
  {
    name: 'resume_experiences',
    module: 'Resume Management',
    purpose: 'Work history records extracted from resumes without fabricated entries.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'resume_id', type: 'UUID', constraints: 'FK resumes(id)' },
      { name: 'company_name / job_title', type: 'VARCHAR(180)', constraints: 'NOT NULL' },
      { name: 'start_date / end_date', type: 'DATE', constraints: 'NULLABLE' },
      { name: 'is_current', type: 'BOOLEAN', constraints: 'DEFAULT FALSE' },
    ],
    indexes: ['FK resumes(id) ON DELETE CASCADE'],
  },
  {
    name: 'resume_educations',
    module: 'Resume Management',
    purpose: 'Academic credentials associated with an uploaded resume.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'resume_id', type: 'UUID', constraints: 'FK resumes(id)' },
      { name: 'institution', type: 'VARCHAR(200)', constraints: 'NOT NULL' },
      { name: 'degree / field_of_study', type: 'VARCHAR(150)', constraints: 'NULLABLE' },
      { name: 'start_year / end_year', type: 'INTEGER', constraints: 'NULLABLE' },
    ],
    indexes: ['FK resumes(id) ON DELETE CASCADE'],
  },
  {
    name: 'resume_projects',
    module: 'Resume Management',
    purpose: 'Notable projects and verified technology stacks from resumes.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'resume_id', type: 'UUID', constraints: 'FK resumes(id)' },
      { name: 'title', type: 'VARCHAR(180)', constraints: 'NOT NULL' },
      { name: 'tech_stack', type: 'TEXT[]', constraints: 'DEFAULT {}' },
      { name: 'project_url', type: 'TEXT', constraints: 'NULLABLE' },
    ],
    indexes: ['FK resumes(id) ON DELETE CASCADE'],
  },
  {
    name: 'job_preferences',
    module: 'Job Preferences',
    purpose: 'Per-user target titles, salary expectations, locations, work modes, and exclusions.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'user_id', type: 'UUID', constraints: 'UNIQUE · FK users(id)' },
      { name: 'preferred_titles / technical_skills', type: 'TEXT[]', constraints: 'NOT NULL' },
      { name: 'min_experience_years / max_experience_years', type: 'NUMERIC(4,1)', constraints: 'CHECK max >= min' },
      { name: 'min_salary / expected_salary', type: 'NUMERIC(14,2)', constraints: 'NULLABLE' },
      { name: 'excluded_companies / excluded_keywords', type: 'TEXT[]', constraints: 'NOT NULL' },
    ],
    indexes: ['UNIQUE job_preferences_user_id_key'],
  },
  {
    name: 'priority_configs',
    module: 'Priority Engine',
    purpose: 'Configurable P1, P2, and P3 score thresholds and deterministic scoring weights summing to 1.00.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'user_id', type: 'UUID', constraints: 'FK users(id)' },
      { name: 'priority_level', type: 'VARCHAR(2)', constraints: 'CHECK (P1, P2, P3)' },
      { name: 'min_match_score', type: 'NUMERIC(5,2)', constraints: 'CHECK 0..100' },
      { name: 'skill / experience / salary / location / role weight', type: 'NUMERIC(5,2)', constraints: 'CHECK sum = 1.00' },
    ],
    indexes: ['uq_user_priority (user_id, priority_level)'],
  },
  {
    name: 'job_portals',
    module: 'Job Discovery',
    purpose: 'Registry of supported portals (Naukri, Instahyre, Wellfound, Indeed, Apna Jobs) and permitted integration mode.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'portal_code', type: 'VARCHAR(40)', constraints: 'UNIQUE · NOT NULL' },
      { name: 'display_name', type: 'VARCHAR(100)', constraints: 'NOT NULL' },
      { name: 'adapter_key', type: 'VARCHAR(80)', constraints: 'UNIQUE · NOT NULL' },
      { name: 'integration_mode', type: 'VARCHAR(40)', constraints: 'CHECK OFFICIAL_API / USER_AUTHORIZED_BROWSER / MANUAL_IMPORT' },
    ],
    indexes: ['UNIQUE portal_code', 'UNIQUE adapter_key'],
  },
  {
    name: 'jobs',
    module: 'Job Discovery',
    purpose: 'Canonical normalized job records deduplicated by portal and external job identifier.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'portal_id', type: 'UUID', constraints: 'FK job_portals(id)' },
      { name: 'external_job_id', type: 'VARCHAR(255)', constraints: 'NOT NULL' },
      { name: 'title / company_name', type: 'VARCHAR', constraints: 'NOT NULL' },
      { name: 'work_mode', type: 'VARCHAR(32)', constraints: 'CHECK REMOTE / HYBRID / ONSITE' },
      { name: 'required_skills / preferred_skills', type: 'TEXT[]', constraints: 'NOT NULL' },
    ],
    indexes: ['uq_portal_external_job', 'idx_jobs_portal_discovered', 'idx_jobs_company_title'],
  },
  {
    name: 'job_matches',
    module: 'AI Job Matching',
    purpose: 'Deterministic component scores, missing skills, assigned priority, and semantic AI explanation.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'user_id / job_id / resume_id', type: 'UUID', constraints: 'FKs' },
      { name: 'match_score', type: 'NUMERIC(5,2)', constraints: 'CHECK 0..100' },
      { name: 'priority_level', type: 'VARCHAR(2)', constraints: 'CHECK (P1, P2, P3)' },
      { name: 'matched_skills / missing_skills', type: 'TEXT[]', constraints: 'NOT NULL' },
      { name: 'semantic_analysis_json', type: 'JSONB', constraints: 'NULLABLE' },
      { name: 'is_excluded', type: 'BOOLEAN', constraints: 'DEFAULT FALSE' },
    ],
    indexes: ['uq_user_job_match', 'idx_job_matches_user_priority_score'],
  },
  {
    name: 'applications',
    module: 'Application Tracker',
    purpose: 'Tracks lifecycle stage and explicit user submission confirmation per user-job pair.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'user_id / job_id / resume_id', type: 'UUID', constraints: 'FKs' },
      { name: 'status', type: 'VARCHAR(32)', constraints: 'CHECK SAVED..OFFER (8 states)' },
      { name: 'user_confirmed_submission', type: 'BOOLEAN', constraints: 'DEFAULT FALSE' },
      { name: 'applied_at', type: 'TIMESTAMPTZ', constraints: 'NULLABLE' },
    ],
    indexes: ['uq_user_job_application', 'idx_applications_user_status'],
  },
  {
    name: 'application_status_history',
    module: 'Application Tracker',
    purpose: 'Immutable timestamped audit trail of every status transition.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'application_id', type: 'UUID', constraints: 'FK applications(id)' },
      { name: 'previous_status / new_status', type: 'VARCHAR(32)', constraints: 'NOT NULL new_status' },
      { name: 'change_reason', type: 'TEXT', constraints: 'NULLABLE' },
      { name: 'changed_at', type: 'TIMESTAMPTZ', constraints: 'NOT NULL · NOW()' },
    ],
    indexes: ['idx_application_history_app_changed'],
  },
  {
    name: 'screening_answers',
    module: 'Application Assistance',
    purpose: 'Stores AI-drafted answers alongside user-edited final text per application question.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'application_id', type: 'UUID', constraints: 'FK applications(id)' },
      { name: 'question_text', type: 'TEXT', constraints: 'NOT NULL' },
      { name: 'generated_answer', type: 'TEXT', constraints: 'NOT NULL' },
      { name: 'user_edited_answer', type: 'TEXT', constraints: 'NULLABLE' },
    ],
    indexes: ['FK applications(id) ON DELETE CASCADE'],
  },
  {
    name: 'discovery_schedules',
    module: 'Notifications & Scheduling',
    purpose: 'Per-user cron expression, timezone, daily digest toggle, and minimum priority trigger.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'user_id', type: 'UUID', constraints: 'FK users(id)' },
      { name: 'cron_expression / timezone', type: 'VARCHAR(64)', constraints: 'NOT NULL' },
      { name: 'min_notification_priority', type: 'VARCHAR(2)', constraints: 'CHECK (P1, P2, P3)' },
      { name: 'last_run_at / next_run_at', type: 'TIMESTAMPTZ', constraints: 'NULLABLE' },
    ],
    indexes: ['FK users(id) ON DELETE CASCADE'],
  },
  {
    name: 'notifications',
    module: 'Notifications & Scheduling',
    purpose: 'Unread and historical alerts for high-priority jobs and daily summaries.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PK' },
      { name: 'user_id / job_id', type: 'UUID', constraints: 'FKs' },
      { name: 'notification_type', type: 'VARCHAR(40)', constraints: 'NOT NULL' },
      { name: 'title / message', type: 'VARCHAR / TEXT', constraints: 'NOT NULL' },
      { name: 'is_read', type: 'BOOLEAN', constraints: 'DEFAULT FALSE' },
    ],
    indexes: ['idx_notifications_user_unread'],
  },
];

export const RUN_STEPS: RunCommandStep[] = [
  {
    id: 'step-env',
    stepNumber: 1,
    title: 'Copy environment variable templates',
    description: 'Create local .env files from each template and populate local PostgreSQL credentials and a base64 JWT secret before starting services.',
    unixCommand: `cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
cp extension/.env.example extension/.env`,
    powershellCommand: `Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
Copy-Item extension/.env.example extension/.env`,
    expectedResult: 'Four local env files exist and remain ignored by Git via .gitignore.',
  },
  {
    id: 'step-db',
    stepNumber: 2,
    title: 'Start PostgreSQL 16 with Docker Compose',
    description: 'Boot the database container and verify its healthcheck reports healthy.',
    unixCommand: `docker compose up -d postgres
docker compose ps`,
    powershellCommand: `docker compose up -d postgres
docker compose ps`,
    expectedResult: 'Container jobpilot-postgres shows status healthy on port 5432.',
  },
  {
    id: 'step-backend-test',
    stepNumber: 3,
    title: 'Compile and test the Spring Boot backend',
    description: 'Run Maven tests to verify Java 21 compilation, SecurityConfig, and HealthController.',
    unixCommand: `cd backend
mvn test`,
    powershellCommand: `Set-Location backend
mvn test`,
    expectedResult: 'HealthControllerTest passes with zero compilation errors.',
  },
  {
    id: 'step-backend-run',
    stepNumber: 4,
    title: 'Run backend and verify Flyway V1 migration',
    description: 'Load backend/.env variables, boot Spring Boot on port 8080, and check /api/v1/health.',
    unixCommand: `set -a && source .env && set +a
mvn spring-boot:run
curl -s http://localhost:8080/api/v1/health`,
    powershellCommand: `Get-Content .env | ForEach-Object { if ($_ -match '^([^=]+)=(.*)$') { [Environment]::SetEnvironmentVariable($matches[1], $matches[2]) } }
mvn spring-boot:run
Invoke-RestMethod http://localhost:8080/api/v1/health`,
    expectedResult: 'Flyway applies V1__init_schema.sql (17 tables, 5 portals) and /api/v1/health returns status UP.',
  },
  {
    id: 'step-frontend',
    stepNumber: 5,
    title: 'Start the Next.js main dashboard',
    description: 'Install packages, typecheck, and run the dashboard on port 3000.',
    unixCommand: `cd frontend
npm install
npm run typecheck
npm run dev`,
    powershellCommand: `Set-Location frontend
npm install
npm run typecheck
npm run dev`,
    expectedResult: 'Dashboard loads at http://localhost:3000 and displays Backend Status: UP.',
  },
  {
    id: 'step-extension',
    stepNumber: 6,
    title: 'Build and load the Chrome Extension (MV3)',
    description: 'Build extension/dist with Vite and load it as an unpacked extension in chrome://extensions.',
    unixCommand: `cd extension
npm install
npm run typecheck
npm run build`,
    powershellCommand: `Set-Location extension
npm install
npm run typecheck
npm run build`,
    expectedResult: 'dist/ contains manifest.json, popup.html, sidepanel.html, background.js, and content.js.',
  },
  {
    id: 'step-db-check',
    stepNumber: 7,
    title: 'Inspect migrated PostgreSQL schema and seeded portals',
    description: 'Confirm Flyway recorded version 1 and created all tables plus the 5 portal registry entries.',
    unixCommand: `docker compose exec postgres psql -U jobpilot -d jobpilot -c "\\dt" -c "SELECT portal_code, integration_mode FROM job_portals ORDER BY portal_code;"`,
    powershellCommand: `docker compose exec postgres psql -U jobpilot -d jobpilot -c "\\dt" -c "SELECT portal_code, integration_mode FROM job_portals ORDER BY portal_code;"`,
    expectedResult: '17 application tables plus flyway_schema_history, and 5 rows in job_portals.',
  },
];

export const INITIAL_CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: 'chk-docker-health',
    category: 'Infrastructure',
    title: 'PostgreSQL 16 container starts and passes healthcheck',
    verificationMethod: 'Run docker compose ps',
    expectedOutcome: 'jobpilot-postgres is healthy and bound to port 5432 with persistent volume.',
  },
  {
    id: 'chk-env-clean',
    category: 'Infrastructure',
    title: 'No secrets committed to Git',
    verificationMethod: 'Run git status after creating local .env files',
    expectedOutcome: 'Only .env.example templates are tracked; real .env files are ignored.',
  },
  {
    id: 'chk-flyway-v1',
    category: 'Database',
    title: 'Flyway applies V1__init_schema.sql cleanly on fresh DB',
    verificationMethod: 'Inspect backend startup logs and flyway_schema_history table',
    expectedOutcome: 'Version 1 succeeds, 17 domain tables exist, Hibernate ddl-auto=validate passes.',
  },
  {
    id: 'chk-portal-seed',
    category: 'Database',
    title: 'Portal registry seeds all 5 target portals',
    verificationMethod: 'Query SELECT portal_code, integration_mode FROM job_portals',
    expectedOutcome: 'NAUKRI, INSTAHYRE, WELLFOUND, INDEED, and APNA appear with USER_AUTHORIZED_BROWSER.',
  },
  {
    id: 'chk-backend-test',
    category: 'Backend',
    title: 'Maven compiles with Java 21 and unit tests pass',
    verificationMethod: 'Run mvn test inside backend/',
    expectedOutcome: 'HealthControllerTest passes and MapStruct/Lombok annotation processing completes cleanly.',
  },
  {
    id: 'chk-backend-health',
    category: 'Backend',
    title: 'Backend health endpoint responds with UP',
    verificationMethod: 'GET http://localhost:8080/api/v1/health',
    expectedOutcome: 'HTTP 200 JSON containing service jobpilot-backend, status UP, phase 1.',
  },
  {
    id: 'chk-backend-cors',
    category: 'Backend',
    title: 'Unauthenticated private routes are rejected',
    verificationMethod: 'GET any unconfigured route such as /api/v1/profile without token',
    expectedOutcome: 'HTTP 401 or 403 returned by stateless Spring Security filter chain.',
  },
  {
    id: 'chk-frontend-connect',
    category: 'Frontend',
    title: 'Next.js dashboard compiles and reads backend health',
    verificationMethod: 'Run npm run typecheck && npm run dev in frontend/',
    expectedOutcome: 'http://localhost:3000 renders Backend Status: UP with no console errors.',
  },
  {
    id: 'chk-ext-build',
    category: 'Extension',
    title: 'Chrome Extension MV3 builds cleanly',
    verificationMethod: 'Run npm run typecheck && npm run build in extension/',
    expectedOutcome: 'extension/dist/ builds without TypeScript or Vite bundling errors.',
  },
  {
    id: 'chk-ext-load',
    category: 'Extension',
    title: 'Unpacked extension loads in Chrome and detects portals',
    verificationMethod: 'Load extension/dist/ in chrome://extensions and click popup icon',
    expectedOutcome: 'Popup shows portal code on supported hosts and opens the side panel with no permission warnings.',
  },
  {
    id: 'chk-adapter-contract',
    category: 'Architecture',
    title: 'Backend and Extension share isolated adapter interfaces',
    verificationMethod: 'Review JobPortalAdapter.java and extension/src/adapters/portalAdapter.ts',
    expectedOutcome: 'Adding a future portal requires only a new adapter implementation and registration.',
  },
];
