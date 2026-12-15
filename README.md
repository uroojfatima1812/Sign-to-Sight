# Sound-to-Sight - Step 6 of 10: Admin panel

Adds in this step: Dashboard stats, users (create, edit, block, delete), all lectures, the sign dictionary with uploads and missing words, feedback replies, the activity log.

Next: step 7 - Classes, questions and notifications.

## Run it

Needs Node 18+ (22 recommended) and MongoDB (local or an Atlas link).

```bash
npm run install:all
npm run setup          # makes backend/.env with a random JWT_SECRET; then put your MONGO_URI in it
npm run seed           # demo accounts
npm run dev:backend    # http://localhost:5000
npm run dev:frontend   # http://localhost:5173 (second terminal)
```

Demo accounts (development seed only): `admin@soundtosight.com / Admin@123`, `teacher@soundtosight.com / Teacher@123`, `student@soundtosight.com / Student@123`.

Tests, Docker and the docs folder arrive in step 10. No real `.env` is included: run `npm run setup` or copy yours in.
