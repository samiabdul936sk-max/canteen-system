# Smart College Canteen Ordering and Management System

A full-stack web app: React (Vite) frontend + Node/Express backend + Neon Postgres database.
No dummy data is seeded except the two required admin login accounts — everything else
(teachers, menu, orders) starts empty and is created by real use. Admin login credentials
are never displayed on any page — only you know them (see Step 5).

```
canteen-system/
├── backend/     Express API + Neon Postgres
└── frontend/    React (Vite) app
```

---

## Step 1 — Create a free Neon database

1. Go to https://neon.tech → sign up → **Create a project**.
2. On the project dashboard, find **Connection Details** and copy the connection string.
   It looks like:
   ```
   postgresql://neondb_owner:AbC123xyz@ep-something-pooler.neon.tech/neondb?sslmode=require
   ```
   You do **not** need to run any SQL manually — that happens automatically in Step 3.

## Step 2 — Configure your environment file

```bash
cd backend
cp .env.example .env
```
(Windows: `copy .env.example .env`)

Open `backend/.env` and paste in your real Neon connection string:

```
DATABASE_URL=postgresql://neondb_owner:AbC123xyz@ep-something-pooler.neon.tech/neondb?sslmode=require
JWT_SECRET=any_long_random_text_you_make_up
PORT=5000
```

Save, then go back to the project root:

```bash
cd ..
```

## Step 3 — One-command setup

From the `canteen-system` root folder:

```bash
npm run setup
```

This installs both apps' dependencies, creates all database tables in your Neon database,
and creates the two admin accounts. It's safe to run more than once.

## Step 4 — Run the app (single terminal)

```bash
npm run dev
```

Wait for `FRONTEND | Local: http://localhost:5173/`, then open that link. Press `Ctrl + C`
once to stop both servers. Next time, you only need `npm run dev`.

## Step 5 — Log in

- **Admin 1** — username `musharaf`, password `admin@1`
- **Admin 2** — username `canteen`, password `admin@2`
- **Teacher** — register from the landing page, then approve via Admin 1.

As Admin 2, go to **Menu**, add real food items, tick them available, set today's price and
quantity, then **Publish Today's Menu**.

---

## Going public (GitHub + Render + Vercel)

1. **Push to GitHub.** The included `.gitignore` keeps `.env`, `node_modules`, and lock files
   out of the repo — your real database password never leaves your machine.
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/canteen-system.git
   git push -u origin main
   ```

2. **Backend on Render.** Create a **Web Service**, connect your repo, and set:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - Environment variables: `DATABASE_URL`, `JWT_SECRET`
   (A `render.yaml` blueprint is included — using **New + → Blueprint** instead sets all of
   this automatically.) Once deployed, open the **Shell** tab and run `npm run migrate` then
   `npm run seed` once.

3. **Frontend on Vercel.** Import the same repo, set **Root Directory** to `frontend`, and
   add environment variable `VITE_API_URL` = your Render URL + `/api`.

Your public link is the Vercel URL. Nobody visiting it sees your admin credentials — the
login pages only have username/password fields, nothing pre-filled or hinted.

---

## Troubleshooting

**"Login failed" or "Invalid username or password" for the admin accounts**
Visit `https://your-backend-url/api/health/db` — it shows whether the backend can reach
your database, which tables exist, and which admin accounts are actually in it. If
`admin_accounts` is empty, run `npm run seed` again (locally, or from Render's Shell tab).

**"Missing script: start" on Render**
Render is building from the repo root instead of `backend`. Go to your Render service →
**Settings** → **Root Directory** → set it to `backend` → Save → **Manual Deploy → Clear
build cache & deploy**.

**Backend won't start locally / crashes immediately**
The server checks its database connection before starting and prints a clear reason if it
fails (missing `.env`, wrong connection string, or an inactive/paused Neon project).

**Port already in use**
Change `PORT` in `backend/.env` (and update `VITE_API_URL` in `frontend/.env` to match).

## Security notes

- `backend/.env` (your real database password + JWT secret) is git-ignored — never commit it.
  On Render/Vercel, these are set as dashboard environment variables instead.
- `package-lock.json` / `yarn.lock` are also git-ignored, so `npm install` never creates a
  committed lock file that could conflict with a deploy platform defaulting to yarn.
- To change the default admin passwords, edit the two entries in `backend/seed.js` and run
  `npm run seed` again (it updates existing accounts rather than duplicating them).

## Notes for going live

- "Online Payment" currently marks an order as paid immediately for demo purposes — plug in
  a real gateway (Razorpay/Stripe) in `backend/routes/teacher.js` when ready to accept real payments.
- Food images are added by Admin 2 per item (paste any image URL) — no placeholder items included.
