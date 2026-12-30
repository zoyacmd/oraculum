import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { StudyTimerProvider } from './context/StudyTimerContext';
import { ToastProvider } from './context/ToastContext';
import { AppShellLayout } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/ToastContainer';
import { OpeningScreen } from './pages/OpeningScreen';
import { OnboardingPage } from './pages/OnboardingPage';
import { SettingsPage } from './pages/SettingsPage';
import { ObservatoryPage } from './pages/ObservatoryPage';
import { ScriptoriumPage } from './pages/ScriptoriumPage';
import { AlmanacPage } from './pages/AlmanacPage';
import { SanctuaryPage } from './pages/SanctuaryPage';
import { AcademyPage } from './pages/AcademyPage';
import { AthenaeumPage } from './pages/AthenaeumPage';
import { TreasuryPage } from './pages/TreasuryPage';
import { GuildPage } from './pages/GuildPage';
import { CompanionWindowPage } from './pages/CompanionWindowPage';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="flex min-h-screen flex-col items-center justify-center p-6 text-center"
          style={{ background: '#0E1326', color: '#E5E9F2' }}
        >
          <h1 className="font-heading text-2xl font-semibold text-[#F0DE8A]">
            A Candle Flickered in Oraculum
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#B8D4E8]">
            Something unexpected happened ({this.state.message || 'Unknown error'}). Your locally
            stored data remains safe.
          </p>
          <button
            type="button"
            onClick={() => window.location.assign('/observatory')}
            className="mt-5 cursor-pointer rounded-lg bg-[#F0DE8A] px-4 py-2 text-sm font-semibold text-[#0E1326]"
          >
            Return to The Observatory
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function RootRedirect() {
  const { profile, settings } = useApp();

  if (!profile?.hasSeenOpening) {
    return <Navigate to="/welcome" replace />;
  }
  if (!profile.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }
  return <Navigate to={settings?.lastVisitedRoute || '/observatory'} replace />;
}

function AppRoutes() {
  const { isReady, initError } = useApp();

  if (!isReady) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-3"
        style={{ background: 'var(--bg-canvas)', color: 'var(--text-secondary)' }}
      >
        <div className="font-display text-lg tracking-[0.22em]" style={{ color: 'var(--accent-primary)' }}>
          ORACULUM
        </div>
        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Lighting the tavern lanterns...
        </div>
      </div>
    );
  }

  if (initError) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center p-6 text-center"
        style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
      >
        <h1 className="font-heading text-2xl font-semibold">Storage Initialisation Issue</h1>
        <p className="mt-2 max-w-md text-sm" style={{ color: 'var(--text-muted)' }}>
          {initError}
        </p>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/welcome" element={<OpeningScreen />} />
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/companion" element={<CompanionWindowPage />} />

      <Route element={<AppShellLayout />}>
        <Route path="/observatory" element={<ObservatoryPage />} />
        <Route path="/scriptorium" element={<ScriptoriumPage />} />
        <Route path="/almanac" element={<AlmanacPage />} />
        <Route path="/sanctuary" element={<SanctuaryPage />} />
        <Route path="/academy" element={<AcademyPage />} />
        <Route path="/athenaeum" element={<AthenaeumPage />} />
        <Route path="/treasury" element={<TreasuryPage />} />
        <Route path="/guild" element={<GuildPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <AppErrorBoundary>
      <ToastProvider>
        <AppProvider>
          <StudyTimerProvider>
            <BrowserRouter>
              <AppRoutes />
              <ToastContainer />
            </BrowserRouter>
          </StudyTimerProvider>
        </AppProvider>
      </ToastProvider>
    </AppErrorBoundary>
  );
}

export default App;
