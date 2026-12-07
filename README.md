# Team 4: Online Voting for a Club Election

SE331: Software Engineering Design Capstone Project — Lab Final

## Quick Start (For All 3 Team Members)

1. **Clone the repo**
   ```bash
   git clone https://github.com/paulanik766-collab/LabFinal.git
   cd LabFinal
   ```
2. **Install dependencies** (backend + frontend)
   ```bash
   npm run install:all
   ```
3. **Seed the SQLite database** (creates `backend/db/voting.db` with 1 admin, 3 voters, 3 elections, candidates, and a sample vote)
   ```bash
   npm run seed
   ```
4. **Run backend & frontend** (in two terminals)
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
   - Backend API: `http://localhost:5000`
   - Frontend React app: `http://localhost:5173` (proxied `/api` -> `:5000`)

## Seeded Accounts (from `backend/seed.js`)
- **Admin**: `admin@club.edu` | Student ID: `00000001` | Password: `Password123`
- **Voter 1**: `alice@club.edu` | Student ID: `20241001` | Password: `Password123`
- **Voter 2**: `bob@club.edu` | Student ID: `20241002` | Password: `Password123`
- **Voter 3**: `charlie@club.edu` | Student ID: `20241003` | Password: `Password123`

## Team Feature Division
- **Member 1 (Auth & Protection)**:
  - `F1`: Registration & login with roles (8-digit `student_id`, min 8 char password hashed, signup always creates `voter`, admin via seed only)
  - `F2`: 20-minute session/token expiry & route protection (block admin pages for voters, redirect logged-out users to login)
  - Replaces the stub in `backend/middleware/auth.js` and `frontend/src/context/AuthContext.jsx`.
- **Member 2 (Elections)**:
  - `F3`: Admin election management (`backend/routes/electionRoutes.js`, `frontend/src/pages/AdminElectionsPage.jsx`)
  - `F4`: Election listing grouped server-side into `Upcoming`, `Running`, `Closed` (`frontend/src/pages/ElectionsPage.jsx`)
- **Member 3 (Voting & Receipts)**:
  - `F5`: Cast vote once while running (`backend/routes/voteRoutes.js`, `frontend/src/pages/VotePage.jsx`)
  - `F6`: Unique receipt code & "My votes" page without revealing candidate choice (`frontend/src/pages/MyVotesPage.jsx`)

## Working in Parallel (Stub Login)
Until Member 1 merges real JWT authentication, `backend/middleware/auth.js` uses a stub middleware reading `x-user-id` (or defaulting to Voter 1 `id=2`), and the frontend navbar includes a **Stub User Switcher** so Member 2 and Member 3 can test Admin and Voter flows immediately.
