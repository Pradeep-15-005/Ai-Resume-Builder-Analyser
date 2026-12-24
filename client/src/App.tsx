import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './hooks/useToast';
import { AppLayout } from './layouts/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { BuilderPage } from './pages/BuilderPage';
import { AnalyzerPage } from './pages/AnalyzerPage';
import { AtsCheckerPage } from './pages/AtsCheckerPage';
import { JobMatcherPage } from './pages/JobMatcherPage';
import { TemplatesPage } from './pages/TemplatesPage';
import { SavedResumesPage } from './pages/SavedResumesPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/builder" element={<BuilderPage />} />
            <Route path="/builder/:id" element={<BuilderPage />} />
            <Route path="/analyzer" element={<AnalyzerPage />} />
            <Route path="/ats-checker" element={<AtsCheckerPage />} />
            <Route path="/job-matcher" element={<JobMatcherPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/saved" element={<SavedResumesPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
