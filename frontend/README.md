# MindfulByte frontend

React and Vite app for daily psychology insights. Follow the [project setup](../README.md) to start the API and frontend together.

From this directory, run `npm ci`, copy `.env.example` to `.env.local`, set `VITE_API_BASE_URL` and the public Supabase project settings, then run `npm run dev`. `npm run build` creates a production bundle; `npm run lint` checks source quality. Authentication uses the Supabase browser client, including Google OAuth; configure Google and the production redirect URL in Supabase Auth before using that button. See the [deployment guide](../DEPLOYMENT.md).
