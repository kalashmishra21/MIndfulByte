# MindfulByte

MindfulByte is a daily psychology learning app. Read a short insight, answer a quiz, save useful bytes, and track your learning streak. The frontend uses React and Vite; the API uses Express, Mongoose, MongoDB and JWT authentication.

## Run locally

Use Node.js 22 and a running MongoDB instance. In two terminals:

```bash
cd backend/server
npm ci
cp .env.example .env
# Edit .env with your own MongoDB connection and JWT secret.
npm run dev
```

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://localhost:5173`. The API defaults to `http://localhost:5001`. Password signup needs a reachable MongoDB; Google sign-in additionally needs the same Web OAuth client ID in both environments and an authorized frontend origin in Google Cloud. Never commit `.env` or `.env.local`.

The app needs at least one `Byte` document to show today's learning content. The read endpoints use the latest published byte when there is none for today. Publishing with `POST /api/byte` requires an account with `role: admin`; accounts are created as normal users. Promote only trusted accounts directly in your database administration console after verifying their identity.

## Verify

```bash
cd backend/server && npm ci && npm test
cd frontend && npm ci && npm run lint && npm run build
```

The backend has `/health` for process liveness and `/ready` for database readiness. A 200 from `/health` does **not** mean signup or login will work: `/ready` must also return 200. When disconnected, API routes return 503 promptly. The scheduled GitHub health workflow checks both endpoints.

## Deployment

[DEPLOYMENT.md](DEPLOYMENT.md) describes the Render service settings and OAuth configuration. Set `MONGO_URI` and `JWT_SECRET` on the backend, `VITE_API_BASE_URL` on the frontend, and redeploy after changing build-time frontend values. Keep the existing database if you need its accounts and content. Do not put credentials in the repository.

If `/ready` returns 503, verify the Atlas cluster is running, obtain a fresh `mongodb+srv://` URI from Atlas, check the database user's password and network access, and update `MONGO_URI` in Render. A previous database password and JWT signing value were exposed in older public commits; rotate both before relying on the deployment. Changing the JWT secret signs existing sessions out.

Profile pictures stored on the app server's local filesystem may disappear on an ephemeral deployment. Use durable object storage before relying on uploaded images across redeploys.
