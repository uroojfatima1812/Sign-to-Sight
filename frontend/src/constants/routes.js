// Route paths used by <Route>, <Link> and navigate(). Change a URL here and it changes everywhere.
export const ROUTES = {
  home: '/',
  login: '/login',
  register: '/register',
  live: '/live',
  video: '/video',
  dashboard: '/dashboard',
  shared: '/shared',
  lecture: (id) => `/lectures/${id}`,
  lecturePattern: '/lectures/:id',
  profile: '/profile',
  feedback: '/feedback',
  notes: '/notes',
  classes: '/classes',
  questions: '/questions',
  admin: { root: '/admin', users: '/admin/users', lectures: '/admin/lectures', signs: '/admin/signs', feedback: '/admin/feedback', logs: '/admin/logs' },
};
