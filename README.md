<div align="center">

<img src="docs/banner.svg" alt="PUP LMS Scholaris" width="100%">

<br>

![React](https://img.shields.io/badge/React-19-800000?style=flat-square&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-D4A017?style=flat-square&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-800000?style=flat-square&logo=tailwindcss&logoColor=white)
![Node](https://img.shields.io/badge/Express-4-D4A017?style=flat-square&logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-800000?style=flat-square&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_5-D4A017?style=flat-square&logo=postgresql&logoColor=white)

Faculty create classes, post modules, announcements and assessments.<br>
Students join classes, submit work and view their grades.

</div>

---

## Contents

1. [Features](#features)
2. [Getting Started](#getting-started)
3. [Test Accounts](#test-accounts)
4. [Troubleshooting](#troubleshooting)
5. [Project Structure](#project-structure)
6. [Team Workflow](#team-workflow)

---

## Features

| Feature | Description |
| --- | --- |
| **Login** | Sign in with a school ID. Roles are Student, Faculty and Admin. |
| **Classes** | Faculty create classes. Students join with a class code. |
| **Modules and files** | Upload and download `.ppt`, `.pptx` and `.pdf` files, up to 50 MB. |
| **Announcements** | A class stream with announcements and private comments. |
| **Assessments** | Post work, receive submissions and grade them. |
| **Gradebook** | Grades with the PUP 1.00 to 5.00 equivalent, plus a performance view. |
| **People and roster** | View classmates, class lists and sections. |
| **Study tools** | A built-in to-do list and Pomodoro timer. |
| **Themes** | PUP maroon and gold, in light and dark mode. |
| **Audit logs** | Uploads, announcements and grade submissions are recorded. |

---

## Getting Started

### Requirements

- Node.js 20 or newer
- PostgreSQL 14 or newer
- Git

### 1. Get the code

```bash
git clone https://github.com/haynykaye/pup-lms.git
cd pup-lms
```

### 2. Create the database

Create an empty database named `pup_lms` in pgAdmin, or run `CREATE DATABASE pup_lms;` in `psql`.
Everyone uses their own local database. Do not share one.

### 3. Install dependencies

```bash
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### 4. Set up environment files

Copy `backend/.env.example` to `backend/.env`, and `frontend/.env.example` to `frontend/.env`.
Then fill in `backend/.env`:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Your Postgres connection. Replace `YOUR_PASSWORD` with your own. |
| `DIRECT_URL` | Same as `DATABASE_URL` when running locally. |
| `JWT_SECRET` | Any long random string. |
| `PORT` | `4000` |

`frontend/.env` normally needs no changes.

> **Note:** Never commit `.env` files. They are already ignored by Git.

### 5. Set up the database and run

```bash
cd backend
npx prisma migrate deploy
npx prisma generate
npx prisma db seed
cd ..
npm run dev
```

Once it is running:

| Service | Address |
| --- | --- |
| App | http://localhost:5173 |
| API | http://localhost:4000 |
| Health check | http://localhost:4000/api/health |

---

## Test Accounts

Log in with the school ID. The password for every account is `Password123!`

| Role | School ID | Email |
| --- | --- | --- |
| Student | `2023-00003-SP-0` | student@pup.edu.ph |
| Faculty | `2026-00002-FAC` | faculty@pup.edu.ph |

To try joining a class, log in as the student, choose **Join class** and enter the code `COMP020`.

---

## Troubleshooting

<details>
<summary>Common errors and fixes</summary>

<br>

| Problem | Fix |
| --- | --- |
| `password authentication failed` | The password in `DATABASE_URL` does not match your Postgres password. |
| `database "pup_lms" does not exist` | Create the database first (Getting Started, step 2). |
| `Environment variable not found: DATABASE_URL` | `backend/.env` is missing, or the command was run outside `backend/`. |
| Login fails or network error | The backend is not running, or `VITE_API_URL` in `frontend/.env` is wrong. |
| CORS error | The frontend must run on port 5173, or set `CLIENT_ORIGIN` in `backend/.env`. |
| Port 4000 or 5173 already in use | Close the other program using that port. |
| Want a fresh database | Run `npx prisma migrate reset` inside `backend/`. This deletes all data, then re-seeds. |

</details>

<details>
<summary>Useful commands</summary>

<br>

| Location | Command | Purpose |
| --- | --- | --- |
| root | `npm run dev` | Run backend and frontend together |
| `backend/` | `npm run dev` | Run the API with auto-reload |
| `backend/` | `npm run build` | Compile TypeScript |
| `backend/` | `npx prisma studio` | Browse the database visually |
| `frontend/` | `npm run dev` | Run the Vite dev server |
| `frontend/` | `npm run build` | Create a production build |
| `frontend/` | `npm run lint` | Check code with oxlint |

</details>

---

## Project Structure

```
pup-lms/
├── backend/            API, database schema, migrations, seed data
│   ├── prisma/
│   └── src/            routes > middleware > controllers > services > repositories
├── frontend/           React app
│   └── src/            pages, components, context, lib
└── PROJECT_BRIEF.md    Team rules and conventions
```

---

## Team Workflow

1. Pull the latest `main` before you start.
2. Work on your own branch, for example `feature/your-feature`.
3. Push your branch and open a Pull Request. Never push straight to `main`.
4. Never commit `.env` files, passwords or API keys.
5. Ask the Project Lead before changing `schema.prisma` or running migrations.

See [`PROJECT_BRIEF.md`](PROJECT_BRIEF.md) for naming rules, folder structure and code conventions.

---

<div align="center">

<sub>Built for the Polytechnic University of the Philippines</sub>

</div>
