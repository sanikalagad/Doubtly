# Doubtly

Doubtly is a student Q&A web app where students can ask doubts, post answers, like helpful answers, mark the best answer, and earn points.

## MVP features
- Login / register / guest browsing
- Ask a doubt with text and an image
- Answer doubts
- Like / unlike answers
- Mark best answer (doubt owner)
- Points: **+2** for answering, **+5** for best answer
- Leaderboard
- Profile with answer history

## Tech
- Frontend: React + Vite (JavaScript)
- Backend: Node.js + Express
- Database: MySQL (`database/schema/schema.sql`)

## Run locally

### 1) Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on http://localhost:5173

### 2) Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
API runs on http://localhost:5000

### 3) Database
Create the MySQL database and tables:
```sql
source database/schema/schema.sql;
```

## Notes
- The frontend currently includes a local demo data mode (localStorage) so the UI works without the database.
- The backend exposes REST APIs for auth, doubts, answers, likes, best answer, and leaderboard.
- The attached ER diagram image was not readable in this coding environment; update `database/schema/schema.sql` to match your final ER diagram.
