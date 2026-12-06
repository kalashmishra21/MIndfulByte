# MindfulByte API

Express and MongoDB API for accounts, daily psychology bytes, quizzes, bookmarks and streaks. Follow the [project setup](../README.md) and [deployment guide](../DEPLOYMENT.md).

From `backend/server`, run `npm ci`, copy `.env.example` to `.env`, set `MONGO_URI` and `JWT_SECRET`, then run `npm run dev`. Run `npm test` for the backend regression tests. `/health` checks the process; `/ready` requires a connected database. New bytes can only be published by administrators.
