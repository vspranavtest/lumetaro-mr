import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ShieldCheck,
  Users,
  FileCheck2,
  School,
  UserCheck,
  Search,
  Download,
  RefreshCw,
  LogOut,
  Sun,
  Moon,
  Flame,
  GitBranch,
  ExternalLink,
  ArrowRightLeft,
  CheckCircle2,
  MapPin,
  User as UserIcon,
  UserX,
  RotateCcw,
  X,
  ChevronRight,
} from 'lucide-react';
import type { AdminTeacherRecord, SchoolProfile } from '../types/mr';
import {
  fetchAllTeachersForAdmin,
  getFirebaseRuntimeInfo,
  loadAdminHiddenTeachers,
  saveAdminHiddenTeachers,
} from '../lib/firebase';
import type { ThemeMode } from '../lib/usageAndTheme';
import { BackgroundIllustrations } from '../components/BackgroundIllustrations';

interface AdminPortalPageProps {
  user: User;
  profile: SchoolProfile;
  theme: ThemeMode;
  onToggleTheme: (next: ThemeMode) => void;
  onOpenProfile: () => void;
  onSwitchToTeacherView: () => void;
  onSignOut: () => Promise<void>;
}

interface GitHubRunInfo {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  html_url: string;
  head_sha: string;
}

interface GitHubRepoInfo {
  full_name: string;
  pushed_at: string;
  html_url: string;
}

interface DrilldownModalState {
  title: string;
  subtitle: string;
  schools: AdminTeacherRecord[];
}

export const AdminPortalPage: React.FC<AdminPortalPageProps> = ({
  user,
  profile,
  theme,
  onToggleTheme,
  onOpenProfile,
  onSwitchToTeacherView,
  onSignOut,
}) => {
  const [records, setRecords] = useState<AdminTeacherRecord[]>([]);
  const [hiddenMap, setHiddenMap] = useState<Record<string, string>>({});
  const [showHidden, setShowHidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [firestoreLatencyMs, setFirestoreLatencyMs] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [drilldown, setDrilldown] = useState<DrilldownModalState | null>(null);

  const githubRepo = (import.meta.env.VITE_GITHUB_REPO || 'vspranavtest/lumetaro-mr').trim();
  const [repoInfo, setRepoInfo] = useState<GitHubRepoInfo | null>(null);
  const [ghRuns, setGhRuns] = useState<GitHubRunInfo[]>([]);

  const fbInfo = useMemo(() => getFirebaseRuntimeInfo(), []);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, hidden] = await Promise.all([
        fetchAllTeachersForAdmin(),
        loadAdminHiddenTeachers(),
      ]);
      setRecords(res.records);
      setFirestoreLatencyMs(res.latencyMs);
      setHiddenMap(hidden);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read all teacher records. Make sure firestore.rules allows your admin email.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadGitHubStatus = useCallback(async () => {
    if (!githubRepo) return;
    try {
      const [repoRes, runsRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${githubRepo}`),
        fetch(`https://api.github.com/repos/${githubRepo}/actions/runs?per_page=1`),
      ]);
      if (repoRes.ok) {
        setRepoInfo((await repoRes.json()) as GitHubRepoInfo);
      }
      if (runsRes.ok) {
        const runsJson = (await runsRes.json()) as { workflow_runs?: GitHubRunInfo[] };
        setGhRuns(runsJson.workflow_runs || []);
      }
    } catch {
      // ignore offline
    }
  }, [githubRepo]);

  useEffect(() => {
    loadTeachers();
    loadGitHubStatus();
  }, [loadTeachers, loadGitHubStatus]);

  const isRecordHidden = useCallback(
    (rec: AdminTeacherRecord) => {
      const hiddenAt = hiddenMap[rec.uid];
      if (!hiddenAt) return false;
      const updated = rec.profile.updatedAt || '';
      // If teacher logged in/updated AFTER admin removed them, show them automatically again!
      if (updated && new Date(updated).getTime() > new Date(hiddenAt).getTime()) {
        return false;
      }
      return true;
    },
    [hiddenMap]
  );

  const handleHideTeacherFromAdmin = async (uid: string) => {
    const next = { ...hiddenMap, [uid]: new Date().toISOString() };
    setHiddenMap(next);
    await saveAdminHiddenTeachers(next);
  };

  const handleRestoreTeacher = async (uid: string) => {
    const next = { ...hiddenMap };
    delete next[uid];
    setHiddenMap(next);
    await saveAdminHiddenTeachers(next);
  };

  const visibleRecords = useMemo(() => {
    if (showHidden) return records;
    return records.filter((r) => !isRecordHidden(r));
  }, [records, showHidden, isRecordHidden]);

  const hiddenCount = useMemo(
    () => records.filter((r) => isRecordHidden(r)).length,
    [records, isRecordHidden]
  );

  const stats = useMemo(() => {
    let totalReports = 0;
    let totalStaff = 0;
    const schools = new Set<string>();
    const districtTree = new Map<
      string,
      {
        district: string;
        records: AdminTeacherRecord[];
        blocks: Map<string, AdminTeacherRecord[]>;
      }
    >();

    for (const rec of visibleRecords) {
      totalReports += rec.profile.reportsSavedCount || 0;
      totalStaff += rec.profile.teachers?.length || 0;
      const school = (rec.profile.schoolName || '').trim();
      if (school) schools.add(school.toLowerCase());

      const distName = (rec.profile.district || 'Unspecified').trim() || 'Unspecified';
      const blockName = (rec.profile.block || 'Unspecified').trim() || 'Unspecified';

      if (!districtTree.has(distName)) {
        districtTree.set(distName, {
          district: distName,
          records: [],
          blocks: new Map(),
        });
      }
      const dEntry = districtTree.get(distName)!;
      dEntry.records.push(rec);
      if (!dEntry.blocks.has(blockName)) {
        dEntry.blocks.set(blockName, []);
      }
      dEntry.blocks.get(blockName)!.push(rec);
    }

    const districtsSorted = Array.from(districtTree.values()).sort(
      (a, b) => b.records.length - a.records.length
    );

    const schoolsByStrength = [...visibleRecords].sort((a, b) => {
      const diff = (b.profile.teachers?.length || 0) - (a.profile.teachers?.length || 0);
      if (diff !== 0) return diff;
      return (b.profile.reportsSavedCount || 0) - (a.profile.reportsSavedCount || 0);
    });

    return {
      totalTeachersAccounts: visibleRecords.length,
      totalReports,
      totalStaff,
      uniqueSchools: schools.size,
      districtsSorted,
      schoolsByStrength,
    };
  }, [visibleRecords]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? visibleRecords.filter(({ profile: p }) =>
          [
            p.ownerName,
            p.ownerEmail,
            p.ownerDesignation,
            p.schoolName,
            p.udiseCode,
            p.district,
            p.block,
          ]
            .filter(Boolean)
            .some((field) => String(field).toLowerCase().includes(q))
        )
      : visibleRecords;

    return [...list].sort(
      (a, b) =>
        new Date(b.profile.updatedAt || 0).getTime() -
        new Date(a.profile.updatedAt || 0).getTime()
    );
  }, [visibleRecords, search]);

  const handleExportCsv = () => {
    const headers = [
      'Name',
      'Email',
      'Designation',
      'School Name',
      'UDISE Code',
      'Block',
      'District',
      'Prefilled Staff Count',
      'Reports Saved',
      'Last Report Period',
      'Last Updated',
    ];
    const escapeCell = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredRecords.map(({ profile: p }) => [
      p.ownerName || '',
      p.ownerEmail || '',
      p.ownerDesignation || '',
      p.schoolName || '',
      p.udiseCode || '',
      p.block || '',
      p.district || '',
      p.teachers?.length || 0,
      p.reportsSavedCount || 0,
      p.lastReportPeriod || '',
      p.updatedAt || '',
    ]);
    const csv = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lumetaro_teachers_analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const firebaseConsoleBase = `https://console.firebase.google.com/project/${fbInfo.projectId}`;
  const avatarSrc = profile.ownerPhotoDataUrl || user.photoURL || '';
  const latestRun = ghRuns[0];

  return (
    <div className="relative flex min-h-screen flex-col bg-softblue dark:bg-slate-950">
      <BackgroundIllustrations />

      {/* Consistent Header matching Teacher View */}
      <header className="relative z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-slate-900 dark:text-white">Lumetaro</span>
              <span className="rounded-full bg-teal/15 px-2.5 py-0.5 text-[11px] font-bold text-teal">
                Admin Portal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onSwitchToTeacherView}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal/30 bg-softblue px-3 py-1.5 text-xs font-semibold text-teal hover:bg-teal hover:text-white transition dark:bg-slate-800"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Teacher View
            </button>

            <button
              type="button"
              onClick={() => onToggleTheme(theme === 'dark' ? 'light' : 'dark')}
              title="Toggle Light / Dark Mode"
              className="rounded-xl border border-slate-200 bg-white p-2 text-navy hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-teal" />
              )}
            </button>

            {/* Consistent User Profile Icon */}
            <button
              type="button"
              onClick={onOpenProfile}
              title="Profile & Settings"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-navy transition hover:border-teal hover:bg-softblue/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={user.displayName || 'Admin'}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="h-4 w-4 text-teal" />
              )}
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-navy dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 space-y-6 px-6 py-6">
        {/* Single-Line Online Details Strip: Firestore DB + Usage Limit + GitHub */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-5 py-3 text-xs shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex flex-wrap items-center gap-4">
            {/* Firestore DB & Usage Limits */}
            <div className="flex flex-wrap items-center gap-3">
              <Flame className="h-4 w-4 text-amber-500" />
              <span className="font-bold text-slate-900 dark:text-white">Firebase:</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">{fbInfo.projectId}</span>
              {firestoreLatencyMs !== null && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  {firestoreLatencyMs} ms
                </span>
              )}
              <a
                href={`${firebaseConsoleBase}/firestore/databases/-default-/data`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold text-teal hover:underline"
              >
                Firestore DB <ExternalLink className="h-2.5 w-2.5" />
              </a>
              <a
                href={`${firebaseConsoleBase}/firestore/databases/-default-/usage`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold text-teal hover:underline"
              >
                Usage Limits <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>

            <span className="hidden h-4 w-px bg-slate-200 md:inline-block dark:bg-slate-700" />

            {/* GitHub */}
            <div className="flex items-center gap-1.5">
              <GitBranch className="h-4 w-4 text-teal" />
              <span className="font-bold text-slate-900 dark:text-white">GitHub:</span>
              <a
                href={repoInfo?.html_url || `https://github.com/${githubRepo}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold text-teal hover:underline"
              >
                {repoInfo?.full_name || githubRepo}
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
              {latestRun && (
                <a
                  href={latestRun.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    latestRun.conclusion === 'success'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  }`}
                >
                  {latestRun.conclusion || latestRun.status}
                </a>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              loadTeachers();
              loadGitHubStatus();
            }}
            className="text-xs font-semibold text-teal hover:underline"
          >
            Sync Status
          </button>
        </section>

        {/* Executive KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Teachers Using Lumetaro
              </span>
              <Users className="h-5 w-5 text-teal" />
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              {stats.totalTeachersAccounts}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Total MR Reports Made
              </span>
              <FileCheck2 className="h-5 w-5 text-teal" />
            </div>
            <p className="mt-2 text-3xl font-bold text-teal">{stats.totalReports}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Active Schools
              </span>
              <School className="h-5 w-5 text-teal" />
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              {stats.uniqueSchools}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Total Staff Prefilled
              </span>
              <UserCheck className="h-5 w-5 text-teal" />
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              {stats.totalStaff}
            </p>
          </div>
        </div>

        {/* Registered Teachers & Schools Table */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Registered Teachers &amp; Schools ({filteredRecords.length})
              </h2>
              <p className="text-xs text-slate-700 dark:text-slate-400">
                Removing an entry hides it from Admin view only; if the teacher signs in and saves
                again, it reappears automatically.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search teacher, school, UDISE..."
                  className="rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-teal focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              {hiddenCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowHidden((prev) => !prev)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {showHidden ? 'Hide Removed' : `Show Removed (${hiddenCount})`}
                </button>
              )}

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredRecords.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal/30 bg-softblue px-3 py-1.5 text-xs font-semibold text-teal hover:bg-teal hover:text-white transition disabled:opacity-50 dark:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>

              <button
                type="button"
                onClick={loadTeachers}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300">
              {error}
            </div>
          )}

          {!loading && filteredRecords.length === 0 && !error ? (
            <div className="py-10 text-center text-xs text-slate-700 dark:text-slate-400">
              No matching teacher records found.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:border-slate-800 dark:text-slate-300">
                    <th className="py-2.5 pr-4">Teacher</th>
                    <th className="py-2.5 pr-4">Designation</th>
                    <th className="py-2.5 pr-4">School &amp; Location</th>
                    <th className="py-2.5 pr-4 text-center">Staff</th>
                    <th className="py-2.5 pr-4 text-center">Reports Made</th>
                    <th className="py-2.5 pr-4 text-right">Last Active</th>
                    <th className="py-2.5 text-right">Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRecords.map((rec) => {
                    const { uid, profile: p } = rec;
                    const name = p.ownerName || 'Not set';
                    const initials = name.slice(0, 1).toUpperCase();
                    const hidden = isRecordHidden(rec);
                    return (
                      <tr
                        key={uid}
                        className={`hover:bg-softblue/40 dark:hover:bg-slate-800/40 ${
                          hidden ? 'opacity-60' : ''
                        }`}
                      >
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2.5">
                            {p.ownerPhotoDataUrl ? (
                              <img
                                src={p.ownerPhotoDataUrl}
                                alt={name}
                                className="h-8 w-8 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-softblue font-bold text-teal dark:bg-slate-800">
                                {initials}
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-slate-900 font-tamil dark:text-white">
                                {name}
                              </p>
                              <p className="text-[11px] text-slate-700 dark:text-slate-400">
                                {p.ownerEmail || uid.slice(0, 10) + '...'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-tamil text-slate-900 dark:text-slate-200">
                          {p.ownerDesignation || 'Teacher'}
                        </td>
                        <td className="py-3 pr-4">
                          <button
                            type="button"
                            onClick={() =>
                              setDrilldown({
                                title: p.schoolName || 'School Details',
                                subtitle: [p.block, p.district].filter(Boolean).join(' • '),
                                schools: [rec],
                              })
                            }
                            className="text-left hover:underline"
                          >
                            <p className="font-semibold text-teal font-tamil">
                              {p.schoolName || '-'}
                            </p>
                          </button>
                          <p className="text-[11px] text-slate-700 dark:text-slate-400">
                            {[p.udiseCode && `UDISE: ${p.udiseCode}`, p.block, p.district]
                              .filter(Boolean)
                              .join(' • ') || 'Location not set'}
                          </p>
                        </td>
                        <td className="py-3 pr-4 text-center font-semibold text-slate-900 dark:text-slate-200">
                          {p.teachers?.length || 0}
                        </td>
                        <td className="py-3 pr-4 text-center">
                          <span className="inline-flex items-center rounded-full bg-softblue px-2.5 py-0.5 font-bold text-teal dark:bg-slate-800">
                            {p.reportsSavedCount || 0}
                          </span>
                          {p.lastReportPeriod && (
                            <p className="mt-0.5 text-[10px] text-slate-700 dark:text-slate-400">
                              {p.lastReportPeriod}
                            </p>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-right text-[11px] text-slate-700 dark:text-slate-400">
                          {p.updatedAt ? new Date(p.updatedAt).toLocaleDateString() : '-'}
                        </td>
                        <td className="py-3 text-right">
                          {hidden ? (
                            <button
                              type="button"
                              onClick={() => handleRestoreTeacher(uid)}
                              title="Restore to list"
                              className="inline-flex items-center gap-1 rounded-lg border border-teal/30 bg-softblue px-2 py-1 text-[11px] font-semibold text-teal hover:bg-teal hover:text-white"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Restore
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleHideTeacherFromAdmin(uid)}
                              title="Remove from Admin list (Admin view only)"
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300"
                            >
                              <UserX className="h-3 w-3" />
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Schools by Teacher Strength (Highest to Lowest) */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <School className="h-5 w-5 text-teal" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Schools by Teacher Strength (Highest to Lowest)
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-400">
                  Click any school to view complete school details and configured teacher roster.
                </p>
              </div>
            </div>
          </div>

          {stats.schoolsByStrength.length === 0 ? (
            <p className="mt-4 text-xs text-slate-700 dark:text-slate-400">
              No schools recorded yet.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
              {stats.schoolsByStrength.map((rec, idx) => (
                <button
                  key={rec.uid}
                  type="button"
                  onClick={() =>
                    setDrilldown({
                      title: rec.profile.schoolName || 'Unnamed School',
                      subtitle: `UDISE: ${rec.profile.udiseCode || '-'} • ${rec.profile.block || '-'} Block, ${rec.profile.district || '-'} District`,
                      schools: [rec],
                    })
                  }
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-softblue/35 px-4 py-3 text-left transition hover:border-teal hover:bg-softblue dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-xs font-bold text-slate-900 font-tamil dark:text-white">
                      #{idx + 1} &nbsp; {rec.profile.schoolName || 'Unnamed School'}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-700 dark:text-slate-400">
                      {rec.profile.block || '-'} • {rec.profile.district || '-'} • UDISE:{' '}
                      {rec.profile.udiseCode || '-'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded-full bg-teal/15 px-2.5 py-0.5 text-xs font-bold text-teal">
                      {rec.profile.teachers?.length || 0} Teachers
                    </span>
                    <ChevronRight className="h-4 w-4 text-teal" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* District → Block → School Hierarchy */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-teal" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  District &rarr; Block &rarr; School Hierarchy
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-400">
                  Organized by District, Block, and School. Click any level to open full details.
                </p>
              </div>
            </div>
          </div>

          {stats.districtsSorted.length === 0 ? (
            <p className="mt-4 text-xs text-slate-700 dark:text-slate-400">
              No district or block data recorded yet.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {stats.districtsSorted.map((d) => {
                const blocks = Array.from(d.blocks.entries()).sort(
                  (a, b) => b[1].length - a[1].length
                );
                const totalStaffInDistrict = d.records.reduce(
                  (acc, r) => acc + (r.profile.teachers?.length || 0),
                  0
                );
                return (
                  <div
                    key={d.district}
                    className="rounded-xl border border-slate-200 bg-softblue/30 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setDrilldown({
                          title: `${d.district} District`,
                          subtitle: `${d.records.length} school(s) • ${totalStaffInDistrict} teacher(s)`,
                          schools: d.records,
                        })
                      }
                      className="flex w-full items-center justify-between border-b border-slate-200/80 pb-2 text-left hover:text-teal dark:border-slate-700"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900 font-tamil dark:text-white">
                          {d.district} District
                        </p>
                        <p className="text-[11px] text-slate-700 dark:text-slate-400">
                          {blocks.length} block(s) • {d.records.length} school(s) • {totalStaffInDistrict}{' '}
                          teacher(s)
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-teal" />
                    </button>

                    <div className="space-y-2.5 pl-3 border-l-2 border-teal/30">
                      {blocks.map(([blockName, blockRecords]) => {
                        const blockStaff = blockRecords.reduce(
                          (acc, r) => acc + (r.profile.teachers?.length || 0),
                          0
                        );
                        return (
                          <div key={blockName} className="space-y-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setDrilldown({
                                  title: `${blockName} Block (${d.district})`,
                                  subtitle: `${blockRecords.length} school(s) • ${blockStaff} teacher(s)`,
                                  schools: blockRecords,
                                })
                              }
                              className="flex w-full items-center justify-between rounded-lg bg-white px-3 py-2 text-left text-xs shadow-sm transition hover:bg-softblue dark:bg-slate-900 dark:hover:bg-slate-800"
                            >
                              <span className="font-bold text-slate-900 font-tamil dark:text-slate-100">
                                {blockName} Block
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal">
                                {blockRecords.length} school(s) • {blockStaff} teacher(s)
                                <ChevronRight className="h-3.5 w-3.5" />
                              </span>
                            </button>

                            <div className="grid grid-cols-1 gap-1.5 pl-4 sm:grid-cols-2 lg:grid-cols-3">
                              {blockRecords.map((rec) => (
                                <button
                                  key={rec.uid}
                                  type="button"
                                  onClick={() =>
                                    setDrilldown({
                                      title: rec.profile.schoolName || 'Unnamed School',
                                      subtitle: `${blockName} Block, ${d.district} District • UDISE: ${rec.profile.udiseCode || '-'}`,
                                      schools: [rec],
                                    })
                                  }
                                  className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-white/90 px-3 py-1.5 text-left text-[11px] transition hover:border-teal hover:bg-softblue dark:border-slate-700 dark:bg-slate-900/80"
                                >
                                  <span className="truncate font-medium text-slate-800 font-tamil dark:text-slate-200">
                                    {rec.profile.schoolName || 'Unnamed School'}
                                  </span>
                                  <span className="ml-2 shrink-0 font-bold text-teal">
                                    {rec.profile.teachers?.length || 0}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Drilldown Modal: Schools & Configured Teachers Details */}
      {drilldown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/55 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-[95vw] max-w-5xl flex-col rounded-2xl bg-white shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-slate-900 font-tamil dark:text-white">
                  {drilldown.title}
                </h2>
                <p className="text-xs text-slate-700 dark:text-slate-400">{drilldown.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrilldown(null)}
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {drilldown.schools.map(({ uid, profile: sp }) => (
                <div
                  key={uid}
                  className="rounded-xl border border-slate-200 bg-softblue/30 p-4 space-y-3 dark:border-slate-700 dark:bg-slate-800/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2 dark:border-slate-700">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 font-tamil dark:text-white">
                        {sp.schoolName || 'Unnamed School'}
                      </h3>
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        Account: {sp.ownerName || '-'} ({sp.ownerDesignation || 'Teacher'}) •{' '}
                        {sp.ownerEmail || '-'} • UDISE: {sp.udiseCode || '-'}
                      </p>
                    </div>
                    <span className="rounded-full bg-teal/15 px-2.5 py-0.5 text-xs font-bold text-teal">
                      {sp.teachers?.length || 0} Staff Configured
                    </span>
                  </div>

                  {!sp.teachers || sp.teachers.length === 0 ? (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      No staff roster configured for this school yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
                            <th className="py-1.5 pr-3">#</th>
                            <th className="py-1.5 pr-3">Name</th>
                            <th className="py-1.5 pr-3">Designation</th>
                            <th className="py-1.5 pr-3">Gender</th>
                            <th className="py-1.5 pr-3">Classes</th>
                            <th className="py-1.5 pr-3">Appointment</th>
                            <th className="py-1.5 pr-3">Qualification</th>
                            <th className="py-1.5">Place</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                          {sp.teachers.map((t, tIdx) => (
                            <tr key={t.id}>
                              <td className="py-1.5 pr-3 text-slate-600">{tIdx + 1}</td>
                              <td className="py-1.5 pr-3 font-semibold text-slate-900 font-tamil dark:text-white">
                                {t.name || '-'}
                              </td>
                              <td className="py-1.5 pr-3 font-tamil text-slate-800 dark:text-slate-200">
                                {t.designation || '-'}
                              </td>
                              <td className="py-1.5 pr-3 font-tamil">{t.gender || '-'}</td>
                              <td className="py-1.5 pr-3">{t.classesHandled || '-'}</td>
                              <td className="py-1.5 pr-3 font-tamil">
                                {t.appointmentType || '-'}
                              </td>
                              <td className="py-1.5 pr-3">
                                {[t.generalQualification, t.professionalQualification]
                                  .filter(Boolean)
                                  .join(' / ') || '-'}
                              </td>
                              <td className="py-1.5 font-tamil">
                                {t.residentialPlace || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
