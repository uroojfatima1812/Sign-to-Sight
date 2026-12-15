import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import OfflineBanner from './components/OfflineBanner';
import ErrorBoundary from './components/ErrorBoundary';
import Spinner from './components/Spinner';
import { useAuth } from './context/AuthContext';
import { useLang } from './context/LangContext';
import { ROUTES } from './constants/routes.js';
import { ROLES } from './constants/roles.js';
import { STORAGE_KEYS, safeStorage } from './constants/storageKeys.js';

// Route-based code splitting (manual 6.1): every page is its own chunk, downloaded only when it is opened.
// The heavy speech-model code in the captioning pages therefore never loads for visitors who do not use it.
const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const LiveCaptions = lazy(() => import('./pages/LiveCaptions'));
const VideoCaptions = lazy(() => import('./pages/VideoCaptions'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const SharedLectures = lazy(() => import('./pages/SharedLectures'));
const LectureDetail = lazy(() => import('./pages/LectureDetail'));
const Profile = lazy(() => import('./pages/Profile'));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const Classes = lazy(() => import('./pages/Classes'));
const Questions = lazy(() => import('./pages/Questions'));
const Notes = lazy(() => import('./pages/Notes'));
const Feedback = lazy(() => import('./pages/Feedback'));
const NotFound = lazy(() => import('./pages/NotFound'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminLectures = lazy(() => import('./pages/admin/AdminLectures'));
const AdminSigns = lazy(() => import('./pages/admin/AdminSigns'));
const AdminFeedback = lazy(() => import('./pages/admin/AdminFeedback'));
const AdminLogs = lazy(() => import('./pages/admin/AdminLogs'));

const THEME_COLOR = { guest: '#070b16', student: '#060e1f', teacher: '#05140f', admin: '#14070d' };
const TEACHING_ROLES = [ROLES.TEACHER, ROLES.ADMIN];

export default function App() {
  const { user, loading } = useAuth();
  const { t } = useLang();
  const guard = (el, roles, feature) => <ProtectedRoute roles={roles} feature={feature}>{el}</ProtectedRoute>;

  // Role themes: <html data-role="student|teacher|admin|guest"> switches the CSS colour variables
  useEffect(() => {
    if (loading) return;
    const role = user?.role || 'guest';
    document.documentElement.dataset.role = role;
    safeStorage.set(STORAGE_KEYS.role, role);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[role]);
  }, [user, loading]);

  return (
    <>
      <a href="#main" className="skip-link">{t('nav.skip')}</a>
      <OfflineBanner />
      <Navbar />
      <main id="main">
        <ErrorBoundary>
          <Suspense fallback={<Spinner />}>
            <Routes>
              <Route path={ROUTES.home} element={<Home />} />
              <Route path={ROUTES.login} element={<Login />} />
              <Route path={ROUTES.register} element={<Register />} />
              {/* Live captioning: teachers and admins only (students get a clear "access restricted" page) */}
              <Route path={ROUTES.live} element={guard(<LiveCaptions />, TEACHING_ROLES, 'denied.live')} />
              <Route path={ROUTES.video} element={guard(<VideoCaptions />, TEACHING_ROLES, 'denied.video')} />

              {/* Students do not record: their home is a reading dashboard instead of "my lectures" */}
              <Route path={ROUTES.dashboard} element={guard(user?.role === ROLES.STUDENT ? <StudentDashboard /> : <Dashboard />)} />
              <Route path={ROUTES.shared} element={guard(<SharedLectures />)} />
              <Route path={ROUTES.lecturePattern} element={guard(<LectureDetail />)} />
              <Route path={ROUTES.profile} element={guard(<Profile />)} />
              <Route path={ROUTES.notes} element={guard(<Notes />)} />
              <Route path={ROUTES.classes} element={guard(<Classes />)} />
              <Route path={ROUTES.questions} element={guard(<Questions />)} />
              <Route path={ROUTES.feedback} element={guard(<Feedback />)} />

              <Route path={ROUTES.admin.root} element={guard(<AdminLayout />, [ROLES.ADMIN], 'denied.admin')}>
                <Route index element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="lectures" element={<AdminLectures />} />
                <Route path="signs" element={<AdminSigns />} />
                <Route path="feedback" element={<AdminFeedback />} />
                <Route path="logs" element={<AdminLogs />} />
              </Route>

              <Route path="/home" element={<Navigate to={ROUTES.home} replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <footer className="sts-footer">
        <div className="container">{t('footer.text')}</div>
      </footer>
    </>
  );
}
