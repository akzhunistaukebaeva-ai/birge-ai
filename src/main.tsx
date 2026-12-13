import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import './index.css';
import { AuthProvider, ToastProvider, useAuth } from './lib/app';
import { Layout } from './components/Layout';
import { PageSkeleton } from './components/ui';
import { DEMO_MODE } from './lib/api';
import Login from './pages/Login';
import { SoundManager } from './lib/sound';

SoundManager.install();

const Dashboard = lazy(() => import('./pages/Dashboard'));
const MyClass = lazy(() => import('./pages/MyClass'));
const Students = lazy(() => import('./pages/Students'));
const StudentProfile = lazy(() => import('./pages/StudentProfile'));
const Lessons = lazy(() => import('./pages/Lessons'));
const LessonPlayer = lazy(() => import('./pages/LessonPlayer'));
const Generator = lazy(() => import('./pages/Generator'));
const Cartoons = lazy(() => import('./pages/Cartoons'));
const Games = lazy(() => import('./pages/Games'));
const IndependentWork = lazy(() => import('./pages/IndependentWork'));
const Feedback = lazy(() => import('./pages/Feedback'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Settings = lazy(() => import('./pages/Settings'));
const Videos = lazy(() => import('./pages/Videos'));
const LessonWizard = lazy(() => import('./pages/LessonWizard'));

function Protected() {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="min-h-screen grid place-items-center bg-page"><div className="w-10 h-10 rounded-full border-[3px] border-brand-100 border-t-brand animate-spin" /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  return (
    <Layout>
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/class" element={<MyClass />} />
          <Route path="/students" element={<Students />} />
          <Route path="/students/:id" element={<StudentProfile />} />
          <Route path="/lessons" element={<Lessons />} />
          <Route path="/lessons/new" element={<LessonWizard />} />
          <Route path="/lessons/:id/edit" element={<LessonWizard />} />
          <Route path="/lessons/:id/run" element={<LessonPlayer />} />
          <Route path="/videos" element={<Videos />} />
          <Route path="/generator" element={<Generator />} />
          <Route path="/cartoons" element={<Cartoons />} />
          <Route path="/games" element={<Games />} />
          <Route path="/games/:gameId" element={<Games />} />
          <Route path="/work" element={<IndependentWork />} />
          <Route path="/feedback" element={<Feedback />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

const Router = DEMO_MODE ? HashRouter : BrowserRouter;
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Router>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/*" element={<Protected />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </Router>
  </React.StrictMode>,
);
