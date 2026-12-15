# Sound-to-Sight

Live and recorded **captions with Pakistani Sign Language (PSL) cards** for Deaf and Hard-of-Hearing students. Teachers caption a live class or a recorded video, save it as a lecture and share it; students read the captions with sign cards. Admins manage users, signs, lectures and feedback. English and Urdu (right-to-left).

React 18 + Vite frontend, Express 4 + MongoDB (Mongoose) backend. Built for Air University CS301L (Full Stack Development lab manual 12).

```
sound-to-sight/
├── frontend/          React app (own package.json)
│   └── src/ assets/{images,icons,fonts} components pages hooks services constants utils styles App.jsx main.jsx
├── backend/           Express API (own package.json)
│   └── src/ config models routes controllers services middleware validators utils app.js server.js
├── docs/              API.md, DATABASE.md, TEST_CASES.md
├── Dockerfile, docker-compose.yml
└── .gitignore, README.md
```

## Quick start (development)

Needs Node 18+ (22 recommended) and MongoDB running locally (or an Atlas URI).

```bash
npm run install:all        # installs backend and frontend
npm run setup              # creates backend/.env with a random JWT_SECRET (then edit MONGO_URI if needed)
cp frontend/.env.example frontend/.env     # optional in dev; the Vite proxy forwards /api
npm run seed               # about 600 picture sign cards + 3 demo accounts (development only); safe to run again
npm run dev:backend        # http://localhost:5000
npm run dev:frontend       # http://localhost:5173  (second terminal)
```

Demo accounts (development seed only): `admin@soundtosight.com / Admin@123`, `teacher@soundtosight.com / Teacher@123`, `student@soundtosight.com / Student@123`.

Tests: `npm test` (25 backend integration tests, needs MongoDB). Frontend build check: `npm run build`.

## Configuration

Both apps read environment variables; the committed templates document every one: **`backend/.env.example`**, **`frontend/.env.example`**. Real `.env` files are git-ignored.

| Backend variable | Meaning |
|---|---|
| `NODE_ENV`, `PORT` | `production` turns on strict checks; default port 5000 |
| `MONGO_URI` | MongoDB connection string (required in production) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | token signing. Production needs 32+ random characters, not a placeholder (`npm run setup` makes one) |
| `CLIENT_URLS` | comma-separated list of allowed browser origins (CORS allow-list) |
| `TRUST_PROXY` | set to `1` behind Render, Railway, Nginx etc. so rate limiting sees real IPs |
| `SERVE_FRONTEND` | serve `frontend/dist` from the API (default: on if the build exists) |
| `GOOGLE_CLIENT_ID` | optional Google sign-in (frontend gets it from `/api/auth/config`) |
| `TEACHER_INVITE_CODE` | optional; when set, teachers must enter it to register |
| `SEED_ADMIN_*`, `ALLOW_DEMO_SEED` | create the first admin in production (see Deployment) |
| `RATE_LIMIT_MAX`, `BCRYPT_ROUNDS`, `CSP_CONNECT_EXTRA` | tuning |

Frontend: `VITE_API_BASE_URL` (default `/api`) is read in one file, `src/services/api.js`.

## Deployment

**Option A: one server (simplest).**
```bash
npm run install:all && npm run build           # builds frontend/dist
# backend/.env (or host environment): NODE_ENV=production, MONGO_URI, JWT_SECRET (32+ chars), CLIENT_URLS=https://your-site, TRUST_PROXY=1
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='A-strong-Pass1!' npm run seed   # once: creates the first admin and starter signs
npm start                                      # serves the API and the React app on PORT
```
Health check: `GET /api/health`. Hashed `/assets/*` files are cached for a year; `index.html` is never cached.

**Option B: Docker.** `JWT_SECRET=$(openssl rand -hex 32) docker compose up --build` (app on port 5000 plus MongoDB), then run the seed command inside the container: `docker compose exec -e SEED_ADMIN_EMAIL=... -e SEED_ADMIN_PASSWORD=... app node backend/src/seed.js`.

**Option C: separate hosts.** Host `frontend/dist` on any static host with `VITE_API_BASE_URL=https://api.example.com/api` set at build time, and add that site's URL to the backend's `CLIENT_URLS`. Configure the static host to return `index.html` for unknown paths (single-page app routing).

Deployment checklist: HTTPS in front, real `JWT_SECRET`, MongoDB with authentication (Atlas works), `CLIENT_URLS` limited to your site, `TRUST_PROXY` set correctly, no demo accounts (`ALLOW_DEMO_SEED` stays false), and a MongoDB backup schedule. The server refuses to start in production with unsafe settings and prints what to fix.

Speech recognition: live captions use the browser's Web Speech API (Chrome or Edge). Video and class-tab captioning run an open Whisper model in the browser (downloaded once from huggingface.co); nothing is uploaded to the server.

## How this project meets the lab manual

| Manual section | Where |
|---|---|
| 2 Separate frontend/backend, standard folders, root README and .gitignore | this tree; each side has its own `package.json` |
| 3 One API base URL, centralized constants, dotenv, `.env.example`, `.gitignore` | `frontend/src/services/api.js`, `constants/` (routes, roles, storage keys, `translations.js` for all UI text), `backend/src/config/env.js`, both `.env.example` files |
| 4 Image and asset handling | SVG logo and empty-state art in `assets/`; sign images are real files with long-lived caching and `loading="lazy"`, `width`, `height`, `alt`; hero not lazy-loaded; uploaded SVG is rejected if it contains scripts; images are checked by content (magic bytes), not file extension |
| 5 Reusable components, hooks, naming | `components/` (Pagination, SortableTh, SortSelect, SearchInput, LectureCard, CaptionFeed, SignStrip, EmptyState, ErrorBoundary...), `hooks/` (`usePagedQuery`, `useDebounce`, `useSpeechRecognition`, `useWhisper`, `useSignDictionary`, `useAuthConfig`) |
| 6 Performance: lazy loading, code splitting, debounce, server paging/sorting | `React.lazy` + `Suspense` per page in `App.jsx`, vendor chunks in `vite.config.js`; search is debounced (`useDebounce`); sorting, filtering and paging are done by the server; changing search/sort/filter returns to page 1; the UI shows the backend's `pagination` object |
| 7 REST and error handling | resource URLs and verbs in `routes/`, status codes 200/201/400/401/403/404/409/422/429/500, one response shape `{message, data, pagination}`, central `middleware/error.js` (no stack traces), see `docs/API.md` |
| 8 Security | express-validator on every input (`validators/`), bcrypt hashing, JWT auth + role middleware (`middleware/auth.js`), CORS allow-list, helmet with CSP, rate limits (`middleware/rateLimiters.js`), NoSQL-operator sanitizer, serializers that never return secrets, password-policy checks on both sides, token invalidation after a password change |
| 9 Data access | Mongoose models with indexes (`models/`), data logic in `services/`, `limit/skip` pagination with allow-listed `sortBy` and an `_id` tie-breaker, `totalRecords/totalPages`. The manual's examples use Sequelize for MySQL; this project keeps MongoDB and uses its ODM, Mongoose, for the same purpose |
| Caching and deployment | `Cache-Control` on dictionary, images and built assets, compression, `/api/health`, graceful shutdown, Docker, single-server mode |

Routes only connect URLs to controllers; controllers handle HTTP; services hold the business and database logic.

## Setting up optional features

* **Google sign-in:** create an OAuth Web client in Google Cloud, add your site as an authorized origin, set `GOOGLE_CLIENT_ID` in `backend/.env`. The button appears automatically.
* **Teacher sign-up protection:** set `TEACHER_INVITE_CODE`; give the code only to real teachers.
* **Sign images:** Admin -> PSL signs -> Bulk upload; files are named after the word (`thank_you.png`, `a.png`).

## Roles

| Role | Can |
|---|---|
| Student | home dashboard, join classes with a code, read lectures with sign cards, key words, practice quiz and print, bookmark and take notes, ask the teacher questions, notifications, give feedback |
| Teacher | caption live or recorded classes, create classes, share lectures to a class or all students, answer questions, see lecture insights |
| Admin | everything, plus users, signs, all lectures, feedback replies and the activity log; can share to teachers |

## Extras

- Light / dark theme button in the menu (remembered per browser).
- Offline reading (service worker): build the frontend and serve it over HTTPS (or localhost). Lectures you have opened stay readable offline; the offline copy is removed when you log out.
- Class join codes are shared by the teacher; a new code can be made at any time.
