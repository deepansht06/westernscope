# WesternScope

A course review and information site for Western University, inspired by [uwflow.com](https://uwflow.com).
* Live at: https://westernscope.com

## What it does (v1 goals)

- Browse ~6,700 Western courses by code or name
- View course descriptions, prerequisites and antirequisites
- Create a free account (email + password with an emailed code, or Google)
- Leave anonymous ratings and a review on courses you've taken

## Tech stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4
- **Database:** Postgres (via Supabase)
- **Auth:** Supabase Auth (email + password, Google OAuth) with emailed 2FA
- **Email:** Resend
- **Hosting:** Vercel
- **Course data:** Western Academic Calendar export, imported with the Python
  scripts in `scraper/`

## Status

Early development. See [issues](../../issues) for planned work.

## Local development

Requires Node.js 20+. Copy `.env.local.example` to `.env.local` and fill in
your own Supabase and Resend keys, then:

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Other scripts:

- `npm run build` — production build
- `npm run start` — run the production build
- `npm run lint` — ESLint
