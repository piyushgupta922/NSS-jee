# NSS JEE Cell — IIT Roorkee

A React 19 + Vite 8 application for JEE aspirants, maintained by NSS JEE Cell.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm ci
npm run dev
```

Create a production build and run the configured linter:

```bash
npm run build
npm run lint
```

## Environment configuration

Create an untracked `.env.local` file in the project root:

```properties
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Never put a Supabase service-role key in a browser application or commit local environment files. Restart Vite after changing environment variables.

## Current implementation

- Responsive NSS JEE Cell landing page.
- Supabase email/password signup, sign-in, and password-reset flows.
- Admin role check through the Supabase `profiles` table.
- Admin question-bank read/write/delete through admin-only database RPC functions; answer keys are stored in the private schema.
- CSV question import/export for the admin question bank.
- Shared test creation, editing, publishing, closing and deletion in Supabase; tests with student attempts are protected from content changes or deletion.
- Shared chapter resources with admin create/edit/publish/unpublish/delete controls and a student-facing resource library.
- Student attempt history with scores and response counts for the latest 50 completed attempts, with answer review and explanations that can be reopened later.
- Queued answer persistence that waits for pending saves before submission; failed saves are surfaced, and deadline expiry submits the answers already persisted on the server.
- A bundled JEE Main paper preview plus a dynamic student exam interface for published tests, with question navigation, answer palette, review markers, countdown timer, answer autosaving, submission, and server-side evaluation.
- Links to official JEE Main and JEE Advanced paper archives.

## Important limitations — not production-ready

This repository is a development prototype, not a live examination service.

- Test drafts and resource links are stored in Supabase and shared across users with administrator/student access controls.
- Published tests can be launched by signed-in students. Full end-to-end verification against the live Supabase project is still required.
- The catalogue still contains informational links for official archives and in-preparation mock cards; only tests actually published by an administrator appear in the live catalogue.
- The bundled 3 April 2025 Shift 2 paper now has typed question data for all 75 questions, with MCQ and numerical answers mapped to the NTA final answer key. The transcription still needs a full human proofread and a complete live test run before it should be treated as exam-ready.
- Dynamic published-test answers are saved to Supabase and evaluated server-side. The bundled local paper preview remains a separate demo and is not persisted.
- Scores for published tests are calculated server-side from the answer keys stored in the private schema. Only verified answer keys should be used.
- Secure delivery and scoring RPCs are implemented for published tests. A production security review, monitoring, rate limiting, and full end-to-end testing remain necessary. Never expose private answer keys to student clients.
- Mentorship registration and student-facing resource browsing need end-to-end verification.
- Published tests must have answer keys for every question, and their configured total marks must equal the sum of question marks. Admins can see attempt counts; tests with attempts are locked against edits. Questions and answer keys used in published tests are frozen until the test is closed.

Do not use this prototype for real examinations or enter real student personal data until the production backend, access controls, persistence, and security review are complete.

## Database migrations

SQL migrations are in `supabase/migrations`. Apply them in order after reviewing the target project's current schema and migration history. The initial schema migration is intended for a fresh project and is not safe to blindly rerun against a partially initialized database. For the existing project, apply any migrations not yet run in this order: `0003_test_delivery_functions.sql`, `0004_fix_decimal_answer_scoring.sql`, `0005_resume_student_attempts.sql`, `0006_student_attempt_history.sql`, `0007_admin_lifecycle_and_shared_resources.sql`, `0008_student_attempt_review.sql`, `0009_single_active_attempt.sql`, and `0010_test_integrity_and_attempt_counts.sql`, `0011_safe_question_deletion.sql`, and `0012_freeze_published_question_content.sql`. Do not rerun migrations already applied, and do not rerun `0001_initial_schema.sql` blindly.

## Quality checks

GitHub Actions runs the production build and Oxlint on pushes to `main` and `fix/**` branches and on pull requests targeting `main`. The workflow uses `npm ci` to install the exact dependency versions recorded in `package-lock.json`.

## Technology

- React 19
- Vite 8
- Supabase JS
- JavaScript and CSS
