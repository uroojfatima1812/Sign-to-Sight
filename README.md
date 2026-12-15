# Sound-to-Sight  Foundation: login and roles

Adds in this step: Register and log in (email/password or optional Google), JWT sessions, roles (student, teacher, admin), profile and password change, English/Urdu (RTL) switch, a simple dashboard.


## Run it

Needs Node 18+ (22 recommended) and MongoDB (local or an Atlas link).

```bash
npm run install:all
npm run setup          # makes backend/.env with a random JWT_SECRET; then put your MONGO_URI in it
npm run seed           # demo accounts
npm run dev:backend    # http://localhost:5000
npm run dev:frontend   # http://localhost:5173 (second terminal)
```

Tests, Docker and the docs folder arrive in step 10. No real `.env` is included: run `npm run setup` or copy yours in.
