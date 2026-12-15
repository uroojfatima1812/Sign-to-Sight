# Test cases (manual) - use these tables and add screenshots in the report

| # | Area | Steps | Expected | Result |
|---|---|---|---|---|
| 1 | Captions | Open /live, press Start, allow mic, speak | Live text appears, status shows "Listening" | |
| 2 | Captions | Press Stop | Mic indicator in browser tab disappears | |
| 3 | Captions | Block mic permission, press Start | Clear error message shown | |
| 4 | Captions | Open in Firefox | "Browser not supported" warning | |
| 5 | Captions | Press Clear | Confirmation, then captions removed | |
| 6 | Translation | Choose Urdu, speak | Urdu text under each caption | |
| 7 | Register | Short password / bad email / mismatched passwords | Validation errors shown | |
| 8 | Register | Register with existing email | "already registered" error | |
| 9 | Login | Wrong password | "Incorrect email or password" | |
| 10 | Login | Correct credentials | Redirect to dashboard (admin -> /admin) | |
| 11 | Save | Logged in, caption something, Save lecture | Lecture appears under My lectures | |
| 12 | Save | Guest user | Button reads "Log in to save" | |
| 13 | Dashboard | Search by title, delete a lecture | List filters, lecture removed | |
| 14 | Share | Teacher shares a lecture | Student sees it under Shared lectures | |
| 15 | Share | Student opens another user's private lecture URL | 403 message | |
| 16 | Authorization | Student visits /admin | "Access restricted" page (no admin data loads) | |
| 17 | Authorization | Call GET /api/admin/stats with a student token | 403 Forbidden | |
| 18 | Authorization | Call any protected API with no token | 401 Unauthorized | |
| 19 | Admin | Create user, edit role, reset password | Changes saved, logged in activity log | |
| 20 | Admin | Block a user, then that user logs in | Login rejected with blocked message | |
| 21 | Admin | Try to block/delete own account | Buttons disabled; API returns 400 | |
| 22 | Admin | Delete a user | User, lectures, captions, feedback removed | |
| 23 | Admin | Reply to feedback and set Resolved | Student sees the reply and status | |
| 24 | Admin | Dashboard numbers | Match counts in MongoDB Compass | |
| 25 | Security | Login body `{"email":{"$ne":""},"password":"x"}` | 400/401/422, no operator injection | |
| 26 | Responsive | Resize to mobile width | Layout stacks, navbar collapses | |
| 27 | Signs | Start captions, say "hello" | Hello sign card appears under captions | |
| 28 | Signs | Say "thank you" | One "thank you" card (phrase matched before single words) | |
| 29 | Signs | Turn off "Show sign cards" | Strip disappears | |
| 30 | Admin signs | Upload a PNG for a new word | Appears in PSL signs and on the live page | |
| 31 | Admin signs | Upload a file over 600 KB / non-image | Error shown, nothing saved | |
| 32 | Admin signs | Add a duplicate word | "already exists" error | |
| 33 | Authorization | POST /api/admin/signs with a student token | 403 Forbidden | |
| 34 | Signs | Say "hi" (alias of hello) | Hello sign appears | |
| 35 | Signs | Say "teachers" / "learning" | Teacher / learn signs appear (word forms) | |
| 36 | Signs | Say a word with no sign, e.g. "algorithm" | Letters shown as fingerspelling | |
| 37 | Missing words | After test 36, open Admin -> PSL signs | "algorithm" listed with a count | |
| 38 | Missing words | Add a sign for that word | It disappears from the missing list | |
| 39 | Bulk upload | Select 3 images named hello.png, thank_you.png, a.png | 3 signs created/replaced; single letter goes to Alphabet | |
| 40 | Video | Upload a short MP4 with speech, Generate captions | Progress bar, then captions in a list | |
| 41 | Video | Press play | Subtitle on video, current word highlighted, sign cards appear in time | |
| 42 | Video | Click a transcript line | Video jumps to that time | |
| 43 | Video | Download .srt | Valid subtitle file | |
| 44 | Video | Upload a non-media file | Friendly error, nothing happens | |
| 45 | Live tab | Share a tab with audio | Captions appear after a few seconds | |
| 46 | Live tab | Share without ticking "share tab audio" | Clear instruction message | |
| 47 | Live page | Press the fullscreen button | Captions and sign cards fill the screen | |
| 48 | Pagination | Admin -> Lectures with more than 8 lectures, click Next | Page 2 loads from the server; the footer shows page and total records | |
| 49 | Sorting | Click a table heading (e.g. Title) twice | Order flips asc/desc; list returns to page 1 | |
| 50 | Search | Type quickly in any search box | One request after you stop typing (debounce), list returns to page 1 | |
| 51 | Language | Switch to Urdu | Whole UI (including admin and video pages) is Urdu and right-to-left | |
| 52 | Session | Change password on device A, keep device B open and click something | Device B is signed out with a "session expired" notice; device A stays signed in | |
| 53 | Caching | Reload the live page twice, look at Network | Sign images come from cache (`/api/signs/:id/image`, 1 year, immutable) | |
| 54 | Code splitting | Open the Home page, look at Network | Admin and caption-page chunks are not downloaded until visited | |
| 55 | Student home | Log in as a student | Home dashboard: lectures for you, new to read, saved notes, continue reading, latest lectures | |
| 56 | New badge | Open a lecture marked New, return to the list | The New badge is gone and the unread count drops | |
| 57 | Reader | Click a caption in a lecture | Its sign cards appear below; the caption is highlighted | |
| 58 | Reader | Use A+/A-, High contrast, Show signs | Text size, colours and sign strip change; start values come from Profile | |
| 59 | Notes | Press the bookmark on a caption, add a note, reload | Bookmark and note are still there; listed under My notes | |
| 60 | Notes | Another user opens /api/me/notes | Sees none of your notes (404 on edit/delete) | |

## Automated tests (backend, `npm test`)

25 integration tests run against a real MongoDB (`sound_to_sight_test`, dropped afterwards). They cover: health, security headers, CORS allow-list, registration/login rules and status codes (201/401/403/409/422), NoSQL injection, token invalidation after a password change, role rules, server-side pagination/sorting and input sanitising, the sharing chain, admin user management, sign image validation and caching, missing words, feedback, reader features (New badge, summary, private notes), the common error shape (no stack traces) cascading deletes, classes and join codes, questions and notifications, key words and insights.

## Added features (manual)

| # | Area | Steps | Expected | Result |
|---|---|---|---|---|
| 61 | Classes | Teacher creates a class | A 6-character join code is shown | |
| 62 | Classes | Teacher saves a lecture into the class and shares it | Students outside the class do not see it | |
| 63 | Classes | Student joins with the code | The lecture appears under Lectures; teacher gets a bell notice | |
| 64 | Questions | Student presses the ? on a caption and sends a question | It shows under Questions; the lecture owner is notified | |
| 65 | Questions | Teacher answers | Student sees the answer and gets a notice | |
| 66 | Key words | Open a lecture | Key words (with sign pictures) and highlights are shown | |
| 67 | Practice | Press Practice | Quiz of sign pictures, score at the end | |
| 68 | Insights | Owner opens own lecture | Readers, bookmarks, questions and top captions | |
| 69 | Print | Press Print / PDF | Clean page with title, key words and captions only | |
| 70 | Theme | Press the sun/moon button | Whole site switches between light and dark; choice is remembered | |
| 71 | Install | Open the built site in Chrome | Install app button; opens in its own window | |
| 72 | Offline | Open a lecture, go offline, reload | Lecture still readable; offline bar shown | |
| 73 | Logout | Log out | Offline copies are removed | |
