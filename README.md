# SkillTrack – Job Application & Career Tracking Platform

SkillTrack is a full-stack placement and career tracking platform built with **React**, **Redux Toolkit**, **Express**, and **MongoDB (Mongoose)**.

---

## Features

- **Authentication & Security**: User registration, login, `bcryptjs` password hashing, JWT Bearer authentication, forgot/reset password flow, protected routes (`react-router-dom`), Helmet security headers, `express-validator` validation, and rate limiting.
- **Application Management**: Full CRUD operations with user-level isolation, company, role, location, salary, application date, status (`Applied`, `OA`, `Interview`, `Selected`), server-side search, status filtering, sorting, and pagination.
- **Dashboard & Analytics**: Total applications, interviews, offers, success rate, pipeline stage breakdown, Recharts monthly application trends (6-month window), and stage distribution charts.
- **Interview Management**: Schedule interviews linked to applications, track rounds, date/time, mode (`Online`, `Onsite`, `Phone`), notes, interactive preparation checklists, and upcoming interviews preview.
- **Activity Tracking**: Automatic audit timeline for application creations, status transitions, updates, deletions, and interview events.
- **User Management**: Update profile & career targets, change password, and permanently delete account.
- **API Documentation & Testing**: Interactive Swagger UI at `/api/docs`, Postman collection in `docs/`, and automated `node:test` + `supertest` integration tests.

---

## Tech Stack

- **Frontend**: React 19, Redux Toolkit, React Redux, React Router DOM, Recharts, Vite 8
- **Backend**: Node.js, Express 5, Mongoose 9, JWT, `bcryptjs`, `express-validator`, `helmet`, `express-rate-limit`, `swagger-ui-express`
- **Database**: MongoDB (Local development; MongoDB Atlas ready for deployment)

---

## Project Structure

```text
skilltrack/
├── docs/
│   ├── SkillTrack.postman_collection.json
│   └── SkillTrack.postman_environment.json
├── server/
│   ├── config/db.js
│   ├── controllers/
│   ├── docs/openapi.js
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/api.test.js
│   ├── utils/logActivity.js
│   ├── .env.example
│   └── server.js
└── src/
    ├── components/
    ├── pages/
    ├── redux/
    ├── services/api.js
    ├── App.jsx
    ├── index.css
    └── main.jsx
```

---

## Local Development Setup

### 1. Configure Backend Environment
Copy `server/.env.example` to `server/.env` (local MongoDB is used by default):

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/skilltrack
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

### 2. Install Dependencies & Start Servers

```powershell
# Backend
cd server
npm install
npm run dev

# Frontend (new terminal at project root)
npm install
npm run dev
```

- Frontend runs on `http://localhost:5173` (with `/api` proxied to `http://localhost:5000`).
- Swagger API Docs are available at `http://localhost:5000/api/docs`.

---

## Testing & Verification

```powershell
# Automated backend API integration tests
cd server
npm test

# Frontend linting and production build (from project root)
npm run lint
npm run build
```

For manual API testing, import `docs/SkillTrack.postman_collection.json` and `docs/SkillTrack.postman_environment.json` into Postman.

---

## Deployment & MongoDB Atlas Migration

1. **Database**: Create a MongoDB Atlas cluster and update `MONGO_URI` in your backend hosting environment variables (do not commit `.env`).
2. **Backend (Render / Railway / Fly.io)**:
   - Set `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, and `CLIENT_ORIGIN=https://your-frontend-domain.com`.
   - Optional: configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` for production password reset emails.
   - Start command: `npm start` inside `server/`.
3. **Frontend (Vercel / Netlify)**:
   - Set `VITE_API_URL=https://your-backend-domain.com/api` (see `.env.example`).
   - SPA fallback rewrites (`vercel.json` and `public/_redirects`) are preconfigured for React Router routes.
   - Build command: `npm run build`, output directory: `dist`.
