import React, { useEffect, useState, useCallback } from 'react';
import type { User } from 'firebase/auth';
import {
  FilePlus2,
  Users,
  Sparkles,
  HelpCircle,
  LogOut,
  Download,
  Pencil,
  RefreshCw,
  HardDrive,
  Laptop,
} from 'lucide-react';
import type { MonthlyReturnData, SavedMRPair, SchoolProfile } from '../types/mr';
import {
  downloadDrivePdfBlob,
  fetchEditableMRFromDrive,
  listSavedMRFiles,
} from '../lib/googleDrive';
import { getLocalDraft } from '../lib/db';
import { createNewMRFromProfile, createSampleMRData } from '../data/mrDefaults';
import { TeacherDetailsModal } from '../components/TeacherDetailsModal';
import { HelpGuideModal } from '../components/HelpGuideModal';

interface DashboardPageProps {
  user: User;
  profile: SchoolProfile;
  onSaveProfile: (updated: SchoolProfile) => Promise<void>;
  onOpenWizard: (data: MonthlyReturnData) => void;
  onSignOut: () => Promise<void>;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  profile,
  onSaveProfile,
  onOpenWizard,
  onSignOut,
}) => {
  const [savedReturns, setSavedReturns] = useState<SavedMRPair[]>([]);
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [hasLocalDraft, setHasLocalDraft] = useState(false);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [loadingFileId, setLoadingFileId] = useState<string | null>(null);

  const loadDriveHistory = useCallback(async () => {
    setLoadingDrive(true);
    setDriveError(null);
    try {
      const items = await listSavedMRFiles();
      setSavedReturns(items);
    } catch (err: unknown) {
      setDriveError(
        err instanceof Error
          ? err.message
          : 'Could not load Google Drive folder. Click Refresh to reconnect.'
      );
    } finally {
      setLoadingDrive(false);
    }
  }, []);

  useEffect(() => {
    getLocalDraft().then((draft) => setHasLocalDraft(Boolean(draft)));
    loadDriveHistory();
  }, [loadDriveHistory]);

  const handleCreateNewMR = async () => {
    const existingDraft = await getLocalDraft();
    if (existingDraft && !existingDraft.isSample) {
      onOpenWizard(existingDraft);
      return;
    }
    onOpenWizard(createNewMRFromProfile(profile));
  };

  const handleTrySample = () => {
    onOpenWizard(createSampleMRData());
  };

  const handleEditFromDrive = async (item: SavedMRPair) => {
    if (!item.jsonFileId) return;
    setLoadingFileId(item.jsonFileId);
    try {
      const data = await fetchEditableMRFromDrive(item.jsonFileId);
      onOpenWizard(data);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to load editable MR from Drive.');
    } finally {
      setLoadingFileId(null);
    }
  };

  const handleDownloadPdf = async (item: SavedMRPair) => {
    if (!item.pdfFileId) return;
    setLoadingFileId(item.pdfFileId);
    try {
      await downloadDrivePdfBlob(
        item.pdfFileId,
        item.pdfFileName || `MR_${item.month}_${item.year}.pdf`
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to download PDF from Drive.');
    } finally {
      setLoadingFileId(null);
    }
  };

  return (
    <div className="min-h-screen bg-softblue">
      {/* Top Header */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-softblue">
              <svg className="h-5 w-5" viewBox="0 0 48 48" fill="none">
                <path
                  d="M8 12C8 10.3431 9.34315 9 11 9H21C22.6569 9 24 10.3431 24 12V37C24 35.3431 22.6569 34 21 34H11C9.34315 34 8 35.3431 8 37V12Z"
                  stroke="#287B83"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <path
                  d="M40 12C40 10.3431 38.6569 9 37 9H27C25.3431 9 24 10.3431 24 12V37C24 35.3431 25.3431 34 27 34H37C38.6569 34 40 35.3431 40 37V12Z"
                  stroke="#287B83"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="text-lg font-bold text-navy">Lumetaro</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal/25 bg-softblue px-3 py-1 text-xs font-medium text-teal">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Local Drafts Active
            </span>

            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-slate-50 font-tamil"
            >
              <HelpCircle className="h-4 w-4 text-teal" />
              உதவி / Help Guide
            </button>

            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Teacher'}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-teal text-xs font-bold text-white">
                  {(user.displayName || 'T')[0]}
                </div>
              )}
              <span className="text-xs font-medium text-navy">
                {user.displayName || user.email}
              </span>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-mutedgrey hover:bg-slate-100 hover:text-navy"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-6 space-y-6">
        {/* Single-Device Instruction Strip */}
        <div className="flex items-center gap-2.5 rounded-xl border border-teal/20 bg-white/80 px-4 py-2.5 text-xs text-navy shadow-sm">
          <Laptop className="h-4 w-4 shrink-0 text-teal" />
          <span>
            Complete and print your forms on this same device for seamless offline access.
            {profile.schoolName ? (
              <strong className="ml-2 font-tamil text-teal">
                ({profile.schoolName} — UDISE: {profile.udiseCode || 'Not set'})
              </strong>
            ) : null}
          </span>
        </div>

        {/* Action Tiles Row */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Tile 1: Create New MR */}
          <button
            type="button"
            onClick={handleCreateNewMR}
            className="group flex flex-col items-start rounded-2xl border border-teal/20 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal hover:shadow-md"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal text-white shadow-sm">
              <FilePlus2 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-navy font-tamil">
              + புதிய மாதாந்திர அறிக்கை / Create New MR
            </h2>
            <p className="mt-1 text-xs text-mutedgrey">
              {hasLocalDraft
                ? 'Resume your unsaved local draft or start a new Monthly Return.'
                : 'Start a fresh MR form prefilled with your saved school & teacher details.'}
            </p>
          </button>

          {/* Tile 2: Add & Manage Teachers Details */}
          <button
            type="button"
            onClick={() => setShowTeacherModal(true)}
            className="group flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal hover:shadow-md"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-softblue text-teal">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-navy font-tamil">
              ஆசிரியர் விவரங்கள் / Manage Teachers &amp; School Details
            </h2>
            <p className="mt-1 text-xs text-mutedgrey">
              Save fixed school info &amp; {profile.teachers.length} teacher(s) once for automatic
              prefill.
            </p>
          </button>

          {/* Tile 3: Try Sample Form */}
          <button
            type="button"
            onClick={handleTrySample}
            className="group flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal hover:shadow-md"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-softblue text-teal">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-navy font-tamil">
              மாதிரிப் படிவம் / Sample Demo
            </h2>
            <p className="mt-1 text-xs text-mutedgrey">
              Test Tamil phonetic typing and preview the 4-Page Legal layout safely.
            </p>
          </button>
        </div>

        {/* Previously Saved MR Returns Section (Google Drive) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <HardDrive className="h-5 w-5 text-teal" />
              <div>
                <h3 className="text-base font-bold text-navy">
                  Previously Saved MR Returns
                </h3>
                <p className="text-xs text-mutedgrey">
                  Loaded directly from your Google Drive folder{' '}
                  <code className="rounded bg-softblue px-1.5 py-0.5 text-[11px] font-semibold text-navy">
                    Lumetaro - MR forms
                  </code>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadDriveHistory}
              disabled={loadingDrive}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingDrive ? 'animate-spin' : ''}`} />
              {loadingDrive ? 'Syncing...' : 'Refresh from Drive'}
            </button>
          </div>

          {driveError && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
              {driveError}
            </div>
          )}

          {!loadingDrive && savedReturns.length === 0 && !driveError ? (
            <div className="py-10 text-center text-sm text-mutedgrey">
              No saved MR returns found in <strong>Lumetaro - MR forms</strong> yet. Create your
              first Monthly Return above!
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-mutedgrey">
                    <th className="py-3 pr-4">Return Period</th>
                    <th className="py-3 pr-4">Last Saved Date</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {savedReturns.map((item) => (
                    <tr key={item.key} className="hover:bg-softblue/40">
                      <td className="py-3.5 pr-4 font-semibold text-navy">
                        {item.month} {item.year}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-mutedgrey">
                        {new Date(item.modifiedTime).toLocaleString()}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {item.pdfFileId && (
                            <button
                              type="button"
                              onClick={() => handleDownloadPdf(item)}
                              disabled={loadingFileId === item.pdfFileId}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-teal/30 bg-softblue px-3 py-1.5 text-xs font-semibold text-teal hover:bg-teal hover:text-white transition disabled:opacity-50"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Download PDF
                            </button>
                          )}
                          {item.jsonFileId && (
                            <button
                              type="button"
                              onClick={() => handleEditFromDrive(item)}
                              disabled={loadingFileId === item.jsonFileId}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-slate-50 transition disabled:opacity-50"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit MR
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <TeacherDetailsModal
        open={showTeacherModal}
        initialProfile={profile}
        onClose={() => setShowTeacherModal(false)}
        onSave={onSaveProfile}
      />

      <HelpGuideModal open={showHelpModal} onClose={() => setShowHelpModal(false)} />
    </div>
  );
};
