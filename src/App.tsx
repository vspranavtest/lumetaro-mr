import React, { useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  createEmptyProfile,
  isAdminEmail,
  loadTeacherProfileOnce,
  saveTeacherProfileExplicit,
  signOutUser,
  syncProfileReportCount,
} from './lib/firebase';
import { listSavedMRFiles } from './lib/googleDrive';
import { getLocalDraft, saveLocalDraft, saveLocalProfile } from './lib/db';
import {
  applyAccentColor,
  applyTheme,
  getInitialAccentColor,
  getInitialTheme,
  getOrInitFirstUsedAt,
  type AccentColorId,
  type ThemeMode,
} from './lib/usageAndTheme';
import type { MonthlyReturnData, SavedMRPair, SchoolProfile, UsageStats } from './types/mr';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { FormWizardPage } from './pages/FormWizardPage';
import { PreviewAndPrintPage } from './pages/PreviewAndPrintPage';
import { AdminPortalPage } from './pages/AdminPortalPage';
import { OnboardingModal } from './components/OnboardingModal';

type Screen = 'admin' | 'dashboard' | 'profile' | 'wizard' | 'preview';

const NAV_SESSION_KEY = 'lumetaro_nav_state';

function buildHash(screen: Screen, wizardStep: number): string {
  if (screen === 'wizard') return `#wizard/${wizardStep}`;
  return `#${screen}`;
}

function parseHash(hash: string): { screen?: Screen; wizardStep?: number } {
  const clean = hash.replace(/^#/, '');
  if (clean.startsWith('wizard/')) {
    const stepNum = Number(clean.split('/')[1]);
    return {
      screen: 'wizard',
      wizardStep: stepNum >= 1 && stepNum <= 3 ? stepNum : 1,
    };
  }
  if (
    clean === 'admin' ||
    clean === 'dashboard' ||
    clean === 'profile' ||
    clean === 'wizard' ||
    clean === 'preview'
  ) {
    return { screen: clean };
  }
  return {};
}

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<SchoolProfile>(createEmptyProfile());
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [screen, setScreen] = useState<Screen>('dashboard');
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [returnScreen, setReturnScreen] = useState<'admin' | 'dashboard'>('dashboard');
  const [activeMR, setActiveMR] = useState<MonthlyReturnData | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [accentColor, setAccentColor] = useState<AccentColorId>(() => getInitialAccentColor());
  const [usageStats, setUsageStats] = useState<UsageStats>({
    firstUsedAt: new Date().toISOString(),
  });
  const [savedReturns, setSavedReturns] = useState<SavedMRPair[]>([]);
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  const activeMRRef = useRef<MonthlyReturnData | null>(null);
  activeMRRef.current = activeMR;

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    applyAccentColor(accentColor);
  }, [accentColor]);

  // Persist current route/step in sessionStorage & push browser history so trackpad Back/Forward stays inside the app
  const navigateTo = useCallback(
    (nextScreen: Screen, nextStep = wizardStep, replace = false) => {
      setScreen(nextScreen);
      setWizardStep(nextStep);
      sessionStorage.setItem(
        NAV_SESSION_KEY,
        JSON.stringify({ screen: nextScreen, wizardStep: nextStep })
      );
      const targetHash = buildHash(nextScreen, nextStep);
      if (window.location.hash !== targetHash) {
        if (replace) {
          window.history.replaceState({ screen: nextScreen, wizardStep: nextStep }, '', targetHash);
        } else {
          window.history.pushState({ screen: nextScreen, wizardStep: nextStep }, '', targetHash);
        }
      }
    },
    [wizardStep]
  );

  // Handle browser Back / Forward (popstate) and automatically restore draft from IndexedDB if needed
  useEffect(() => {
    const handlePopState = async () => {
      const parsed = parseHash(window.location.hash);
      if (!parsed.screen) return;

      if ((parsed.screen === 'wizard' || parsed.screen === 'preview') && !activeMRRef.current) {
        const draft = await getLocalDraft();
        if (draft && draft.podhu && draft.kudikanakku && draft.studentAttendance) {
          setActiveMR(draft);
        } else {
          setScreen('dashboard');
          return;
        }
      }

      setScreen(parsed.screen);
      if (parsed.wizardStep) setWizardStep(parsed.wizardStep);
      sessionStorage.setItem(
        NAV_SESSION_KEY,
        JSON.stringify({
          screen: parsed.screen,
          wizardStep: parsed.wizardStep || 1,
        })
      );
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleToggleTheme = (next: ThemeMode) => {
    setTheme(next);
    applyTheme(next);
  };

  const handleSelectAccentColor = (next: AccentColorId) => {
    setAccentColor(next);
    applyAccentColor(next);
  };

  const refreshDriveHistory = useCallback(async (): Promise<SavedMRPair[]> => {
    setLoadingDrive(true);
    setDriveError(null);
    try {
      const items = await listSavedMRFiles();
      setSavedReturns(items);
      return items;
    } catch (err: unknown) {
      setDriveError(
        err instanceof Error
          ? err.message
          : 'Could not load Google Drive folder. Click Refresh to reconnect.'
      );
      return [];
    } finally {
      setLoadingDrive(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const adminUser = isAdminEmail(firebaseUser.email);
        const defaultScreen: Screen = adminUser ? 'admin' : 'dashboard';
        setReturnScreen(adminUser ? 'admin' : 'dashboard');
        setUsageStats(getOrInitFirstUsedAt(firebaseUser.uid));

        // Restore last position from URL hash or sessionStorage (so refresh/trackpad bounce resumes where stopped)
        let restoredScreen: Screen = defaultScreen;
        let restoredStep = 1;
        const hashParsed = parseHash(window.location.hash);
        if (hashParsed.screen) {
          restoredScreen = hashParsed.screen;
          if (hashParsed.wizardStep) restoredStep = hashParsed.wizardStep;
        } else {
          try {
            const rawNav = sessionStorage.getItem(NAV_SESSION_KEY);
            if (rawNav) {
              const savedNav = JSON.parse(rawNav) as { screen?: Screen; wizardStep?: number };
              if (savedNav.screen) restoredScreen = savedNav.screen;
              if (savedNav.wizardStep) restoredStep = savedNav.wizardStep;
            }
          } catch {
            // ignore
          }
        }

        if (restoredScreen === 'admin' && !adminUser) {
          restoredScreen = 'dashboard';
        }

        if (restoredScreen === 'wizard' || restoredScreen === 'preview') {
          const draft = await getLocalDraft();
          if (draft && draft.podhu && draft.kudikanakku && draft.studentAttendance) {
            setActiveMR(draft);
          } else {
            restoredScreen = defaultScreen;
          }
        }

        setScreen(restoredScreen);
        setWizardStep(restoredStep);
        window.history.replaceState(
          { screen: restoredScreen, wizardStep: restoredStep },
          '',
          buildHash(restoredScreen, restoredStep)
        );

        try {
          const loaded = await loadTeacherProfileOnce(firebaseUser.uid);
          setProfile(loaded);
          const completed =
            Boolean(loaded.profileCompleted) ||
            Boolean(loaded.ownerName && loaded.schoolName);
          setNeedsOnboarding(!adminUser && !completed);
        } catch {
          const empty = createEmptyProfile();
          setProfile(empty);
          setNeedsOnboarding(!adminUser);
        }
        if (!adminUser) {
          refreshDriveHistory();
        }
      } else {
        setSavedReturns([]);
        setNeedsOnboarding(false);
        setScreen('dashboard');
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [refreshDriveHistory]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-softblue text-sm font-medium text-navy dark:bg-slate-950 dark:text-slate-200">
        Loading Lumetaro...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onSuccess={() => {}} />;
  }

  const isAdmin = isAdminEmail(user.email);

  const handleSaveProfile = async (updated: SchoolProfile) => {
    const enriched: SchoolProfile = {
      ...updated,
      ownerEmail: updated.ownerEmail || user.email || '',
      createdAt: updated.createdAt || usageStats.firstUsedAt || new Date().toISOString(),
    };
    const saved = await saveTeacherProfileExplicit(user.uid, enriched);
    setProfile(saved);
    setNeedsOnboarding(false);
  };

  const handleSignOut = async () => {
    sessionStorage.removeItem(NAV_SESSION_KEY);
    await signOutUser();
    setScreen('dashboard');
    setActiveMR(null);
  };

  const handleOpenWizard = (data: MonthlyReturnData) => {
    saveLocalDraft(data).catch(() => {});
    setActiveMR(data);
    navigateTo('wizard', 1);
  };

  if (isAdmin && screen === 'admin') {
    return (
      <AdminPortalPage
        user={user}
        profile={profile}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenProfile={() => {
          setReturnScreen('admin');
          navigateTo('profile');
        }}
        onSwitchToTeacherView={() => {
          navigateTo('dashboard');
          refreshDriveHistory();
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  if (screen === 'profile') {
    return (
      <ProfilePage
        user={user}
        profile={profile}
        theme={theme}
        accentColor={accentColor}
        usageStats={usageStats}
        savedMRCount={savedReturns.length}
        onToggleTheme={handleToggleTheme}
        onSelectAccentColor={handleSelectAccentColor}
        onSaveProfile={handleSaveProfile}
        onBack={() => navigateTo(returnScreen)}
      />
    );
  }

  if (screen === 'wizard' && activeMR) {
    return (
      <FormWizardPage
        initialData={activeMR}
        step={wizardStep}
        onStepChange={(nextStep) => navigateTo('wizard', nextStep)}
        onBackToDashboard={() => navigateTo('dashboard')}
        onPreview={(updated) => {
          saveLocalDraft(updated).catch(() => {});
          setActiveMR(updated);
          navigateTo('preview', wizardStep);
        }}
      />
    );
  }

  if (screen === 'preview' && activeMR) {
    return (
      <PreviewAndPrintPage
        data={activeMR}
        onBackToEdit={() => navigateTo('wizard', wizardStep)}
        onGoToDashboard={() => navigateTo('dashboard')}
        onSavedToDrive={async (updated) => {
          setActiveMR(updated);
          const items = await refreshDriveHistory();
          const periodLabel = `${updated.month} ${updated.year}`;
          syncProfileReportCount(user.uid, items.length, periodLabel).catch(() => {});
          setProfile((prev) => {
            const nextProfile: SchoolProfile = {
              ...prev,
              reportsSavedCount: items.length,
              lastReportPeriod: periodLabel,
              lastPodhuDefaults: updated.podhu,
              lastKudikanakkuDefaults: updated.kudikanakku,
            };
            saveLocalProfile(user.uid, nextProfile).catch(() => {});
            return nextProfile;
          });
        }}
      />
    );
  }

  return (
    <>
      <DashboardPage
        user={user}
        profile={profile}
        theme={theme}
        savedReturns={savedReturns}
        loadingDrive={loadingDrive}
        driveError={driveError}
        isAdmin={isAdmin}
        onOpenAdmin={() => navigateTo('admin')}
        onRefreshDrive={refreshDriveHistory}
        onToggleTheme={handleToggleTheme}
        onSaveProfile={handleSaveProfile}
        onOpenWizard={handleOpenWizard}
        onOpenProfile={() => {
          setReturnScreen('dashboard');
          navigateTo('profile');
        }}
        onSignOut={handleSignOut}
      />

      <OnboardingModal
        open={needsOnboarding}
        user={user}
        initialProfile={profile}
        onComplete={handleSaveProfile}
      />
    </>
  );
};

export default App;
