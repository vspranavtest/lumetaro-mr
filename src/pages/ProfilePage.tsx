import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Camera,
  Save,
  Sun,
  Moon,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  RefreshCw,
  Keyboard,
  Palette,
} from 'lucide-react';
import type { SchoolProfile, UsageStats } from '../types/mr';
import {
  ACCENT_THEMES,
  compressProfileImage,
  getTamilOskEnabled,
  setTamilOskEnabled,
  useUiLang,
  type AccentColorId,
  type ThemeMode,
} from '../lib/usageAndTheme';
import { ensureDriveAccessToken, getStoredDriveAccessToken } from '../lib/firebase';
import { getOrCreateLumetaroFolder } from '../lib/googleDrive';
import { TamilPhoneticInput } from '../components/TamilPhoneticInput';
import { CommonTypingBar } from '../components/CommonTypingBar';
import { BackgroundIllustrations } from '../components/BackgroundIllustrations';

interface ProfilePageProps {
  user: User;
  profile: SchoolProfile;
  theme: ThemeMode;
  accentColor: AccentColorId;
  usageStats: UsageStats;
  savedMRCount: number;
  onToggleTheme: (next: ThemeMode) => void;
  onSelectAccentColor: (next: AccentColorId) => void;
  onSaveProfile: (updated: SchoolProfile) => Promise<void>;
  onBack: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  profile,
  theme,
  accentColor,
  usageStats,
  savedMRCount,
  onToggleTheme,
  onSelectAccentColor,
  onSaveProfile,
  onBack,
}) => {
  const [uiLang] = useUiLang();
  const [form, setForm] = useState<SchoolProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [driveStatus, setDriveStatus] = useState<'connected' | 'needs_auth' | 'checking'>(
    getStoredDriveAccessToken() ? 'connected' : 'needs_auth'
  );
  const [driveMessage, setDriveMessage] = useState<string>(
    getStoredDriveAccessToken()
      ? uiLang === 'ta'
        ? 'Google Drive இணைப்பு செயல்பாட்டில் உள்ளது (Lumetaro - MR forms).'
        : 'Google Drive session is active (folder: Lumetaro - MR forms).'
      : uiLang === 'ta'
      ? 'Drive இணைப்பு புதுப்பிக்கப்பட வேண்டும். Verify என்பதை அழுத்தவும்.'
      : 'Drive access token expired or not active in this tab. Click Verify to reconnect.'
  );
  const [tamilOskEnabled, setTamilOskState] = useState<boolean>(() => getTamilOskEnabled());

  const handleToggleOsk = (enabled: boolean) => {
    setTamilOskState(enabled);
    setTamilOskEnabled(enabled);
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressProfileImage(file);
      setForm((prev) => ({ ...prev, ownerPhotoDataUrl: compressed }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(null);
    setError(null);
    try {
      await onSaveProfile({
        ...form,
        profileCompleted: true,
      });
      setSavedNotice(
        uiLang === 'ta'
          ? 'சுயவிவரம் வெற்றிகரமாக புதுப்பிக்கப்பட்டது.'
          : 'Profile updated successfully.'
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyDrive = async () => {
    setDriveStatus('checking');
    try {
      await ensureDriveAccessToken();
      await getOrCreateLumetaroFolder();
      setDriveStatus('connected');
      setDriveMessage(
        uiLang === 'ta'
          ? 'இணைக்கப்பட்டது! "Lumetaro - MR forms" கோப்புறை தயாராக உள்ளது.'
          : 'Connected! Folder "Lumetaro - MR forms" is ready in your Google Drive.'
      );
    } catch (err: unknown) {
      setDriveStatus('needs_auth');
      setDriveMessage(
        err instanceof Error ? err.message : 'Could not verify Google Drive connection.'
      );
    }
  };

  const avatarSrc = form.ownerPhotoDataUrl || user.photoURL || '';
  const initials = (form.ownerName || user.displayName || 'T').slice(0, 1).toUpperCase();
  const labelCls = 'mb-1 block text-xs font-semibold text-slate-800 dark:text-slate-200 font-tamil';

  return (
    <div className="relative min-h-screen bg-softblue dark:bg-slate-950">
      <BackgroundIllustrations />

      <header className="relative z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            {uiLang === 'ta' ? 'திரும்பு' : 'Back'}
          </button>
          <span className="text-sm font-bold text-slate-900 font-tamil dark:text-white">
            {uiLang === 'ta' ? 'சுயவிவரம் & அமைப்புகள்' : 'Profile & Settings'}
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-6 px-6 py-7">
        {/* Edit & Update Profile */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <h1 className="text-lg font-bold text-slate-900 font-tamil dark:text-white">
            {uiLang === 'ta' ? 'சுயவிவரத்தைத் திருத்து' : 'Edit Profile'}
          </h1>
          <p className="mt-0.5 text-xs text-slate-700 font-tamil dark:text-slate-400">
            {uiLang === 'ta'
              ? 'உங்கள் பெயர், புகைப்படம், பதவி மற்றும் பள்ளி விவரங்களைப் புதுப்பிக்கவும்.'
              : 'Update your name, photo, designation, and school details.'}
          </p>

          <form onSubmit={handleSave} className="mt-5 space-y-5">
            {savedNotice && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {savedNotice}
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300">
                {error}
              </div>
            )}

            {/* Avatar Row */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative h-20 w-20">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt="Teacher avatar"
                    className="h-20 w-20 rounded-full border-2 border-teal/40 object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-teal/30 bg-softblue text-2xl font-bold text-teal dark:bg-slate-800">
                    {initials}
                  </div>
                )}
                <label
                  title="Change profile photo"
                  className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-teal text-white shadow hover:bg-teal/90"
                >
                  <Camera className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImagePick}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {form.ownerName || user.displayName || 'Teacher'}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-400">{user.email}</p>
                {form.ownerPhotoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, ownerPhotoDataUrl: '' }))}
                    className="text-[11px] font-medium text-teal hover:underline"
                  >
                    {uiLang === 'ta' ? 'Google படத்தைப் பயன்படுத்து' : 'Use default Google photo'}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={labelCls}>பெயர்</label>
                <TamilPhoneticInput
                  value={form.ownerName || ''}
                  onChange={(v) => setForm({ ...form, ownerName: v })}
                />
              </div>
              <div>
                <label className={labelCls}>பதவி</label>
                <TamilPhoneticInput
                  value={form.ownerDesignation || ''}
                  onChange={(v) => setForm({ ...form, ownerDesignation: v })}
                />
              </div>
              <div>
                <label className={labelCls}>பள்ளி ஊர் பெயர்</label>
                <TamilPhoneticInput
                  value={form.schoolName}
                  onChange={(v) => setForm({ ...form, schoolName: v })}
                />
              </div>
              <div>
                <label className={labelCls}>UDISE எண்</label>
                <input
                  type="text"
                  value={form.udiseCode}
                  onChange={(e) => setForm({ ...form, udiseCode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className={labelCls}>ஒன்றியம்</label>
                <TamilPhoneticInput
                  value={form.block}
                  onChange={(v) => setForm({ ...form, block: v })}
                />
              </div>
              <div>
                <label className={labelCls}>மாவட்டம்</label>
                <TamilPhoneticInput
                  value={form.district}
                  onChange={(v) => setForm({ ...form, district: v })}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <CommonTypingBar />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal/90 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving
                  ? uiLang === 'ta'
                    ? 'சேமிக்கிறது...'
                    : 'Saving...'
                  : uiLang === 'ta'
                  ? 'சுயவிவரம் சேமி'
                  : 'Update Profile'}
              </button>
            </div>
          </form>
        </section>

        {/* Settings: Light/Dark + Color Theme + Tamil OSK + Google Drive */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <h2 className="text-base font-bold text-slate-900 font-tamil dark:text-white">
            {uiLang === 'ta' ? 'அமைப்புகள்' : 'Settings'}
          </h2>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {/* Dark / Light Mode */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-softblue text-teal dark:bg-slate-800">
                  {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 font-tamil dark:text-white">
                    {uiLang === 'ta' ? 'தோற்றம் (Light / Dark)' : 'Theme Appearance'}
                  </p>
                  <p className="text-xs text-slate-700 font-tamil dark:text-slate-400">
                    {uiLang === 'ta'
                      ? 'பகல் அல்லது இரவு தோற்றத்தைத் தேர்ந்தெடுக்கவும்.'
                      : 'Switch between Light and Dark mode.'}
                  </p>
                </div>
              </div>

              <div className="inline-flex rounded-xl border border-slate-200 bg-softblue/60 p-1 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => onToggleTheme('light')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    theme === 'light'
                      ? 'bg-white text-navy shadow-sm'
                      : 'text-slate-600 hover:text-navy dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTheme('dark')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    theme === 'dark'
                      ? 'bg-slate-900 text-teal shadow-sm'
                      : 'text-slate-600 hover:text-navy dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  Dark
                </button>
              </div>
            </div>

            {/* Color Theme Option */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-softblue text-teal dark:bg-slate-800">
                  <Palette className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 font-tamil dark:text-white">
                    {uiLang === 'ta' ? 'வண்ணத் தீம்' : 'Color Theme'}
                  </p>
                  <p className="text-xs text-slate-700 font-tamil dark:text-slate-400">
                    {uiLang === 'ta'
                      ? 'விருப்பமான முதன்மை நிறத்தைத் தேர்ந்தெடுக்கவும்.'
                      : 'Pick your preferred accent color across the app.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_THEMES.map((c) => {
                  const selected = accentColor === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectAccentColor(c.id)}
                      title={c.label}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                        selected
                          ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional On-Screen Tamil Keyboard Setting */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-softblue text-teal dark:bg-slate-800">
                  <Keyboard className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 font-tamil dark:text-white">
                    {uiLang === 'ta' ? 'திரை தமிழ் விசைப்பலகை' : 'On-Screen Tamil Keyboard'}
                  </p>
                  <p className="text-xs text-slate-700 font-tamil dark:text-slate-400">
                    {uiLang === 'ta'
                      ? 'தேவைப்பட்டால் கீழே உள்ள பட்டையில் தமிழ் விசைப்பலகை பொத்தானைக் காட்டவும்.'
                      : 'Show a single shared Tamil keypad toggle button in the bottom bar.'}
                  </p>
                </div>
              </div>

              <div className="inline-flex rounded-xl border border-slate-200 bg-softblue/60 p-1 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => handleToggleOsk(false)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    !tamilOskEnabled
                      ? 'bg-white text-navy shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-navy dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Off
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleOsk(true)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    tamilOskEnabled
                      ? 'bg-teal text-white shadow-sm'
                      : 'text-slate-600 hover:text-navy dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  On
                </button>
              </div>
            </div>

            {/* Google Drive Connection Status */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-softblue text-teal dark:bg-slate-800">
                  <HardDrive className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 font-tamil dark:text-white">
                      {uiLang === 'ta' ? 'Google Drive இணைப்பு' : 'Google Drive Connection'}
                    </p>
                    {driveStatus === 'connected' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Connected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        <AlertCircle className="h-3 w-3" />
                        Needs Reconnect
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700 font-tamil dark:text-slate-400">
                    {driveMessage}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleVerifyDrive}
                disabled={driveStatus === 'checking'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${driveStatus === 'checking' ? 'animate-spin' : ''}`}
                />
                {driveStatus === 'checking' ? 'Checking...' : 'Verify / Reconnect'}
              </button>
            </div>
          </div>
        </section>

        {/* Small Usage Report (3 metrics only) */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-teal" />
            <h2 className="text-base font-bold text-slate-900 font-tamil dark:text-white">
              {uiLang === 'ta' ? 'பயன்பாட்டு அறிக்கை' : 'Usage Report'}
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-softblue/50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              <p className="text-2xl font-bold text-teal">{savedMRCount}</p>
              <p className="mt-1 text-xs font-semibold text-slate-900 font-tamil dark:text-slate-200">
                {uiLang === 'ta' ? 'உருவாக்கப்பட்ட அறிக்கைகள்' : 'Reports Made'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-softblue/50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                {profile.teachers.length}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-900 font-tamil dark:text-slate-200">
                {uiLang === 'ta' ? 'சேர்க்கப்பட்ட ஆசிரியர்கள்' : 'Teachers Added'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-softblue/50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {new Date(profile.createdAt || usageStats.firstUsedAt).toLocaleDateString(
                  undefined,
                  { year: 'numeric', month: 'short', day: 'numeric' }
                )}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-900 font-tamil dark:text-slate-200">
                {uiLang === 'ta' ? 'முதலில் பயன்படுத்திய நாள்' : 'First Used On'}
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
