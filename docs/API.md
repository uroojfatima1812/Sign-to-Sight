# REST API

Base URL: `/api`. Auth: `Authorization: Bearer <jwt>`. Language of messages: header `X-Lang: en|ur`.

## Response format

```json
{ "message": "Optional text", "data": { }, "pagination": { "page": 1, "limit": 10, "totalRecords": 42, "totalPages": 5 } }
```
Lists put the array in `data` and add `pagination`. Errors: `{ "message": "...", "code": "OPTIONAL", "errors": [{ "field": "email", "message": "..." }] }`. Stack traces are never sent.

| Status | Used for |
|---|---|
| 200 / 201 | OK / created (register, create lecture, sign, user, feedback) |
| 400 | malformed request or protected-action refusal (e.g. deleting yourself) |
| 401 | missing/invalid/expired token, wrong password, token invalidated by a password change |
| 403 | role not allowed, blocked account, someone else's private lecture |
| 404 | not found |
| 409 | duplicate (e-mail, sign word) |
| 422 | validation failed (field errors included) |
| 429 | rate limit |
| 500 | unexpected error (generic message) |

## Query parameters for lists
`page` (>=1), `limit` (1-50), `sortBy` (allow-listed), `order` (`asc|desc`), `q` (search). Sort fields: lectures `createdAt,title,wordCount,captionCount`; users `createdAt,name,email,role,status,lastLogin`; signs `word,category,createdAt,updatedAt`; feedback `createdAt,rating,status`; logs `createdAt,action,userName`; captions `timestamp`.

## Endpoints

| Method and path | Access | Purpose |
|---|---|---|
| GET `/health` | public | server and database status |
| GET `/auth/config` | public | which sign-in options are enabled (Google, teacher invite code) |
| POST `/auth/register` | public (rate limited) | create student or teacher (teacher needs invite code); admin cannot self-register |
| POST `/auth/login` | public (rate limited) | e-mail + password |
| POST `/auth/google` | public (rate limited) | Google ID token |
| GET `/auth/me` | any user | current user |
| PUT `/auth/profile`, PUT `/auth/password` | any user | update profile / change password (returns a fresh token) |
| GET `/lectures`, GET `/lectures/shared` | any user | my lectures (with `summary`) / lectures shared with my role (each has `isNew` = never opened by you) |
| POST `/lectures` | teacher, admin | save a captioned lecture |
| GET `/lectures/:id`, `/:id/captions`, `/:id/transcript` | owner or shared audience, admin | lecture (opening it marks it read), paged captions (each with your `note` if bookmarked), text download |
| PATCH `/lectures/:id`, DELETE `/lectures/:id` | owner, admin | rename, delete |
| PATCH `/lectures/:id/share` | teacher (to students), admin (to teachers or students) | share toggle: `{ "audience": "students|teachers" }` |
| GET `/signs` | public, cached 5 min | sign dictionary (no image bytes) |
| GET `/signs/:id/image` | public, cached 1 year (versioned URL) | the image file |
| POST `/signs/missing` | public (rate limited) | report spoken words without a sign |
| POST `/translate` | teacher, admin | caption translation |
| GET `/feedback/mine`, POST `/feedback` | any user | my feedback, send feedback |
| GET `/me/summary` | any user | home-page numbers: lectures available, unread, notes; continue reading; latest lectures |
| GET/POST `/me/notes`, PATCH/DELETE `/me/notes/:id` | any user (private) | bookmarks with a personal note, one per caption; list is paged, searchable (`q`) and can filter by `lecture` |
| GET `/admin/stats`, `/admin/logs` | admin | dashboard numbers, activity log |
| GET/POST `/admin/users`, PATCH/DELETE `/admin/users/:id` | admin | manage users |
| GET `/admin/lectures`, DELETE `/admin/lectures/:id` | admin | all lectures |
| GET `/admin/feedback`, PATCH/DELETE `/admin/feedback/:id` | admin | reply, set status, delete |
| GET/POST `/admin/signs`, POST `/admin/signs/upsert`, PATCH/DELETE `/admin/signs/:id` | admin | manage signs (PNG, JPG, GIF, WEBP, SVG up to 600 KB, checked by content) |
| GET `/admin/missing`, DELETE `/admin/missing/:id` | admin | words people said that have no sign |

### Classes, questions, notifications, key words and insights

| Endpoint | Who | Purpose |
|---|---|---|
| GET/POST `/courses`, PATCH/DELETE `/courses/:id` | teacher, admin | a teacher's classes (name, subject, 6-character join code); deleting a class makes its lectures private |
| POST `/courses/:id/code` | owner | new join code (the old one stops working) |
| GET `/courses/:id/members` | owner | students in the class |
| GET `/me/courses`, DELETE `/me/courses/:id` | student | classes joined / leave a class |
| POST `/me/courses/join` | student | join with a code (rate limited) |
| GET/POST `/me/questions`, DELETE `/me/questions/:id` | student | ask the teacher about a caption, list and remove own questions |
| GET `/questions`, PATCH `/questions/:id/answer` | teacher, admin | inbox with open count, write or change an answer |
| GET `/me/notifications`, GET `/me/notifications/unread`, POST `/me/notifications/read-all`, PATCH `/me/notifications/:id/read` | any user | bell: shared lectures, questions, answers, class joins (kept 90 days) |
| GET `/lectures/:id/summary` | anyone who can read the lecture | key words and highlights |
| GET `/lectures/:id/analytics` | lecture owner, admin | readers, bookmarks, questions, most bookmarked captions |

A lecture can belong to a class (`course` on create/rename). A shared lecture with a class is visible only to students enrolled in it.
