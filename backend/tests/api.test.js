// Integration tests. Need a running MongoDB (default mongodb://127.0.0.1:27017); they use their own
// database (sound_to_sight_test) and drop it afterwards. Run with: npm test
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/sound_to_sight_test';
process.env.CLIENT_URLS = 'http://localhost:5173';
process.env.BCRYPT_ROUNDS = '8';

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

const { default: app } = await import('../src/app.js');
const { connectDB } = await import('../src/config/db.js');
const { default: User } = await import('../src/models/User.js');

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const b64 = (s) => Buffer.from(s).toString('base64');
const api = () => request(app);
const auth = (token) => ({ Authorization: `Bearer ${token}` });
const PW = 'Str0ng!Passw0rd#';
let admin; let teacher; let student;

async function makeUser(name, email, role) {
  await User.create({ name, email, password: PW, role });
  const res = await api().post('/api/auth/login').send({ email, password: PW });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return { token: res.body.data.token, user: res.body.data.user };
}

before(async () => {
  await connectDB();
  await mongoose.connection.dropDatabase();
  await Promise.all(mongoose.modelNames().map((m) => mongoose.model(m).init()));
  admin = await makeUser('Ada Admin', 'ada@example.com', 'admin');
  teacher = await makeUser('Tariq Teacher', 'tariq@example.com', 'teacher');
  student = await makeUser('Sana Student', 'sana@example.com', 'student');
});
after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test('health endpoint reports the database', async () => {
  const res = await api().get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.database, 'connected');
});

test('security headers are set and the framework is not advertised', async () => {
  const res = await api().get('/api/health');
  assert.equal(res.headers['x-powered-by'], undefined);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.match(res.headers['content-security-policy'], /default-src 'self'/);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('CORS allows the configured frontend and no one else', async () => {
  assert.equal((await api().get('/api/health').set('Origin', 'http://localhost:5173')).headers['access-control-allow-origin'], 'http://localhost:5173');
  assert.equal((await api().get('/api/health').set('Origin', 'https://evil.example')).headers['access-control-allow-origin'], undefined);
});

test('register: weak password is rejected with 422 and a clear message', async () => {
  const res = await api().post('/api/auth/register').send({ name: 'Weak User', email: 'weak@example.com', password: 'password' });
  assert.equal(res.status, 422);
  assert.ok(res.body.message);
  assert.ok(Array.isArray(res.body.errors));
});

test('register: nobody can self-register as admin', async () => {
  const res = await api().post('/api/auth/register').send({ name: 'Sneaky', email: 'sneaky@example.com', password: PW, role: 'admin' });
  assert.equal(res.status, 422);
  assert.equal(await User.countDocuments({ email: 'sneaky@example.com' }), 0);
});

test('register: success returns a token, never leaks secrets; duplicates give 409', async () => {
  const body = { name: 'New Student', email: 'New.Student@Example.com', password: PW };
  const res = await api().post('/api/auth/register').send(body);
  assert.equal(res.status, 201);
  assert.ok(res.body.data.token);
  assert.equal(res.body.data.user.email, 'new.student@example.com');
  assert.equal(res.body.data.user.role, 'student');
  for (const secret of ['password', 'googleId', '__v', 'passwordChangedAt']) assert.equal(secret in res.body.data.user, false, secret);
  assert.equal((await api().post('/api/auth/register').send(body)).status, 409);
});

test('login: wrong password 401 (same message for unknown e-mail), blocked users 403', async () => {
  const bad = await api().post('/api/auth/login').send({ email: 'sana@example.com', password: 'Wrong!Passw0rd#' });
  assert.equal(bad.status, 401);
  const unknown = await api().post('/api/auth/login').send({ email: 'nobody@example.com', password: 'Wrong!Passw0rd#' });
  assert.equal(unknown.status, 401);
  assert.equal(unknown.body.message, bad.body.message);
  await User.updateOne({ email: 'sana@example.com' }, { status: 'blocked' });
  assert.equal((await api().post('/api/auth/login').send({ email: 'sana@example.com', password: PW })).status, 403);
  assert.equal((await api().get('/api/auth/me').set(auth(student.token))).status, 403);
  await User.updateOne({ email: 'sana@example.com' }, { status: 'active' });
});

test('NoSQL operator injection in login is neutralised', async () => {
  const res = await api().post('/api/auth/login').send({ email: { $ne: '' }, password: { $ne: '' } });
  assert.ok([401, 422].includes(res.status), `got ${res.status}`);
});

test('protected routes need a valid token', async () => {
  assert.equal((await api().get('/api/auth/me')).status, 401);
  assert.equal((await api().get('/api/auth/me').set(auth('not.a.token'))).status, 401);
  const ok = await api().get('/api/auth/me').set(auth(teacher.token));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.user.role, 'teacher');
});

test('changing the password signs out older tokens but keeps this device signed in', async () => {
  const u = await makeUser('Pat Changer', 'pat@example.com', 'student');
  const res = await api().put('/api/auth/password').set(auth(u.token)).send({ currentPassword: PW, newPassword: 'Another#Str0ng1' });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal((await api().get('/api/auth/me').set(auth(u.token))).status, 401, 'old token must stop working');
  assert.equal((await api().get('/api/auth/me').set(auth(res.body.data.token))).status, 200, 'fresh token works');
});

test('role rules: students cannot record, teachers can, only admins reach /admin', async () => {
  const captions = [{ text: 'Hello class' }];
  assert.equal((await api().post('/api/lectures').set(auth(student.token)).send({ title: 'x', captions })).status, 403);
  const t = await api().post('/api/lectures').set(auth(teacher.token)).send({ title: 'First lecture', subject: 'CS', captions });
  assert.equal(t.status, 201, JSON.stringify(t.body));
  assert.equal((await api().get('/api/admin/users').set(auth(student.token))).status, 403);
  assert.equal((await api().get('/api/admin/users').set(auth(teacher.token))).status, 403);
  assert.equal((await api().get('/api/admin/users')).status, 401);
  assert.equal((await api().get('/api/admin/users').set(auth(admin.token))).status, 200);
  assert.equal((await api().post('/api/translate').set(auth(student.token)).send({ text: 'hi', to: 'ur' })).status, 403);
});

test('lecture validation uses 422 with a message', async () => {
  const res = await api().post('/api/lectures').set(auth(teacher.token)).send({ title: '', captions: [] });
  assert.equal(res.status, 422);
  assert.ok(res.body.message);
});

test('server-side pagination and sorting (lectures)', async () => {
  for (const title of ['Echo', 'alpha', 'Delta', 'Bravo', 'charlie']) {
    assert.equal((await api().post('/api/lectures').set(auth(teacher.token)).send({ title, captions: [{ text: `${title} words here` }] })).status, 201);
  }
  const p1 = await api().get('/api/lectures?limit=2&page=1&sortBy=title&order=asc').set(auth(teacher.token));
  assert.deepEqual(p1.body.data.map((l) => l.title), ['alpha', 'Bravo']);
  assert.equal(p1.body.pagination.totalRecords, 6);
  assert.equal(p1.body.pagination.totalPages, 3);
  assert.equal(p1.body.pagination.limit, 2);
  const p3 = await api().get('/api/lectures?limit=2&page=3&sortBy=title&order=asc').set(auth(teacher.token));
  assert.deepEqual(p3.body.data.map((l) => l.title), ['Echo', 'First lecture']);
  assert.equal((await api().get('/api/lectures?limit=1&sortBy=title&order=desc').set(auth(teacher.token))).body.data[0].title, 'First lecture');
  assert.equal(p1.body.summary.lectures, 6);
  assert.equal((await api().get('/api/lectures?q=BRAV').set(auth(teacher.token))).body.data.length, 1);
});

test('pagination input is sanitised: bad sort field, huge limit, junk page, injection', async () => {
  const bad = await api().get('/api/lectures?sortBy=password&order=sideways&page=-4&limit=abc').set(auth(teacher.token));
  assert.equal(bad.status, 200);
  assert.equal(bad.body.pagination.page, 1);
  assert.equal((await api().get('/api/lectures?limit=100000').set(auth(teacher.token))).body.pagination.limit, 100);
  const inj = await api().get('/api/lectures?sortBy[$ne]=x&q[$ne]=x').set(auth(teacher.token));
  assert.ok([200, 422].includes(inj.status), `got ${inj.status}`); // operators are stripped, never executed
  assert.equal((await api().get('/api/admin/users?role=admin&role=student&sortBy=name&sortBy=email').set(auth(admin.token))).status, 200);
});

test('students only see shared lectures; the sharing chain works', async () => {
  const id = (await api().get('/api/lectures?limit=1&sortBy=title&order=asc').set(auth(teacher.token))).body.data[0]._id;
  assert.equal((await api().get(`/api/lectures/${id}`).set(auth(student.token))).status, 403);
  assert.equal((await api().get('/api/lectures/shared').set(auth(student.token))).body.data.length, 0);
  assert.equal((await api().patch(`/api/lectures/${id}/share`).set(auth(student.token)).send({})).status, 403);
  assert.equal((await api().patch(`/api/lectures/${id}/share`).set(auth(teacher.token)).send({ audience: 'teachers' })).status, 403);
  const shared = await api().patch(`/api/lectures/${id}/share`).set(auth(teacher.token)).send({ audience: 'students' });
  assert.equal(shared.status, 200);
  assert.equal(shared.body.data.lecture.isShared, true);
  const list = await api().get('/api/lectures/shared').set(auth(student.token));
  assert.equal(list.body.data.length, 1);
  assert.equal(list.body.data[0].user.name, 'Tariq Teacher');
  assert.equal(list.body.data[0].user.email, undefined, 'teacher e-mail is not exposed to students');
  const caps = await api().get(`/api/lectures/${id}/captions?limit=10`).set(auth(student.token));
  assert.equal(caps.status, 200);
  assert.equal(caps.body.data.length, 1);
  const tx = await api().get(`/api/lectures/${id}/transcript`).set(auth(student.token));
  assert.equal(tx.status, 200);
  assert.match(tx.headers['content-type'], /text\/plain/);
});

test('reader features: New badge, summary, bookmarks and private notes', async () => {
  let list = await api().get('/api/lectures/shared').set(auth(student.token));
  const id = list.body.data[0]._id;
  assert.equal(list.body.data[0].isNew, true, 'never opened -> New');
  let sum = await api().get('/api/me/summary').set(auth(student.token));
  assert.equal(sum.status, 200);
  assert.deepEqual(sum.body.data.totals, { available: 1, unread: 1, notes: 0 });
  assert.equal(sum.body.data.continueReading.length, 0);

  assert.equal((await api().get(`/api/lectures/${id}`).set(auth(student.token))).status, 200); // opening marks it read
  list = await api().get('/api/lectures/shared').set(auth(student.token));
  assert.equal(list.body.data[0].isNew, false);
  sum = await api().get('/api/me/summary').set(auth(student.token));
  assert.equal(sum.body.data.totals.unread, 0);
  assert.equal(sum.body.data.continueReading[0]._id, id);

  const cap = (await api().get(`/api/lectures/${id}/captions`).set(auth(student.token))).body.data[0]._id;
  const bad = await api().post('/api/me/notes').set(auth(student.token)).send({ lecture: 'x', caption: cap });
  assert.equal(bad.status, 422);
  const long = await api().post('/api/me/notes').set(auth(student.token)).send({ lecture: id, caption: cap, text: 'a'.repeat(1001) });
  assert.equal(long.status, 422);
  const created = await api().post('/api/me/notes').set(auth(student.token)).send({ lecture: id, caption: cap, text: 'revise this' });
  assert.equal(created.status, 201);
  const again = await api().post('/api/me/notes').set(auth(student.token)).send({ lecture: id, caption: cap, text: 'revise this twice' });
  assert.equal(again.status, 200, 'same caption updates the same note');
  assert.equal(again.body.data.note._id, created.body.data.note._id);

  const mine = await api().get(`/api/me/notes?lecture=${id}`).set(auth(student.token));
  assert.equal(mine.body.pagination.totalRecords, 1);
  assert.equal(mine.body.data[0].text, 'revise this twice');
  assert.equal(mine.body.data[0].accessible, true);
  assert.equal((await api().get('/api/me/notes?q=twice').set(auth(student.token))).body.data.length, 1);
  assert.equal((await api().get('/api/me/notes?q=nomatch').set(auth(student.token))).body.data.length, 0);

  // notes are private
  const noteId = created.body.data.note._id;
  assert.equal((await api().get('/api/me/notes').set(auth(teacher.token))).body.data.length, 0);
  assert.equal((await api().patch(`/api/me/notes/${noteId}`).set(auth(teacher.token)).send({ text: 'hack' })).status, 404);
  assert.equal((await api().delete(`/api/me/notes/${noteId}`).set(auth(teacher.token))).status, 404);
  assert.equal((await api().get('/api/me/notes')).status, 401);
  // cannot save a note on a lecture you cannot read
  const hidden = (await api().post('/api/lectures').set(auth(teacher.token)).send({ title: 'Private one', captions: [{ text: 'secret words' }] })).body.data.lecture._id;
  const hiddenCap = (await api().get(`/api/lectures/${hidden}/captions`).set(auth(teacher.token))).body.data[0]._id;
  assert.equal((await api().post('/api/me/notes').set(auth(student.token)).send({ lecture: hidden, caption: hiddenCap })).status, 403);
  assert.equal((await api().post('/api/me/notes').set(auth(student.token)).send({ lecture: id, caption: hiddenCap })).status, 404, 'caption must belong to that lecture');

  const upd = await api().patch(`/api/me/notes/${noteId}`).set(auth(student.token)).send({ text: 'edited' });
  assert.equal(upd.body.data.note.text, 'edited');
  assert.equal((await api().get('/api/me/summary').set(auth(student.token))).body.data.totals.notes, 1);
  assert.equal((await api().delete(`/api/me/notes/${noteId}`).set(auth(student.token))).status, 200);
  assert.equal((await api().get('/api/me/notes').set(auth(student.token))).body.pagination.totalRecords, 0);
  // keep one note so deleting the lecture later proves the cascade
  await api().post('/api/me/notes').set(auth(student.token)).send({ lecture: id, caption: cap, text: 'cascade me' });
});

test('classes: join codes, class-only lectures, leaving, and cleanup', async () => {
  const bad = await api().post('/api/courses').set(auth(student.token)).send({ name: 'x' });
  assert.equal(bad.status, 403, 'students cannot create classes');
  assert.equal((await api().post('/api/courses').set(auth(teacher.token)).send({ name: '' })).status, 422);
  const made = await api().post('/api/courses').set(auth(teacher.token)).send({ name: 'CS301L Section A', subject: 'FSD' });
  assert.equal(made.status, 201);
  const course = made.body.data.course;
  assert.match(course.joinCode, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal((await api().get('/api/courses').set(auth(teacher.token))).body.data[0].memberCount, 0);

  const lec = (await api().post('/api/lectures').set(auth(teacher.token)).send({ title: 'Class only lecture', course: course._id, captions: [{ text: 'database indexes make queries fast' }, { text: 'indexes need careful design' }] })).body.data.lecture;
  assert.equal(lec.course, course._id);
  await api().patch(`/api/lectures/${lec._id}/share`).set(auth(teacher.token)).send({ audience: 'students' });
  // student has not joined: cannot see or open it
  let shared = await api().get('/api/lectures/shared').set(auth(student.token));
  assert.equal(shared.body.data.some((l) => l._id === lec._id), false);
  assert.equal((await api().get(`/api/lectures/${lec._id}`).set(auth(student.token))).status, 403);
  // other teacher's class cannot be used
  const other = await makeUser('Other Teacher', 'other.t@example.com', 'teacher');
  assert.equal((await api().post('/api/lectures').set(auth(other.token)).send({ title: 'steal', course: course._id, captions: [{ text: 'x' }] })).status, 403);

  assert.equal((await api().post('/api/me/courses/join').set(auth(student.token)).send({ code: 'ZZZZZZ' })).status, 404);
  assert.equal((await api().post('/api/me/courses/join').set(auth(student.token)).send({ code: '!!' })).status, 422);
  assert.equal((await api().post('/api/me/courses/join').set(auth(teacher.token)).send({ code: course.joinCode })).status, 403);
  const joined = await api().post('/api/me/courses/join').set(auth(student.token)).send({ code: course.joinCode.toLowerCase() });
  assert.equal(joined.status, 201);
  assert.equal(joined.body.data.course.joinCode, undefined, 'students never receive the code');
  assert.equal((await api().post('/api/me/courses/join').set(auth(student.token)).send({ code: course.joinCode })).status, 200, 'joining twice is harmless');
  shared = await api().get('/api/lectures/shared').set(auth(student.token));
  assert.equal(shared.body.data.some((l) => l._id === lec._id), true);
  assert.equal((await api().get(`/api/lectures/${lec._id}`).set(auth(student.token))).status, 200);
  assert.equal((await api().get('/api/me/courses').set(auth(student.token))).body.data.length, 1);
  const mem = await api().get(`/api/courses/${course._id}/members`).set(auth(teacher.token));
  assert.equal(mem.body.pagination.totalRecords, 1);
  assert.equal((await api().get(`/api/courses/${course._id}/members`).set(auth(other.token))).status, 403);
  // the teacher was notified that a student joined
  const tn = await api().get('/api/me/notifications').set(auth(teacher.token));
  assert.ok(tn.body.data.some((n) => n.type === 'class_joined' && n.data.course === 'CS301L Section A'));

  // code can be replaced; the old one stops working
  const regen = await api().post(`/api/courses/${course._id}/code`).set(auth(teacher.token));
  assert.notEqual(regen.body.data.course.joinCode, course.joinCode);
  const second = await makeUser('Second Student', 'second.s@example.com', 'student');
  assert.equal((await api().post('/api/me/courses/join').set(auth(second.token)).send({ code: course.joinCode })).status, 404);

  // leaving the class hides the lecture again
  assert.equal((await api().delete(`/api/me/courses/${course._id}`).set(auth(student.token))).status, 200);
  assert.equal((await api().get(`/api/lectures/${lec._id}`).set(auth(student.token))).status, 403);
  // deleting the class makes its lectures private instead of public
  await api().post('/api/me/courses/join').set(auth(student.token)).send({ code: regen.body.data.course.joinCode });
  assert.equal((await api().delete(`/api/courses/${course._id}`).set(auth(teacher.token))).status, 200);
  const after = await api().get(`/api/lectures/${lec._id}`).set(auth(teacher.token));
  assert.equal(after.body.data.lecture.isShared, false);
  assert.equal(after.body.data.lecture.course, null);
  assert.equal((await api().get('/api/me/courses').set(auth(student.token))).body.data.length, 0);
});

test('questions and notifications: ask, answer, privacy, unread counts', async () => {
  const lec = (await api().post('/api/lectures').set(auth(teacher.token)).send({ title: 'Q and A lecture', captions: [{ text: 'normalisation reduces duplicate data' }] })).body.data.lecture;
  const capId = (await api().get(`/api/lectures/${lec._id}/captions`).set(auth(teacher.token))).body.data[0]._id;
  const before = (await api().get('/api/me/notifications/unread').set(auth(student.token))).body.data.unread;
  await api().patch(`/api/lectures/${lec._id}/share`).set(auth(teacher.token)).send({ audience: 'students' });
  assert.equal((await api().get('/api/me/notifications/unread').set(auth(student.token))).body.data.unread, before + 1, 'sharing notifies students');
  const noteList = await api().get('/api/me/notifications?limit=3').set(auth(student.token));
  assert.equal(noteList.body.data[0].type, 'lecture_shared');
  assert.equal(noteList.body.data[0].data.lecture, 'Q and A lecture');
  assert.equal(noteList.body.unread, before + 1);

  const ask = (body, who = student) => api().post('/api/me/questions').set(auth(who.token)).send(body);
  assert.equal((await ask({ lecture: lec._id, text: 'x' })).status, 422);
  assert.equal((await ask({ lecture: lec._id, text: 'Why does it reduce duplicates?' }, teacher)).status, 403, 'only students ask');
  const hidden = (await api().post('/api/lectures').set(auth(teacher.token)).send({ title: 'Hidden', captions: [{ text: 'secret' }] })).body.data.lecture;
  assert.equal((await ask({ lecture: hidden._id, text: 'Can I see this?' })).status, 403);
  const q = await ask({ lecture: lec._id, caption: capId, text: 'Why does it reduce duplicates?' });
  assert.equal(q.status, 201);
  assert.equal(q.body.data.question.status, 'open');
  assert.equal(q.body.data.question.captionText, 'normalisation reduces duplicate data');
  const qid = q.body.data.question._id;

  // teacher inbox
  const inbox = await api().get('/api/questions?status=open').set(auth(teacher.token));
  assert.equal(inbox.body.open >= 1, true);
  assert.ok(inbox.body.data.some((x) => x._id === qid));
  assert.equal((await api().get('/api/questions').set(auth(student.token))).status, 403);
  const tnote = await api().get('/api/me/notifications').set(auth(teacher.token));
  assert.ok(tnote.body.data.some((n) => n.type === 'question_asked' && n.question === qid));
  // another teacher cannot answer it
  const other = (await api().post('/api/auth/login').send({ email: 'other.t@example.com', password: PW })).body.data.token;
  assert.equal((await api().patch(`/api/questions/${qid}/answer`).set(auth(other)).send({ answer: 'mine now' })).status, 403);
  assert.equal((await api().patch(`/api/questions/${qid}/answer`).set(auth(teacher.token)).send({ answer: '' })).status, 422);
  const ans = await api().patch(`/api/questions/${qid}/answer`).set(auth(teacher.token)).send({ answer: 'Each fact is stored once.' });
  assert.equal(ans.status, 200);
  assert.equal(ans.body.data.question.status, 'answered');
  const mine = await api().get('/api/me/questions?status=answered').set(auth(student.token));
  assert.equal(mine.body.data[0].answer, 'Each fact is stored once.');
  assert.equal((await api().get('/api/me/questions').set(auth(teacher.token))).status, 403);
  const sn = await api().get('/api/me/notifications').set(auth(student.token));
  assert.equal(sn.body.data[0].type, 'question_answered');

  // read state
  const nid = sn.body.data[0]._id;
  assert.equal((await api().patch(`/api/me/notifications/${nid}/read`).set(auth(student.token))).body.data.notification.read, true);
  assert.equal((await api().patch(`/api/me/notifications/${nid}/read`).set(auth(teacher.token))).status, 404, 'notifications are private');
  await api().post('/api/me/notifications/read-all').set(auth(student.token));
  assert.equal((await api().get('/api/me/notifications/unread').set(auth(student.token))).body.data.unread, 0);
  assert.equal((await api().delete(`/api/me/questions/${qid}`).set(auth(student.token))).status, 200);
});

test('key words and teacher insights', async () => {
  const caps = ['Normalisation removes redundancy from tables', 'Normalisation also improves integrity', 'Indexes speed up queries', 'Indexes cost storage'].map((text) => ({ text }));
  const lec = (await api().post('/api/lectures').set(auth(teacher.token)).send({ title: 'Insight lecture', captions: caps })).body.data.lecture;
  await api().patch(`/api/lectures/${lec._id}/share`).set(auth(teacher.token)).send({ audience: 'students' });
  const sum = await api().get(`/api/lectures/${lec._id}/summary`).set(auth(student.token));
  assert.equal(sum.status, 200);
  assert.equal(sum.body.data.keywords[0].word, 'indexes' < 'normalisation' ? 'indexes' : 'normalisation');
  assert.ok(sum.body.data.keywords.every((k) => !['also', 'from'].includes(k.word)), 'filler words are dropped');
  assert.ok(sum.body.data.highlights.length >= 1 && sum.body.data.highlights.length <= 3);
  const priv = (await api().post('/api/lectures').set(auth(teacher.token)).send({ title: 'Private insight', captions: [{ text: 'secret material here' }] })).body.data.lecture;
  assert.equal((await api().get(`/api/lectures/${priv._id}/summary`).set(auth(student.token))).status, 403);

  await api().get(`/api/lectures/${lec._id}`).set(auth(student.token)); // student reads it
  const capId = (await api().get(`/api/lectures/${lec._id}/captions`).set(auth(student.token))).body.data[0]._id;
  await api().post('/api/me/notes').set(auth(student.token)).send({ lecture: lec._id, caption: capId, text: '' });
  assert.equal((await api().get(`/api/lectures/${lec._id}/analytics`).set(auth(student.token))).status, 403);
  const other = (await api().post('/api/auth/login').send({ email: 'other.t@example.com', password: PW })).body.data.token;
  assert.equal((await api().get(`/api/lectures/${lec._id}/analytics`).set(auth(other))).status, 403);
  const an = await api().get(`/api/lectures/${lec._id}/analytics`).set(auth(teacher.token));
  assert.equal(an.status, 200);
  assert.equal(an.body.data.readers >= 1, true);
  assert.equal(an.body.data.bookmarks, 1);
  assert.equal(an.body.data.topCaptions[0].text, 'Normalisation removes redundancy from tables');
  assert.equal((await api().get(`/api/lectures/${lec._id}/analytics`).set(auth(admin.token))).status, 200);
});

test('admin users list: pagination, sorting, filtering; own account is protected', async () => {
  const res = await api().get('/api/admin/users?limit=2&page=1&sortBy=email&order=asc').set(auth(admin.token));
  assert.equal(res.status, 200);
  assert.equal(res.body.data.length, 2);
  assert.ok(res.body.pagination.totalRecords >= 5);
  assert.ok(res.body.data[0].email <= res.body.data[1].email);
  assert.ok(res.body.data.every((u) => !('password' in u)));
  assert.ok((await api().get('/api/admin/users?role=teacher').set(auth(admin.token))).body.data.every((u) => u.role === 'teacher'));
  assert.equal((await api().patch(`/api/admin/users/${admin.user._id}`).set(auth(admin.token)).send({ role: 'student' })).status, 400);
  assert.equal((await api().delete(`/api/admin/users/${admin.user._id}`).set(auth(admin.token))).status, 400);
});

test('sign images: validated by content, served as cacheable files, not embedded in JSON', async () => {
  const post = (body) => api().post('/api/admin/signs').set(auth(admin.token)).send(body);
  assert.equal((await post({ word: 'fake', image: `data:image/png;base64,${b64('this is not a png at all, just text')}` })).status, 422);
  assert.equal((await post({ word: 'evil', image: `data:image/svg+xml;base64,${b64('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')}` })).status, 422);
  assert.equal((await post({ word: 'evil2', image: `data:image/svg+xml;base64,${b64('<svg xmlns="http://www.w3.org/2000/svg" onload="x()"></svg>')}` })).status, 422);
  assert.equal((await post({ word: 'html', image: `data:text/html;base64,${b64('<h1>x</h1>')}` })).status, 422);

  const good = await post({ word: 'Thank  You', aliases: 'thanks, shukriya', image: PNG });
  assert.equal(good.status, 201, JSON.stringify(good.body));
  assert.equal(good.body.data.sign.word, 'thank you');
  assert.equal('image' in good.body.data.sign, false);
  assert.equal((await post({ word: 'circle', image: `data:image/svg+xml;base64,${b64('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><circle cx="5" cy="5" r="4"/></svg>')}` })).status, 201);
  assert.equal((await post({ word: 'thank you', image: PNG })).status, 409);
  assert.equal((await api().post('/api/admin/signs').set(auth(teacher.token)).send({ word: 'nope', image: PNG })).status, 403);

  const dict = await api().get('/api/signs');
  assert.equal(dict.status, 200);
  assert.match(dict.headers['cache-control'], /public, max-age=300/);
  const entry = dict.body.data.find((s) => s.word === 'thank you');
  assert.ok(entry.imagePath.startsWith('/signs/'));
  assert.equal(JSON.stringify(dict.body).includes('base64'), false);

  const img = await api().get(`/api${entry.imagePath}`);
  assert.equal(img.status, 200);
  assert.equal(img.headers['content-type'], 'image/png');
  assert.match(img.headers['cache-control'], /immutable/);
  assert.equal(img.headers['cross-origin-resource-policy'], 'cross-origin');
  assert.equal((await api().get(`/api${entry.imagePath}`).set('If-None-Match', img.headers.etag)).status, 304);
  const svgEntry = dict.body.data.find((s) => s.word === 'circle');
  assert.match((await api().get(`/api${svgEntry.imagePath}`)).headers['content-security-policy'], /sandbox/);

  const adminList = await api().get('/api/admin/signs?sortBy=word&order=desc&limit=5').set(auth(admin.token));
  assert.equal(adminList.status, 200);
  assert.ok(adminList.body.data[0].word >= adminList.body.data[1].word);
  assert.ok(Array.isArray(adminList.body.categories));
});

test('missing-word reports are public, capped and ignore junk', async () => {
  const res = await api().post('/api/signs/missing').send({ words: ['algorithm', 'thanks', '<script>', 'x', 'compiler'] });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.added, 2);
  const list = await api().get('/api/admin/missing').set(auth(admin.token));
  assert.deepEqual(list.body.data.map((m) => m.word).sort(), ['algorithm', 'compiler']);
});

test('feedback: validation, creation, own list, admin reply', async () => {
  assert.equal((await api().post('/api/feedback').set(auth(student.token)).send({ subject: '', message: 'x' })).status, 422);
  assert.equal((await api().post('/api/feedback').set(auth(student.token)).send({ subject: 'Nice', message: 'Works well', rating: 4 })).status, 201);
  assert.equal((await api().get('/api/feedback/mine').set(auth(student.token))).body.data.length, 1);
  const all = await api().get('/api/admin/feedback?status=open&limit=5').set(auth(admin.token));
  assert.equal(all.body.pagination.totalRecords, 1);
  const upd = await api().patch(`/api/admin/feedback/${all.body.data[0]._id}`).set(auth(admin.token)).send({ status: 'resolved', adminReply: 'Thanks!' });
  assert.equal(upd.body.data.feedback.status, 'resolved');
  assert.equal((await api().patch(`/api/admin/feedback/${all.body.data[0]._id}`).set(auth(admin.token)).send({ status: 'weird' })).status, 422);
});

test('errors use one consistent shape and never leak internals', async () => {
  const nf = await api().get('/api/nope');
  assert.equal(nf.status, 404);
  const badJson = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": ');
  assert.equal(badJson.status, 400);
  assert.equal(JSON.stringify(badJson.body).includes('Unexpected'), false);
  const badId = await api().get('/api/lectures/not-an-id').set(auth(teacher.token));
  assert.equal(badId.status, 422);
  assert.equal((await api().get('/api/lectures/64b7f0f0f0f0f0f0f0f0f0f0').set(auth(teacher.token))).status, 404);
  const big = await api().post('/api/lectures').set(auth(teacher.token)).send({ title: 'x', captions: [{ text: 'a'.repeat(5 * 1024 * 1024) }] });
  assert.equal(big.status, 413);
  for (const r of [nf, badJson, badId, big]) {
    assert.equal(JSON.stringify(r.body).includes('node_modules'), false);
    assert.equal('stack' in r.body, false);
  }
});

test('admin can delete a lecture and a user with all their data; stats and logs work', async () => {
  const lectures = await api().get('/api/admin/lectures?limit=3&sortBy=title&order=asc').set(auth(admin.token));
  assert.ok(lectures.body.data[0].user.email, 'admin sees the owner e-mail');
  assert.equal((await api().delete(`/api/admin/lectures/${lectures.body.data[0]._id}`).set(auth(admin.token))).status, 200);
  assert.equal((await api().delete(`/api/admin/users/${teacher.user._id}`).set(auth(admin.token))).status, 200);
  assert.equal((await api().get('/api/admin/lectures').set(auth(admin.token))).body.pagination.totalRecords, 0);
  const NoteModel = (await import('../src/models/Note.js')).default;
  assert.equal(await NoteModel.countDocuments(), 0, 'notes of deleted lectures are removed');
  const stats = await api().get('/api/admin/stats').set(auth(admin.token));
  assert.equal(stats.body.data.perDay.length, 7);
  const logs = await api().get('/api/admin/logs?limit=5&sortBy=action&order=asc').set(auth(admin.token));
  assert.ok(logs.body.pagination.totalRecords > 5);
});
