# PUP LMS (SCHOLARIS)

A web-based Learning Management System for the Polytechnic University of the Philippines (PUP).
Faculty create classes, post modules, announcements and assessments; students join classes, submit work and view grades.

**Stack:** React + Vite + Tailwind CSS (frontend) | Node.js + Express 4 + TypeScript (backend) | PostgreSQL + Prisma 5

```
pup-lms/
├── backend/    Express API, Prisma schema, migrations, seed data
├── frontend/   React app (Vite)
└── PROJECT_BRIEF.md   Team rules and conventions
```

---

## 1. Requirements

Install these first:

- **Node.js 20 or newer** (https://nodejs.org) and npm
- **PostgreSQL 14 or newer** (https://www.postgresql.org/download/)
- **Git**

## 2. Get the code

```bash
git clone https://github.com/haynykaye/pup-lms.git
cd pup-lms
```

## 3. Create your local database

Open pgAdmin or `psql` and create an empty database named `pup_lms`:

```sql
CREATE DATABASE pup_lms;
```

Each person uses their **own local database**. Do not share one, because migrations and seeding change its data.

## 4. Install dependencies

Run this from the project root (three installs: root, backend, frontend):

```bash
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..
```

## 5. Set up environment files

Copy the templates and fill them in.

**Windows (PowerShell):**
```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

**Mac / Linux:**
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Then open `backend/.env` and set:

| Variable | What to put |
| --- | --- |
| `DATABASE_URL` / `DIRECT_URL` | Your Postgres connection string. Replace `YOUR_PASSWORD` with your own Postgres password. Both lines should be the same locally. |
| `JWT_SECRET` | Any long random string |
| `PORT` | `4000` (leave as is) |

`frontend/.env` normally needs no changes.

> **Never commit `.env` files.** They are already in `.gitignore`.

## 6. Set up the database

```bash
cd backend
npx prisma migrate deploy   # creates all the tables
npx prisma generate         # builds the Prisma client
npx prisma db seed          # adds test accounts and sample classes
cd ..
```

## 7. Run the app

From the project root, start the backend and frontend together:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:4000 (health check: http://localhost:4000/api/health)

To run them separately, use `npm run dev` inside `backend/` and `frontend/` in two terminals.

## 8. Test accounts

The seed creates these accounts. Log in with the **school ID** and the password `Password123!`.

| Role | School ID | Email |
| --- | --- | --- |
| Student | `2023-00003-SP-0` | student@pup.edu.ph |
| Faculty | `2026-00002-FAC` | faculty@pup.edu.ph |

The seed also creates a class you are **not** enrolled in. As the student, use **Join class** with the code `COMP020` to try it.

---

## Common problems

| Problem | Fix |
| --- | --- |
| `password authentication failed` | The password in `DATABASE_URL` does not match your Postgres password. |
| `database "pup_lms" does not exist` | Create it first (step 3). |
| `Environment variable not found: DATABASE_URL` | You are missing `backend/.env`, or ran the command outside `backend/`. |
| Frontend loads but login fails / network error | Backend is not running, or `VITE_API_URL` in `frontend/.env` is wrong. |
| CORS error in the browser | Frontend must run on port 5173, or set `CLIENT_ORIGIN` in `backend/.env`. |
| Port 4000 or 5173 already in use | Close the other process, or change `PORT` / `VITE_API_URL` to match. |
| Want a fresh database | `cd backend && npx prisma migrate reset` (**deletes all data**, then re-seeds). |

## Useful commands

```bash
# backend/
npm run dev              # start API with auto-reload
npm run build            # compile TypeScript
npx prisma studio        # browse the database in your browser
npx prisma migrate dev   # create a migration after a schema change (ask the Project Lead first)

# frontend/
npm run dev              # start Vite dev server
npm run build            # production build
npm run lint             # run oxlint
```

## Notes

- Uploaded files are saved to `backend/uploads/` on your own machine and are not committed to git.
- The admin role exists, but the seed does not create an admin account.

## Team workflow

1. `git pull origin main` before you start.
2. Work on your own branch: `git checkout -b feature/your-feature`
3. Push your branch and open a Pull Request. Never push straight to `main`.
4. Do not commit `.env`, passwords or API keys.
5. Ask the Project Lead before changing `schema.prisma` or running migrations.

See `PROJECT_BRIEF.md` for naming rules, folder structure and code conventions.
