# MindfulByte

MindfulByte is a daily learning and reflection app. It serves short insights, quizzes, bookmarks, and streaks through a React/Vite frontend and an Express API. Supabase Auth manages accounts; PostgreSQL stores app data with row-level security, and Supabase Storage keeps profile photos durable across deploys.

## Run locally

Use Node.js 22. Configure the backend first:

```bash
cd backend/server
npm ci
cp .env.example .env
# Add the MindfulByte Supabase publishable key to .env.
npm run dev
```

Then start the frontend in another terminal:

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://localhost:5173`. The API defaults to `http://localhost:5001`. Never commit `.env` or `.env.local`. Supabase publishable keys are designed for public clients; row-level security protects user data. Never place a Supabase secret or service-role key in the app or repository.

## Supabase setup

The versioned SQL migrations are in [`supabase/migrations`](supabase/migrations). They create the profile, Byte, bookmark, streak, and quiz-progress tables, enable row-level security, configure the profile-photo bucket, and add starter learning content. New profiles are created from Supabase Auth signup metadata.

The live project is in the **Kalash Project** organization. New users and passwords are managed by Supabase Auth; existing MongoDB accounts and content were not imported. Configure the Google provider and the allowed email-confirmation redirect URLs in Supabase Auth before using those flows. See [DEPLOYMENT.md](DEPLOYMENT.md).

Only verified administrators should be promoted to publish Bytes. In the Supabase SQL editor, set the `profiles.role` value to `admin` for the account you verified:

```sql
update public.profiles
set role = 'admin'
where email = 'verified-admin@example.com';
```

## Verify

```bash
cd backend/server && npm ci && npm test
cd frontend && npm ci && npm run lint && npm run build
```

`/health` checks API liveness. `/ready` also checks access to the Supabase Data API. A successful local build does not verify production Auth provider settings or email delivery.
