# Deploying Qandeel (Talafha Store)

Three pieces, deployed together:

| Layer | Host | What runs |
|-------|------|-----------|
| Database | **MongoDB Atlas** | `talafhastore` DB (free M0 tier, replica set → supports transactions) |
| Backend API | **Render** | Express server (`server/`) |
| Frontend | **Vercel** | React CRA app (`client/`) |

Do the steps **in order** — each one produces a value the next step needs.

---

## 1. MongoDB Atlas (database)

1. Create a free account → create a free **M0** cluster.
2. **Database Access** → add a user (username + password). Save them.
3. **Network Access** → add IP `0.0.0.0/0` (allow from anywhere, so Render can reach it).
4. **Connect** → **Drivers** → copy the SRV string. It looks like:
   ```
   mongodb+srv://USER:PASS@cluster0.xxxx.mongodb.net/?retryWrites=true&w=majority
   ```
   Insert the DB name before the `?`:
   ```
   mongodb+srv://USER:PASS@cluster0.xxxx.mongodb.net/talafhastore?retryWrites=true&w=majority
   ```
   This is your **`MONGO_URI`**.

Transactions (order placement) work on Atlas automatically — no `replicaSet=rs0` needed.

---

## 2. Render (backend API)

This repo has a `render.yaml` blueprint.

1. Create a Render account → **New → Blueprint** → connect this GitHub repo → pick branch **`fix/revive`**.
2. Render reads `render.yaml` and creates the `talafha-store-api` service. Fill the env vars it asks for:
   - `MONGO_URI` → from step 1
   - `JWT_SECRET` → generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
   - `SESSION_SECRET` → generate the same way (a different value)
   - `FRONTEND_URL` → leave a placeholder for now (e.g. `https://example.vercel.app`); update after step 3
   - `BACKEND_BASE_URL` → the service's own URL, e.g. `https://talafha-store-api.onrender.com`
   - Optional (email/Cloudinary/Google) → leave blank to disable those features
3. Deploy. When it's live, open `https://<your-service>.onrender.com/api/products/getall` — you should get JSON (`[]` or products). That confirms the API + DB.

> Free Render services sleep after inactivity; the first request after a nap takes ~30–60s to wake.

---

## 3. Vercel (frontend)

1. Create a Vercel account → **Add New → Project** → import this GitHub repo.
2. **Root Directory**: set to **`client`** (important — the React app lives there).
   Framework preset auto-detects **Create React App**. `client/vercel.json` handles SPA routing.
3. **Environment Variables** → add:
   - `REACT_APP_API_URL` = your Render URL from step 2, e.g. `https://talafha-store-api.onrender.com`
4. Deploy. Vercel gives you a URL like `https://qandeel.vercel.app`.

---

## 4. Wire the two together (one-time)

1. In **Render** → `talafha-store-api` → Environment → set `FRONTEND_URL` to your real Vercel URL → save (service redeploys). This is what the backend CORS allowlist checks.
2. (Only if using Google login) In Google Cloud Console → OAuth client → add authorized redirect URI:
   `https://<your-render-url>/api/users/google/callback`

Done. Open the Vercel URL, register an account, and place a test order.

---

## Notes

- **Secrets never go in git.** `.env` is gitignored; enter all secrets in the Render/Vercel dashboards.
- The backend already ships hardened: admin-only authz, rate limiting, helmet headers, CORS allowlist, NoSQL sanitizer, hardened session cookies (secure cookies activate when `NODE_ENV=production`, which `render.yaml` sets).
- To use a custom domain, add it in Vercel and update `FRONTEND_URL` on Render to match.
