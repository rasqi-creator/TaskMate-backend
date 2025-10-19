TaskMate - Upgraded (v1.1)

What's new:
- Edit & Delete tasks from UI
- Deadline includes date and time (datetime-local in UI)
- Improved UI (Tailwind) with urgent highlighting (<24 hours)
- Backend endpoints: GET /api/db, POST /api/course, POST /api/task, PUT /api/task/:id, DELETE /api/task/:id
- Bot checks every 10 minutes and supports fractional remindDays for testing (e.g. 0.01 day ~ 14.4 minutes)
- Automatic JSON backup on each DB write (backend/db/backups)

Quick start:

1) Backend (API + bot):
   cd backend
   npm install
   # optional override recipient:
   # Linux/macOS: export TM_RECIPIENTS=6281319133271
   # Windows PowerShell: $env:TM_RECIPIENTS='6281319133271'
   npm start
   # In another terminal, run the bot (scan QR on first run)
   node bot.js

2) Frontend (React + Vite + Tailwind):
   cd frontend
   npm install
   npm run dev
   # open browser at the address shown by Vite (usually http://localhost:5173)

Notes:
- During testing, set remindDays to small fractional values (e.g. 0.005) to trigger quick reminders.
- Keep backend and bot terminals running for reminders to work.
- Backups are stored in backend/db/backups/*.json
- Do NOT commit LocalAuth session files (.wwebjs_auth)

If you want I can also package this into a ZIP for you to download and run directly.
