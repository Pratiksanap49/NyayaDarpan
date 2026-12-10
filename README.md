# NyayaDarpan

NyayaDarpan is a judicial case management system that digitizes daily court proceedings recorded in the Rojnama. It supports case and hearing management and a review workflow for stenographers, clerks, and judges. An AI Hearing Brief for judges is planned for Part 2 and is not included in this version.

## Roles

- **Stenographer:** Views assigned court hearings, creates and edits Rojnama drafts, submits them for review, handles requested corrections, and views own case records.
- **Clerk:** Adds cases, schedules hearings, reviews submitted Rojnamas, sends correction remarks, approves records, and views non-draft case records.
- **Judge:** Views today's hearings and approved Rojnama statuses.

## Rojnama workflow

`draft -> submitted -> needs correction -> resubmitted -> approved`

## Tech stack

React, Vite, Tailwind CSS v4, Redux Toolkit, react-router-dom, axios; Node.js, Express, MongoDB with Mongoose, JWT, and bcryptjs.

## Prerequisites

- Node.js 20.19+, 22.13+, or 24+ (supported by the versions of Vite and Mongoose in the lockfiles).
- MongoDB, running locally or available through MongoDB Atlas.

## Setup

```sh
git clone https://github.com/Pratiksanap49/NyayaDarpan.git
cd NyayaDarpan/server
npm install
cp .env.example .env
```

Edit `server/.env` and set `MONGO_URI` to your local MongoDB or Atlas connection string and `JWT_SECRET` to a long, unique secret. `PORT` defaults to `5000`.

Seed and start the API:

```sh
npm run seed
npm run dev
```

**Warning:** `npm run seed` clears and recreates the users, cases, hearings, and Rojnamas in the configured database. Use it only with a development database.

In a second terminal, install and start the client:

```sh
cd NyayaDarpan/client
npm install
cp .env.example .env
npm run dev
```

The client uses `http://localhost:5000/api` by default. Change `VITE_API_URL` in `client/.env` if the API runs at another URL. The API runs at `http://localhost:5000` by default; Vite serves the client at `http://localhost:5173`.

Available scripts: in `/server`, `npm run dev` and `npm run seed`; in `/client`, `npm run dev`, `npm run build`, `npm run lint`, and `npm run preview`.

## Demo logins

These are development test accounts created by the seed. They use the development password `password123`; do not use them in production.

| Role | Court ID | Role ID | Development password |
|---|---:|---:|---|
| Stenographer | `100001` | `400001` | `password123` |
| Clerk | `100001` | `200001` | `password123` |
| Judge | `100001` | `300001` | `password123` |

## Demo walkthrough

1. Sign in as the stenographer, open today's schedule, create a Rojnama draft, and submit it.
2. Sign in as the clerk and review the submitted Rojnama, then send a correction remark.
3. Return as the stenographer, correct the Rojnama, and resubmit it.
4. As the clerk, approve the resubmitted record with **Add to RojList**.
5. As the clerk, add a case and schedule a hearing for it.
6. Sign in as the judge to view today's hearings and their Rojnama statuses.

## Project structure

```text
client/
  src/
    app/          Redux store
    components/   Shared UI, layout, and dashboard components
    features/     Auth, cases, hearings, and Rojnama state
    pages/
    services/
    utils/
server/
  config/
  controllers/
  middleware/
  models/
  routes/
  seed.js
  utils/
```

## Status

Case creation, hearing scheduling, role-based dashboards, and the Rojnama draft/review/correction/approval workflow are included. The AI Hearing Brief for judges is planned for Part 2 and is not included in this version.
