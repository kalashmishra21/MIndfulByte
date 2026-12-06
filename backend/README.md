# MindfulByte API

Express API for accounts, daily Bytes, quizzes, bookmarks, streaks, and profile photos. It uses Supabase Auth for identity and the Supabase Data API for user-scoped records. See the [project setup](../README.md) and [deployment guide](../DEPLOYMENT.md).

## Run locally

From `backend/server`:

1. Install dependencies with `npm ci`.
2. Create a local `.env` file with the Supabase project URL and publishable key:

   ```dotenv
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
   FRONTEND_URL=http://localhost:5173
   PORT=5001
   ```

   Use the public publishable key only. Never put a Supabase secret or service-role key in the frontend or commit it to Git.
3. Start the API with `npm run dev`.

Run the backend regression suite with `npm test`. The `/health` endpoint checks whether the process is running; `/ready` also checks access to the Supabase `bytes` table.

The database schema and starter content are managed by the SQL migrations in `../../supabase/migrations`. New Bytes can only be published by administrators.
