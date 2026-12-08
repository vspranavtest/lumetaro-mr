import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  createEmptyProfile,
  loadTeacherProfileOnce,
  saveTeacherProfileExplicit,
  signOutUser,
} from './lib/firebase';
import type { MonthlyReturnData, SchoolProfile } from './types/mr';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { FormWizardPage } from './pages/FormWizardPage';
import { PreviewAndPrintPage } from './pages/PreviewAndPrintPage';

type Screen = 'dashboard' | 'wizard' | 'preview';

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<SchoolProfile>(createEmptyProfile());
  const [screen, setScreen] = useState<Screen>('dashboard');
  const [activeMR, setActiveMR] = useState<MonthlyReturnData | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const loaded = await loadTeacherProfileOnce(firebaseUser.uid);
          setProfile(loaded);
        } catch {
          setProfile(createEmptyProfile());
        }
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-softblue text-sm font-medium text-navy">
        Loading Lumetaro...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onSuccess={() => setScreen('dashboard')} />;
  }

  const handleSaveProfile = async (updated: SchoolProfile) => {
    const saved = await saveTeacherProfileExplicit(user.uid, updated);
    setProfile(saved);
  };

  const handleSignOut = async () => {
    await signOutUser();
    setScreen('dashboard');
    setActiveMR(null);
  };

  if (screen === 'wizard' && activeMR) {
    return (
      <FormWizardPage
        initialData={activeMR}
        onBackToDashboard={() => setScreen('dashboard')}
        onPreview={(updated) => {
          setActiveMR(updated);
          setScreen('preview');
        }}
      />
    );
  }

  if (screen === 'preview' && activeMR) {
    return (
      <PreviewAndPrintPage
        data={activeMR}
        onBackToEdit={() => setScreen('wizard')}
        onSavedToDrive={(updated) => setActiveMR(updated)}
      />
    );
  }

  return (
    <DashboardPage
      user={user}
      profile={profile}
      onSaveProfile={handleSaveProfile}
      onOpenWizard={(data) => {
        setActiveMR(data);
        setScreen('wizard');
      }}
      onSignOut={handleSignOut}
    />
  );
};

export default App;
