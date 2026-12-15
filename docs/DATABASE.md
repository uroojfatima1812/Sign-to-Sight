# Database design (MongoDB via Mongoose, database `sound_to_sight`)

Mongoose is the ODM used here (manual section 9 allows an ORM/ODM; the manual's Sequelize examples target MySQL, the same ideas apply: models, parameterised queries, `limit`/`skip`, allow-listed sorting).

| Collection | Fields | Indexes / notes |
|---|---|---|
| users | name, email (unique, lower-case), password (bcrypt hash, never returned), role (student/teacher/admin), status (active/blocked), authProvider (password/google), googleId, preferences {fontSize, highContrast, language}, passwordChangedAt, lastLogin, timestamps | unique email; sort fields `createdAt,name,email,role,status,lastLogin` |
| lectures | user (ref), title, subject, language, isShared (students), sharedWithTeachers, captionCount, wordCount, timestamps | indexes for `user+createdAt`, shared lists and title search |
| captions | lecture (ref), recognizedText, translation, timestamp | index `lecture+timestamp`; paged 20 at a time |
| feedbacks | user (ref), subject, message, rating 1-5, status (open/reviewed/resolved), adminReply, timestamps | |
| notes | user, lecture, caption (refs), captionText (copy), text (max 1000), timestamps | unique `user+caption`; private to the owner; deleted with the lecture or user |
| lectureviews | user, lecture, lastOpenedAt | unique `user+lecture`; drives the New badge and Continue reading |
| signs | word (unique, 1-3 words), aliases[], category (Alphabet = fingerspelling), image (binary data URL, **not** sent inside JSON), isPlaceholder, createdBy, timestamps | served as a real file from `GET /api/signs/:id/image` |
| missingwords | word (unique), count, lastSeen | spoken words with no sign; cleared when a sign is added |
| activitylogs | user (ref), userName, action, details, createdAt | audit trail, sorted newest first |

```
USER 1 --< LECTURE 1 --< CAPTION
USER 1 --< FEEDBACK
USER 1 --< ACTIVITYLOG
```

Deleting a user cascades to their lectures, captions and feedback; deleting a lecture removes its captions.

**Pagination/sorting (every list):** `page`, `limit` (max 50), `sortBy` (allow-list per list) and `order`. Queries use `skip/limit` with `_id` as a tie-breaker so pages never repeat or skip rows, and return `pagination: { page, limit, totalRecords, totalPages }`.

**Seeding:** `npm run seed` (backend). Development creates three demo accounts; production creates only the starter sign cards, plus one admin when `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are set.

| courses | name, subject, joinCode (unique, 6 characters), owner (ref), timestamps | unique `joinCode` |
| enrollments | course (ref), user (ref), timestamps | unique `course+user` |
| questions | lecture, caption, captionText, student, teacher, text (500), answer (1000), answeredAt | status is derived from `answeredAt` |
| notifications | user, type, data (strings), lecture, question, read, createdAt | TTL index: removed after 90 days |

`lectures` also has an optional `course` reference.
