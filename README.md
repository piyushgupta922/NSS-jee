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
- Browser-local test metadata drafts and chapter resource links.
- A bundled JEE Main practice interface with instructions, question navigation, answer palette, review markers, countdown timer, and submission confirmation.
- Links to official JEE Main and JEE Advanced paper archives.

## Important limitations — not production-ready

This repository is a development prototype, not a live examination service.

- Test drafts and resource links remain in the current browser's local storage. They are not shared across devices or users.
- Test drafts are not yet converted into published tests backed by the Supabase `tests` and `test_questions` tables.
- The student test catalogue is currently static. Only the bundled local paper preview opens the current exam interface.
- The bundled paper is incomplete: only transcribed questions can be attempted. Missing question content must not be replaced with invented content.
- The current exam answers and timer are held in browser memory; attempts are not persisted to Supabase.
- The current result screen records response counts only. It does not calculate an official score because a verified answer key is not bundled.
- Secure server-side exam delivery, timing, submission, and scoring are still required. Never expose private answer keys to student clients.
- Mentorship registration and student-facing resource browsing need end-to-end verification.

Do not use this prototype for real examinations or enter real student personal data until the production backend, access controls, persistence, and security review are complete.

## Database migrations

SQL migrations are in `supabase/migrations`. Apply them only after reviewing the target project's current schema and migration history. The initial schema migration is intended for a fresh project and is not safe to blindly rerun against a partially initialized database.

## Quality checks

GitHub Actions runs the production build and Oxlint on pushes to `main` and `fix/**` branches and on pull requests targeting `main`. The workflow uses `npm ci` to install the exact dependency versions recorded in `package-lock.json`.

## Technology

- React 19
- Vite 8
- Supabase JS
- JavaScript and CSS
