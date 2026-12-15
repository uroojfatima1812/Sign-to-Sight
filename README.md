# Sound-to-Sight

Live captions and picture sign cards for Deaf and Hard-of-Hearing students.

**Progress: step 9 of 10 - Theme and offline reading**

Team: Rida Zainab (245145), Urooj Fatima (245436), Rabia Ashraf (245201) - Air University, Full Stack Development (CS301L).

## What is built so far

### Step 1 - Foundation, login and roles
Register and sign in with email and password or Google. Three roles: student, teacher and admin. JWT login, hashed passwords (bcrypt), rate limiting, input validation and a layered backend (routes, validators, controllers, services, models).

### Step 2 - Lectures and live captions
Teachers record a lecture with live speech-to-text captions, save it, and share it with students. Captions are stored per lecture and can be searched and paged.

### Step 3 - Sign cards
About 600 picture sign cards. Every caption word is matched to a card and shown as a strip under the caption. Words with no card are reported so the admin can add them later.

### Step 4 - Video captions
Upload a video or audio file, or share a screen or tab, and get captions and sign cards. Whisper speech recognition runs inside the browser (no server, no API key) in a Web Worker. Download an SRT subtitle file or save the result as a lecture.

### Step 5 - Student features
Bookmark any caption with a private note, a home page with unread and continue-reading lectures, and a feedback form with a 1 to 5 rating.

### Step 6 - Admin panel
Dashboard with statistics and a 7-day chart, user management (create, edit, block, delete with safety rules), lecture moderation, feedback replies, sign dictionary editing, missing-word list and an activity log. All admin routes are locked on the server.

### Step 7 - Classes, questions and notifications
Teachers create classes with a join code. Students join with the code. A lecture can be published to one class. Students ask questions on a caption, teachers answer, and a notification bell shows new activity.

### Step 8 - Learning tools
Lecture summary with key words and highlighted sentences, a practice quiz for students, an insights panel for teachers (readers, bookmarks, questions, most-read captions) and a Print button.

### Step 9 - Theme and offline reading
Light and dark theme toggle that remembers the choice, a service worker and web app manifest so the app can be installed, a banner when the connection is lost, and saved lectures that can be read offline. Private offline copies are cleared on logout.

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | React 18, Vite 5, React Router 6, Axios, Bootstrap 5 (left-to-right and right-to-left) |
| Backend | Node 22, Express 4, Mongoose 8 |
| Database | MongoDB (local or Atlas) |
| Security | JWT, bcryptjs, Helmet, express-rate-limit, express-validator |
| Speech | Web Speech API and Whisper (in the browser) |

## Run it

Needs Node 18+ (22 recommended) and MongoDB (local or an Atlas link).

    npm run install:all
    npm run setup          (makes backend/.env with a random JWT_SECRET, then put your MONGO_URI in it)
    npm run seed           (demo accounts)
    npm run dev:backend    (http://localhost:5000)
    npm run dev:frontend   (http://localhost:5173, in a second terminal)

Demo accounts (development seed only):

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@soundtosight.com | Admin@123 |
| Teacher | teacher@soundtosight.com | Teacher@123 |
| Student | student@soundtosight.com | Student@123 |

Never commit `backend/.env`. It holds your database password and JWT secret.

## Roadmap

| Step | What | Status |
| --- | --- | --- |
| 1 | Foundation, login and roles | Done |
| 2 | Lectures and live captions | Done |
| 3 | Sign cards | Done |
| 4 | Video captions | Done |
| 5 | Student features | Done |
| 6 | Admin panel | Done |
| 7 | Classes, questions and notifications | Done |
| 8 | Learning tools | Done |
| 9 | Theme and offline reading | Done |
| 10 | Final: tests, docs, Docker | Next |