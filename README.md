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
- Shared test drafts and published tests stored in Supabase; chapter resource links remain browser-local.
- A bundled JEE Main paper preview plus a dynamic student exam interface for published tests, with question navigation, answer palette, review markers, countdown timer, answer autosaving, submission, and server-side evaluation.
- Links to official JEE Main and JEE Advanced paper archives.

## Important limitations — not production-ready

This repository is a development prototype, not a live examination service.

- Test drafts and resource links remain in the current browser's local storage. They are not shared across devices or users.
- Published tests can be launched by signed-in students. Attempt recovery after a browser refresh and full attempt-history dashboards still need implementation.
- The catalogue still contains informational links for official archives and in-preparation mock cards; only tests actually published by an administrator appear in the live catalogue.
- The bundled paper is incomplete: only transcribed questions can be attempted. Missing question content must not be replaced with invented content.
- Dynamic published-test answers are saved to Supabase and evaluated server-side. The bundled local paper preview remains a separate demo and is not persisted.
- The current result screen records response counts only. It does not calculate an official score because a verified answer key is not bundled.
- Secure delivery and scoring RPCs are implemented for published tests. Server-side attempt recovery, robust autosave retry, and full security review remain before production use. Never expose private answer keys to student clients.
- Mentorship registration and student-facing resource browsing need end-to-end verification.

Do not use this prototype for real examinations or enter real student personal data until the production backend, access controls, persistence, and security review are complete.

## Database migrations

SQL migrations are in `supabase/migrations`. Apply them in order after reviewing the target project's current schema and migration history. The initial schema migration is intended for a fresh project and is not safe to blindly rerun against a partially initialized database. For an existing project that already has migrations 0001–0003 applied, apply `0004_fix_decimal_answer_scoring.sql` and `0005_resume_student_attempts.sql` in the Supabase SQL Editor. If 0003 has not been applied, apply 0003 first, then 0004 and 0005. Do not rerun 0001 blindly.

## Quality checks

GitHub Actions runs the production build and Oxlint on pushes to `main` and `fix/**` branches and on pull requests targeting `main`. The workflow uses `npm ci` to install the exact dependency versions recorded in `package-lock.json`.

## Technology

- React 19
- Vite 8
- Supabase JS
- JavaScript and CSS
