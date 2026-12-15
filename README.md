# Sound-to-Sight

Live captions and picture sign cards for Deaf and Hard-of-Hearing students.
A teacher speaks, the class reads captions in real time, and each word can show a picture sign card underneath.

**Progress:  Sign cards**

## What is built so far

### Step 1 - Foundation: login and roles
- Register and log in with email and password, or with Google (optional)
- JWT sessions, passwords hashed with bcrypt
- Three roles: student, teacher and admin
- Profile page and password change
- English and Urdu (right-to-left) switch
- A simple dashboard for each role

### Step 2 - Lectures and live captions
- Live captions from the microphone (Web Speech API)
- Save a lecture and read it again later in a reader view
- Reader tools: text size, search inside the lecture and caption translation
- Sharing: admin to teachers, teachers to students
- Lecture lists with search, sorting and pagination

### Step 3 - Sign cards
- A picture sign card under each caption word, in live captions and in the reader
- Starter set of 39 cards
- Alternative words that share one picture (for example, similar words use the same card)
- Letter-by-letter spelling for words that have no card
- Missing words are reported, so admins can see which cards to add next
- Toolbar switch to turn sign cards on or off

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React 18, Vite, React Router, Axios, Bootstrap 5 |
| Backend | Node.js, Express, Mongoose |
| Database | MongoDB (local or Atlas) |
| Security | JWT, bcryptjs, Helmet, rate limiting, express-validator |

The backend is layered: routes, validators, controllers, services, models.

## Run it

Needs Node 18+ (22 recommended) and MongoDB (local or an Atlas link).

```bash
npm run install:all
npm run setup          # makes backend/.env with a random JWT_SECRET; then put your MONGO_URI in it
npm run seed           # demo accounts and sign cards
npm run dev:backend    # http://localhost:5000
npm run dev:frontend   # http://localhost:5173 (second terminal)
```

Demo accounts (development seed only):

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@soundtosight.com | Admin@123 |
| Teacher | teacher@soundtosight.com | Teacher@123 |
| Student | student@soundtosight.com | Student@123 |

No real `.env` is included. Run `npm run setup` or copy your own in, and never commit `backend/.env`.

