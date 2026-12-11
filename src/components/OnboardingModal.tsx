import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { Camera, Sparkles } from 'lucide-react';
import type { SchoolProfile } from '../types/mr';
import { compressProfileImage } from '../lib/usageAndTheme';
import { TamilPhoneticInput } from './TamilPhoneticInput';

interface OnboardingModalProps {
  open: boolean;
  user: User;
  initialProfile: SchoolProfile;
  onComplete: (updated: SchoolProfile) => Promise<void>;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  open,
  user,
  initialProfile,
  onComplete,
}) => {
  const [ownerName, setOwnerName] = useState(
    initialProfile.ownerName || user.displayName || ''
  );
  const [ownerDesignation, setOwnerDesignation] = useState(
    initialProfile.ownerDesignation || 'தலைமை ஆசிரியர் / Headmaster'
  );
  const [schoolName, setSchoolName] = useState(initialProfile.schoolName || '');
  const [photoDataUrl, setPhotoDataUrl] = useState(
    initialProfile.ownerPhotoDataUrl || user.photoURL || ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressProfileImage(file);
      setPhotoDataUrl(compressed);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName.trim() || !schoolName.trim()) {
      setError('Please enter your Name and School Name to continue.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onComplete({
        ...initialProfile,
        ownerName: ownerName.trim(),
        ownerDesignation: ownerDesignation.trim() || 'Teacher',
        ownerPhotoDataUrl: photoDataUrl,
        schoolName: schoolName.trim(),
        headmasterName: initialProfile.headmasterName || ownerName.trim(),
        profileCompleted: true,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  const initials = (ownerName || user.displayName || 'T').slice(0, 1).toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-teal">
          <Sparkles className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Welcome to Lumetaro</span>
        </div>
        <h2 className="mt-1 text-xl font-bold text-navy dark:text-white">
          Set Up Your Teacher Profile
        </h2>
        <p className="mt-1 text-xs text-mutedgrey dark:text-slate-400">
          Tell us a few quick details so we can personalize your dashboard and prefill your MR
          forms.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Profile Photo Picker */}
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0">
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt="Profile preview"
                  className="h-16 w-16 rounded-full border-2 border-teal/40 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-teal/30 bg-softblue text-xl font-bold text-teal dark:bg-slate-800">
                  {initials}
                </div>
              )}
              <label
                title="Upload profile photo"
                className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-teal text-white shadow hover:bg-teal/90"
              >
                <Camera className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImagePick}
                  className="hidden"
                />
              </label>
            </div>
            <div>
              <p className="text-xs font-semibold text-navy dark:text-slate-200">
                Profile Photo
              </p>
              <p className="text-[11px] text-mutedgrey dark:text-slate-400">
                Upload a custom photo or keep your Google account picture.
              </p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-mutedgrey dark:text-slate-300">
              Your Name (ஆசிரியர் பெயர்) *
            </label>
            <TamilPhoneticInput
              value={ownerName}
              onChange={setOwnerName}
              defaultTamil={false}
              placeholder="e.g. K. Malarvizhi"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-mutedgrey dark:text-slate-300">
              Designation (பதவி)
            </label>
            <TamilPhoneticInput
              value={ownerDesignation}
              onChange={setOwnerDesignation}
              defaultTamil={false}
              placeholder="e.g. Headmaster / SGT / B.T. Asst"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-mutedgrey dark:text-slate-300">
              School Name (பள்ளியின் பெயர்) *
            </label>
            <TamilPhoneticInput
              value={schoolName}
              onChange={setSchoolName}
              defaultTamil={false}
              placeholder="e.g. Govt Primary School, Keelapavoor"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-teal px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal/90 disabled:opacity-60"
            >
              {saving ? 'Saving Profile...' : 'Save & Continue to Dashboard'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
