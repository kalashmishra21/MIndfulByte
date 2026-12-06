# MindfulByte frontend

React and Vite app for daily psychology insights. Follow the [project setup](../README.md) to start the API and frontend together.

From this directory, run `npm ci`, copy `.env.example` to `.env.local`, set `VITE_API_BASE_URL`, then run `npm run dev`. `npm run build` creates a production bundle; `npm run lint` checks source quality. Google sign-in needs a `VITE_GOOGLE_CLIENT_ID` for the authorized frontend origin and the same Google OAuth client configured in Supabase Auth. See the [deployment guide](../DEPLOYMENT.md) for provider setup.
