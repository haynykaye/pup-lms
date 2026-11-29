<div align="center">

<img src="docs/banner.svg" alt="PUP LMS Scholaris" width="100%">

<br>

![React](https://img.shields.io/badge/React-19-800000?style=for-the-badge&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Frontend-D4A017?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-800000?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-Express_4-D4A017?style=for-the-badge&logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Backend-800000?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_5-D4A017?style=for-the-badge&logo=postgresql&logoColor=white)

**Faculty create classes and post modules, announcements and assessments.**
**Students join classes, submit work and view their grades.**

[Features](#-features) · [Quick Start](#-quick-start) · [Test Accounts](#-test-accounts) · [Help](#-having-problems) · [Contribute](#-team-workflow)

</div>

---

## ✨ Features

| | |
| --- | --- |
| 🔐 **Secure Login** | Sign in with your school ID. Separate access for Students, Faculty and Admins. |
| 🏫 **Classes** | Faculty create classes. Students join using a class code. |
| 📚 **Modules & Files** | Upload and download `.ppt`, `.pptx` and `.pdf` files (up to 50 MB). |
| 📣 **Announcements** | Class stream with announcements and private comments. |
| 📝 **Assessments** | Post work, accept submissions, and grade them. |
| 📊 **Gradebook** | Grades with the PUP 1.00 to 5.00 equivalent, plus a performance view. |
| 👥 **People & Roster** | See classmates, class lists and sections. |
| ✅ **To-Do & Pomodoro** | A to-do list and a study timer built in. |
| 🌗 **Light & Dark Mode** | PUP maroon and gold theme in both modes. |
| 🧾 **Audit Logs** | Uploads, announcements and grade submissions are recorded. |

---

## 🚀 Quick Start

### What you need

- **Node.js 20+** &nbsp;→ [nodejs.org](https://nodejs.org)
- **PostgreSQL 14+** &nbsp;→ [postgresql.org](https://www.postgresql.org/download/)
- **Git**

### Setup in 5 steps

**1️⃣ &nbsp;Get the code**

```bash
git clone https://github.com/haynykaye/pup-lms.git
cd pup-lms
```

**2️⃣ &nbsp;Create an empty database named `pup_lms`**

Open pgAdmin and create it, or run `CREATE DATABASE pup_lms;` in `psql`. Everyone uses their **own local database**. Don't share one.

**3️⃣ &nbsp;Install everything**

```bash
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..
```

**4️⃣ &nbsp;Create your `.env` files**

Copy `backend/.env.example` to `backend/.env`, and `frontend/.env.example` to `frontend/.env`. Then open `backend/.env` and fill in:

| Setting | What to put |
| --- | --- |
| `DATABASE_URL` and `DIRECT_URL` | Your Postgres connection. Replace `YOUR_PASSWORD` with your own Postgres password. |
| `JWT_SECRET` | Any long random text. |
| `PORT` | Leave it as `4000`. |

> 🔒 **Never commit `.env` files.** They are already ignored by Git.

**5️⃣ &nbsp;Set up the database and run**

```bash
cd backend
npx prisma migrate deploy
npx prisma generate
npx prisma db seed
cd ..
npm run dev
```

### 🎉 You're in!

| | Link |
| --- | --- |
| 🖥️ **App** | http://localhost:5173 |
| ⚙️ **API** | http://localhost:4000 |
| ❤️ **Health check** | http://localhost:4000/api/health |

---

## 🔑 Test Accounts

Log in with the **School ID**. The password for all accounts is `Password123!`

| Role | School ID | Email |
| --- | --- | --- |
| 🎓 Student | `2023-00003-SP-0` | student@pup.edu.ph |
| 👩‍🏫 Faculty | `2026-00002-FAC` | faculty@pup.edu.ph |

💡 **Try this:** log in as the student, click **Join class**, and enter the code `COMP020`.

---

## 🧰 Having Problems?

<details>
<summary><b>Click to see common errors and fixes</b></summary>

<br>

| Problem | Fix |
| --- | --- |
| `password authentication failed` | The password in `DATABASE_URL` doesn't match your Postgres password. |
| `database "pup_lms" does not exist` | Create the database first (Quick Start, step 2). |
| `Environment variable not found: DATABASE_URL` | `backend/.env` is missing, or you ran the command outside `backend/`. |
| Login fails or network error | The backend isn't running, or `VITE_API_URL` in `frontend/.env` is wrong. |
| CORS error | The frontend must run on port 5173, or set `CLIENT_ORIGIN` in `backend/.env`. |
| Port 4000 or 5173 already in use | Close the other program using it. |
| Want a fresh database | Run `npx prisma migrate reset` inside `backend/`. ⚠️ This deletes all data, then re-seeds. |

</details>

<details>
<summary><b>Useful commands</b></summary>

<br>

| Where | Command | What it does |
| --- | --- | --- |
| root | `npm run dev` | Runs backend and frontend together |
| `backend/` | `npm run dev` | Runs the API with auto-reload |
| `backend/` | `npm run build` | Compiles TypeScript |
| `backend/` | `npx prisma studio` | Opens a visual database browser |
| `frontend/` | `npm run dev` | Runs the Vite dev server |
| `frontend/` | `npm run build` | Makes a production build |
| `frontend/` | `npm run lint` | Checks the code with oxlint |

</details>

---

## 🗂️ Project Structure

```
pup-lms/
├── backend/            API, database schema, migrations, seed data
│   ├── prisma/
│   └── src/            routes → middleware → controllers → services → repositories
├── frontend/           React app
│   └── src/            pages, components, context, lib
└── PROJECT_BRIEF.md    Team rules and conventions
```

---

## 🤝 Team Workflow

1. **Pull** the latest `main` before you start.
2. **Create your own branch** for your feature (`feature/your-feature`).
3. **Push** your branch and open a **Pull Request**. Never push straight to `main`.
4. **Never commit** `.env` files, passwords or API keys.
5. **Ask the Project Lead** before changing `schema.prisma` or running migrations.

📖 See [`PROJECT_BRIEF.md`](PROJECT_BRIEF.md) for naming rules, folder structure and code conventions.

---

<div align="center">

Made with ❤️ for **Polytechnic University of the Philippines**

</div>
