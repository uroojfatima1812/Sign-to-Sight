# Sound-to-Sight

Live captions and picture sign cards for Deaf and Hard-of-Hearing students.
A teacher speaks, the class reads captions in real time, and each word can show a picture sign card underneath.

**Progress: step 5 of 10 - Student features**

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
- Sharing: admin to teachers, teachers to students
- Lecture lists with search, sorting and pagination

### Step 3 - Sign cards
- A picture sign card under each caption word, in live captions and in the reader
- Starter set of 39 cards
- Alternative words that share one picture
- Letter-by-letter spelling for words that have no card
- Missing words are reported, so admins can see which cards to add next

### Step 4 - Video captions
- Upload a video or audio file and get timed captions from it
- Speech recognition (Whisper) runs in the browser, so the file is not sent to a server
- Progress display while it works
- Download the captions as an SRT subtitle file
- Available to teachers and admins, linked from the navbar, home page, dashboard and live captions page

### Step 5 - Student features
- Bookmark a caption in the reader and add a private note to it
- Notes page that lists all your bookmarks and notes
- Student home with continue reading, recent shared lectures and unread counts
- Feedback form with subject, message and a star rating (teachers and students)

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React 18, Vite, React Router, Axios, Bootstrap 5 |
| Speech | Web Speech API (live), Whisper via @huggingface/transformers (video) |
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

## Roadmap

| Step | What it adds | Status |
| --- | --- | --- |
| 1 | Foundation: login and roles | Done |
| 2 | Lectures and live captions | Done |
| 3 | Sign cards | Done |
| 4 | Video captions | Done |
| 5 | Student features | Done |
| 6 | Admin panel | Next |
| 7 | Classes, questions and notifications | Planned |
| 8 | Learning tools | Planned |
| 9 | Theme and offline reading | Planned |
| 10 | Tests, docs and Docker | Planned |