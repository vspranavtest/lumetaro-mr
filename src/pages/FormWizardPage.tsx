import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  Plus,
  Trash2,
  Info,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  KudikanakkuGroup4,
  MonthlyReturnData,
  SanctionedPostCounts,
  SchoolCategory,
  StudentAttendanceRow,
  TeacherRosterRow,
} from '../types/mr';
import { saveLocalDraft } from '../lib/db';
import { useUiLang } from '../lib/usageAndTheme';
import { TamilPhoneticInput } from '../components/TamilPhoneticInput';
import { NumericInput } from '../components/NumericInput';
import { CommonTypingBar } from '../components/CommonTypingBar';
import {
  computeStudentTotals,
  createDefaultPodhu,
  createEmptyKudikanakku,
  createEmptyStudentRow,
  createEmptyTeacherRow,
  getClassesForSchoolCategory,
  ROMAN_CLASSES,
  sumKudikanakkuRowTotals,
  sumSanctionedPosts,
  sumVillagePopTotals,
  TAMIL_MONTHS,
} from '../data/mrDefaults';

interface FormWizardPageProps {
  initialData: MonthlyReturnData;
  step: number;
  onStepChange: (nextStep: number) => void;
  onBackToDashboard: () => void;
  onPreview: (data: MonthlyReturnData) => void;
}

interface ClassSectionConfig {
  className: string;
  sections: string[]; // individual section name per slot (e.g. ['T', 'E', 'M'])
}

function deriveClassConfigs(rows: StudentAttendanceRow[]): ClassSectionConfig[] {
  const map = new Map<string, string[]>();
  for (const r of rows) {
    const arr = map.get(r.className) || [];
    arr.push(r.sectionName);
    map.set(r.className, arr);
  }
  return Array.from(map.entries()).map(([className, sections]) => ({
    className,
    sections: sections.length > 0 ? sections : [''],
  }));
}

interface SectionCountBoxProps {
  value: number;
  onCommit: (count: number) => void;
  className?: string;
}

const SectionCountBox: React.FC<SectionCountBoxProps> = ({ value, onCommit, className }) => {
  const [draft, setDraft] = useState(String(value));
  const [editing, setEditing] = useState(false);

  const displayed = editing ? draft : String(value);

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={displayed}
      onFocus={() => {
        setDraft(String(value));
        setEditing(true);
      }}
      onChange={(e) => {
        const cleaned = e.target.value.replace(/[^0-9]/g, '');
        setDraft(cleaned);
        if (cleaned !== '') {
          const parsed = Number(cleaned);
          if (parsed >= 1) onCommit(Math.min(10, parsed));
        }
      }}
      onBlur={() => {
        setEditing(false);
        const parsed = Number(draft);
        onCommit(parsed >= 1 ? Math.min(10, parsed) : 1);
      }}
      onWheel={(e) => (e.currentTarget as HTMLInputElement).blur()}
      className={className}
    />
  );
};

export const FormWizardPage: React.FC<FormWizardPageProps> = ({
  initialData,
  step,
  onStepChange,
  onBackToDashboard,
  onPreview,
}) => {
  const [uiLang] = useUiLang();
  const [data, setData] = useState<MonthlyReturnData>(initialData);
  const setStep = (next: number | ((prev: number) => number)) => {
    const resolved = typeof next === 'function' ? next(step) : next;
    onStepChange(resolved);
  };
  const [lastSavedText, setLastSavedText] = useState(
    uiLang === 'ta' ? 'உள்ளூரில் சேமிக்கப்பட்டது' : 'Saved locally'
  );
  const [classConfigs, setClassConfigs] = useState<ClassSectionConfig[]>(() =>
    deriveClassConfigs(initialData.studentAttendance)
  );

  // Add Class modal state for Page 4
  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [modalClassName, setModalClassName] = useState('VI');
  const [modalSectionCountText, setModalSectionCountText] = useState('1');
  const [showAdminInfo, setShowAdminInfo] = useState(false);

  // Save immediately on open so even a newly started MR appears in Dashboard as In Progress
  useEffect(() => {
    saveLocalDraft(initialData).catch(() => {});
  }, [initialData]);

  useEffect(() => {
    const timer = setTimeout(() => {
      saveLocalDraft(data).then(() => {
        const timeStr = new Date().toLocaleTimeString();
        setLastSavedText(
          uiLang === 'ta'
            ? `உள்ளூரில் சேமிக்கப்பட்டது (${timeStr})`
            : `Saved locally at ${timeStr}`
        );
      });
    }, 2000);
    return () => clearTimeout(timer);
  }, [data, uiLang]);

  const steps = [
    {
      id: 1,
      title: uiLang === 'ta' ? 'பக்கம் 1' : 'Page 1',
      subtitle: 'பொது விபரங்கள் & குடிக்கணக்கு',
    },
    {
      id: 2,
      title: uiLang === 'ta' ? 'பக்கம் 2 & 3' : 'Page 2 & 3',
      subtitle: 'ஆசிரியர்கள் பற்றிய விபரம்',
    },
    {
      id: 3,
      title: uiLang === 'ta' ? 'பக்கம் 4' : 'Page 4',
      subtitle: 'மாணவர் வருகை விபரம்',
    },
  ];

  const labelCls =
    'mb-1 block text-xs font-semibold text-slate-800 dark:text-slate-200 font-tamil';
  const inputCls =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

  // Clears ONLY the active section's data
  const handleClearCurrentSection = () => {
    const msg =
      uiLang === 'ta'
        ? 'இந்தப் பிரிவில் உள்ள விவரங்களை மட்டும் அழிக்கவா?'
        : 'Clear all data filled in this section only?';
    if (!window.confirm(msg)) return;

    if (step === 1) {
      setData((prev) => ({
        ...prev,
        podhu: {
          ...createDefaultPodhu(),
          schoolCategory: prev.podhu.schoolCategory,
          schoolPlace: '',
          adminOfficePlace: '',
          weeklyHolidays: '',
          buildingOwnership: '',
          drinkingWaterAvailable: '',
          timingMorningFrom: '',
          timingMorningTo: '',
          timingEveningFrom: '',
          timingEveningTo: '',
        },
        kudikanakku: createEmptyKudikanakku(),
      }));
    } else if (step === 2) {
      setData((prev) => ({
        ...prev,
        workingTeachersCounts: {
          hm: 0,
          tamilTeacher: 0,
          physicalEd: 0,
          craftTeacher: 0,
          sgt: 0,
          others: 0,
        },
        teacherDetails: [],
      }));
    } else if (step === 3) {
      setData((prev) => ({
        ...prev,
        studentAttendance: prev.studentAttendance.map((r) =>
          createEmptyStudentRow(r.className, r.sectionName)
        ),
        declarationPlace: '',
        declarationDate: '',
      }));
    }
  };

  // Sync studentAttendance rows whenever classConfigs changes, preserving matching row data
  const syncStudentRowsFromConfigs = (nextConfigs: ClassSectionConfig[]) => {
    setClassConfigs(nextConfigs);
    setData((prev) => {
      const existingByClassAndIndex = new Map<string, StudentAttendanceRow>();
      const classCounts = new Map<string, number>();
      for (const r of prev.studentAttendance) {
        const idx = classCounts.get(r.className) || 0;
        existingByClassAndIndex.set(`${r.className}::${idx}`, r);
        classCounts.set(r.className, idx + 1);
      }

      const nextRows: StudentAttendanceRow[] = [];
      for (const cfg of nextConfigs) {
        cfg.sections.forEach((secName, sIdx) => {
          const existing = existingByClassAndIndex.get(`${cfg.className}::${sIdx}`);
          if (existing) {
            nextRows.push({ ...existing, sectionName: secName });
          } else {
            nextRows.push(createEmptyStudentRow(cfg.className, secName));
          }
        });
      }
      return { ...prev, studentAttendance: nextRows };
    });
  };

  const handleSchoolCategoryChange = (cat: SchoolCategory) => {
    const defaultTo = cat === 'நடுநிலைப்பள்ளி' ? 'VIII' : 'V';
    const targetClasses = getClassesForSchoolCategory(cat);
    setData((prev) => ({
      ...prev,
      podhu: {
        ...prev.podhu,
        schoolCategory: cat,
        recognizedClassTo: defaultTo,
      },
    }));
    const existing = new Set(classConfigs.map((c) => c.className));
    const added: ClassSectionConfig[] = targetClasses
      .filter((c) => !existing.has(c))
      .map((c) => ({ className: c, sections: [''] }));
    if (added.length > 0) {
      syncStudentRowsFromConfigs([...classConfigs, ...added]);
    }
  };

  const handleAddClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const count = Math.max(1, Math.min(10, Number(modalSectionCountText) || 1));
    const newSections =
      count === 1
        ? ['']
        : Array.from({ length: count }, (_, i) => String.fromCharCode(65 + i));

    const existingIdx = classConfigs.findIndex((c) => c.className === modalClassName);
    let nextConfigs: ClassSectionConfig[];
    if (existingIdx >= 0) {
      nextConfigs = classConfigs.map((c, idx) =>
        idx === existingIdx ? { ...c, sections: newSections } : c
      );
    } else {
      nextConfigs = [...classConfigs, { className: modalClassName, sections: newSections }];
    }
    syncStudentRowsFromConfigs(nextConfigs);
    setShowAddClassModal(false);
  };

  const updateClassSectionCount = (cIdx: number, nextCount: number) => {
    const count = Math.max(1, Math.min(10, nextCount || 1));
    const nextConfigs = classConfigs.map((cfg, idx) => {
      if (idx !== cIdx) return cfg;
      const updatedSections = Array.from(
        { length: count },
        (_, sIdx) => cfg.sections[sIdx] ?? (count > 1 ? String.fromCharCode(65 + sIdx) : '')
      );
      return { ...cfg, sections: updatedSections };
    });
    syncStudentRowsFromConfigs(nextConfigs);
  };

  const updateClassSectionName = (cIdx: number, sIdx: number, name: string) => {
    const nextConfigs = classConfigs.map((cfg, idx) => {
      if (idx !== cIdx) return cfg;
      return {
        ...cfg,
        sections: cfg.sections.map((s, j) => (j === sIdx ? name : s)),
      };
    });
    syncStudentRowsFromConfigs(nextConfigs);
  };

  const removeClassConfig = (cIdx: number) => {
    const nextConfigs = classConfigs.filter((_, idx) => idx !== cIdx);
    syncStudentRowsFromConfigs(nextConfigs);
  };

  const updateSanctioned = (key: keyof SanctionedPostCounts, val: number) => {
    setData((prev) => ({
      ...prev,
      podhu: {
        ...prev.podhu,
        sanctionedPosts: {
          ...prev.podhu.sanctionedPosts,
          [key]: val,
        },
      },
    }));
  };

  const updateWorkingTeacherCount = (key: keyof SanctionedPostCounts, val: number) => {
    setData((prev) => ({
      ...prev,
      workingTeachersCounts: {
        ...prev.workingTeachersCounts,
        [key]: val,
      },
    }));
  };

  const updateVillagePop = (
    group: keyof MonthlyReturnData['kudikanakku']['villagePopulation'],
    field: 'boys' | 'girls',
    val: number
  ) => {
    setData((prev) => ({
      ...prev,
      kudikanakku: {
        ...prev.kudikanakku,
        villagePopulation: {
          ...prev.kudikanakku.villagePopulation,
          [group]: {
            ...prev.kudikanakku.villagePopulation[group],
            [field]: val,
          },
        },
      },
    }));
  };

  const updateKudiRow = (
    rowIndex: number,
    group: 'sc' | 'scaSt' | 'bcBcm' | 'mbc' | 'dncOc',
    field: keyof KudikanakkuGroup4,
    val: number
  ) => {
    setData((prev) => ({
      ...prev,
      kudikanakku: {
        ...prev.kudikanakku,
        rows: prev.kudikanakku.rows.map((r, idx) =>
          idx === rowIndex
            ? {
                ...r,
                [group]: {
                  ...r[group],
                  [field]: val,
                },
              }
            : r
        ),
      },
    }));
  };

  const updateTeacherRow = (index: number, patch: Partial<TeacherRosterRow>) => {
    setData((prev) => ({
      ...prev,
      teacherDetails: prev.teacherDetails.map((t, idx) =>
        idx === index ? { ...t, ...patch } : t
      ),
    }));
  };

  const addTeacherRow = () => {
    setData((prev) => ({
      ...prev,
      teacherDetails: [
        ...prev.teacherDetails,
        createEmptyTeacherRow(prev.teacherDetails.length),
      ],
    }));
  };

  const removeTeacherRow = (index: number) => {
    setData((prev) => ({
      ...prev,
      teacherDetails: prev.teacherDetails.filter((_, idx) => idx !== index),
    }));
  };

  const updateStudentRow = (index: number, patch: Partial<StudentAttendanceRow>) => {
    setData((prev) => ({
      ...prev,
      studentAttendance: prev.studentAttendance.map((row, idx) => {
        if (idx !== index) return row;
        const next = { ...row, ...patch };
        if ('openingBoys' in patch || 'admittedBoys' in patch || 'leftBoys' in patch) {
          next.closingBoys = Math.max(
            0,
            (Number(next.openingBoys) || 0) +
              (Number(next.admittedBoys) || 0) -
              (Number(next.leftBoys) || 0)
          );
        }
        if ('openingGirls' in patch || 'admittedGirls' in patch || 'leftGirls' in patch) {
          next.closingGirls = Math.max(
            0,
            (Number(next.openingGirls) || 0) +
              (Number(next.admittedGirls) || 0) -
              (Number(next.leftGirls) || 0)
          );
        }
        return next;
      }),
    }));
  };

  const villageTotals = sumVillagePopTotals(data.kudikanakku.villagePopulation);
  const sanctionedTotal = sumSanctionedPosts(data.podhu.sanctionedPosts);
  const workingTeacherTotal = sumSanctionedPosts(data.workingTeachersCounts);
  const studentTotals = computeStudentTotals(data.studentAttendance);

  return (
    <div className="flex min-h-screen flex-col bg-softblue dark:bg-slate-950">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-navy hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              {uiLang === 'ta' ? 'முகப்பு' : 'Dashboard'}
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-sm font-bold text-slate-900 font-tamil dark:text-white">
                மாதாந்திர அறிக்கை — {data.month} {data.year}
              </h1>
            </div>
          </div>

          {/* Only ONE per-section Clear button */}
          <button
            type="button"
            onClick={handleClearCurrentSection}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5 text-teal" />
            {uiLang === 'ta' ? 'இந்தப் பிரிவை அழி' : 'Clear Section Data'}
          </button>
        </div>

        {/* 3-Step Navigation */}
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-2 px-6 pb-3 sm:grid-cols-3">
          {steps.map((s) => {
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? 'border-teal bg-teal text-white shadow-sm'
                    : 'border-slate-200 bg-softblue/50 text-slate-900 hover:bg-softblue dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">
                  {s.title}
                </div>
                <div className="text-xs font-semibold font-tamil">{s.subtitle}</div>
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-6 py-6 pb-24">
        {/* Gentle Note */}
        <div className="flex items-center gap-2.5 rounded-xl border border-teal/25 bg-white/90 px-4 py-2.5 text-xs font-medium text-slate-800 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-200">
          <Info className="h-4 w-4 shrink-0 text-teal" />
          <span className="font-tamil">
            {uiLang === 'ta'
              ? 'குறிப்பு: முன்பே நிரப்பப்பட்ட விவரங்களை சமர்ப்பிக்கும் முன் சரிபார்க்கவும்.'
              : 'Note: Check the data before submitting.'}
          </span>
        </div>

        {/* STEP 1: Page 1 - பொது விபரங்கள் & குடிக்கணக்கு விபரம் */}
        {step === 1 && (
          <div className="space-y-6">
            {/* Group A: அறிக்கை & பள்ளி அடிப்படை விவரம் */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-base font-bold text-slate-900 font-tamil dark:text-white">
                  பொது விபரங்கள் — பள்ளி &amp; அறிக்கை விவரம்
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className={labelCls}>மாதம்</label>
                  <select
                    value={data.month}
                    onChange={(e) => setData({ ...data, month: e.target.value })}
                    className={inputCls}
                  >
                    {TAMIL_MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>ஆண்டு</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={data.year}
                    onChange={(e) =>
                      setData({ ...data, year: e.target.value.replace(/[^0-9]/g, '') })
                    }
                    placeholder="2026"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>பள்ளி வகை</label>
                  <select
                    value={data.podhu.schoolCategory}
                    onChange={(e) =>
                      handleSchoolCategoryChange(e.target.value as SchoolCategory)
                    }
                    className={inputCls}
                  >
                    <option value="தொடக்கப்பள்ளி">தொடக்கப்பள்ளி (1–5)</option>
                    <option value="நடுநிலைப்பள்ளி">நடுநிலைப்பள்ளி (1–8)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>பள்ளி ஊர் பெயர்</label>
                  <TamilPhoneticInput
                    value={data.podhu.schoolPlace}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, schoolPlace: v } })
                    }
                  />
                </div>
                <div className="relative">
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <label className="text-xs font-bold text-slate-800 font-tamil dark:text-slate-100">
                      நிர்வாகியின் விலாச ஊர்
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAdminInfo((prev) => !prev)}
                      title="நிர்வாகியின் பெயரும், விலாசமும்"
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-teal/10 text-teal hover:bg-teal hover:text-white transition"
                    >
                      <Info className="h-3 w-3" />
                    </button>
                  </div>
                  {showAdminInfo && (
                    <div className="absolute left-0 top-full z-40 mt-1.5 w-72 sm:w-80 rounded-xl border border-teal/30 bg-white p-3 text-[11px] text-slate-800 shadow-xl font-tamil dark:border-teal/40 dark:bg-slate-900 dark:text-slate-200">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-teal">நிர்வாகியின் பெயரும், விலாசமும்:</p>
                          <p className="mt-1 leading-relaxed">
                            உயர்திரு. வட்டாரக் கல்வி அலுவலர் அவர்கள், ஊராட்சி ஒன்றியம்{' '}
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {data.podhu.adminOfficePlace || '........'}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAdminInfo(false)}
                          className="rounded p-0.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                  <TamilPhoneticInput
                    value={data.podhu.adminOfficePlace}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, adminOfficePlace: v } })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Group B: தொடக்கம், அங்கீகாரம், நேரம் & வேலை நாட்கள் */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-bold text-slate-900 font-tamil dark:text-white">
                தொடக்கம், அங்கீகாரம், பள்ளி நேரம் &amp; வேலை நாட்கள்
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className={labelCls}>1. பள்ளி திறந்த தேதி</label>
                  <input
                    type="date"
                    value={data.podhu.schoolStartDate}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: { ...data.podhu, schoolStartDate: e.target.value },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>உத்தரவு எண்ணும் தேதியும்</label>
                  <TamilPhoneticInput
                    value={data.podhu.schoolStartOrder}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, schoolStartOrder: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>2. அங்கீகாரமான வகுப்புகள்</label>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={data.podhu.recognizedClassFrom}
                      onChange={(e) =>
                        setData({
                          ...data,
                          podhu: { ...data.podhu, recognizedClassFrom: e.target.value },
                        })
                      }
                      className={inputCls}
                    >
                      {ROMAN_CLASSES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <span className="text-xs font-semibold">–</span>
                    <select
                      value={data.podhu.recognizedClassTo}
                      onChange={(e) =>
                        setData({
                          ...data,
                          podhu: { ...data.podhu, recognizedClassTo: e.target.value },
                        })
                      }
                      className={inputCls}
                    >
                      {ROMAN_CLASSES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className={labelCls}>அங்கீகாரம் முடியும் தேதி</label>
                  <TamilPhoneticInput
                    value={data.podhu.recognitionExpiryDate}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, recognitionExpiryDate: v } })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>அ) நிரந்தரம் — உத்தரவு எண்ணும் தேதியும்</label>
                  <TamilPhoneticInput
                    value={data.podhu.permanentOrderNoDate}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, permanentOrderNoDate: v } })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>ஆ) தற்காலிகம் — உத்தரவு எண்ணும் தேதியும்</label>
                  <TamilPhoneticInput
                    value={data.podhu.temporaryOrderNoDate}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, temporaryOrderNoDate: v } })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div>
                  <label className={labelCls}>காலை முதல்</label>
                  <input
                    type="time"
                    value={data.podhu.timingMorningFrom}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: { ...data.podhu, timingMorningFrom: e.target.value },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>காலை முடிய</label>
                  <input
                    type="time"
                    value={data.podhu.timingMorningTo}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: { ...data.podhu, timingMorningTo: e.target.value },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>மாலை முதல்</label>
                  <input
                    type="time"
                    value={data.podhu.timingEveningFrom}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: { ...data.podhu, timingEveningFrom: e.target.value },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>மாலை முடிய</label>
                  <input
                    type="time"
                    value={data.podhu.timingEveningTo}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: { ...data.podhu, timingEveningTo: e.target.value },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>5. வாராந்திர விடுமுறை நாட்கள்</label>
                  <TamilPhoneticInput
                    value={data.podhu.weeklyHolidays}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, weeklyHolidays: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>11. அ) வேலை நாட்கள் (இம்மாதம்)</label>
                  <input
                    type="text"
                    value={data.podhu.workingDaysThisMonth}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: { ...data.podhu, workingDaysThisMonth: e.target.value },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>ஆ) ஜூன் முதல் மொத்த நாட்கள்</label>
                  <input
                    type="text"
                    value={data.podhu.workingDaysFromJune}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: { ...data.podhu, workingDaysFromJune: e.target.value },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>12. மதிய உணவு உண்ணும் மாணவர்கள்</label>
                  <input
                    type="text"
                    value={data.podhu.midDayMealCount}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: { ...data.podhu, midDayMealCount: e.target.value },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>13. வ.க.அ. பார்வை தேதி</label>
                  <input
                    type="date"
                    value={data.podhu.beoVisitDate}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: { ...data.podhu, beoVisitDate: e.target.value },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>தணிக்கை செய்த தேதி</label>
                  <input
                    type="date"
                    value={data.podhu.auditDate}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: { ...data.podhu, auditDate: e.target.value },
                      })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            {/* Group C: அனுமதிக்கப்பட்ட பணியிடங்கள் & கட்டிடம் / வசதிகள் */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <h3 className="mb-2 text-sm font-bold text-slate-900 font-tamil dark:text-white">
                  அனுமதிக்கப்பட்ட பணியிடங்களின் எண்ணிக்கை
                </h3>
                <div className="grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                  {(
                    [
                      ['hm', 'த.ஆ.'],
                      ['tamilTeacher', 'தமிழ் ஆ.'],
                      ['physicalEd', 'உ.க.ஆ.'],
                      ['craftTeacher', 'கைதொ.ஆ.'],
                      ['sgt', 'இ.நி.ஆ.'],
                      ['others', 'இதரர்'],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key}>
                      <label className={labelCls}>{label}</label>
                      <NumericInput
                        value={data.podhu.sanctionedPosts[key]}
                        onChange={(val) => updateSanctioned(key, val)}
                        placeholder="0"
                        className={inputCls}
                      />
                    </div>
                  ))}
                  <div>
                    <label className="mb-1 block text-xs font-bold text-teal font-tamil">
                      மொத்தம்
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={sanctionedTotal}
                      className={`${inputCls} bg-softblue font-bold text-teal dark:bg-slate-800`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div>
                  <label className={labelCls}>6. அ) கட்டிட விஸ்தீரணம்</label>
                  <TamilPhoneticInput
                    value={data.podhu.buildingArea}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, buildingArea: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>ஆ) பிள்ளைகள் இடவசதி</label>
                  <TamilPhoneticInput
                    value={data.podhu.buildingCapacity}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, buildingCapacity: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>இ) சொந்தமா? வாடகையா?</label>
                  <TamilPhoneticInput
                    value={data.podhu.buildingOwnership}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, buildingOwnership: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>ஈ) வாடகைத் தொகை</label>
                  <TamilPhoneticInput
                    value={data.podhu.buildingRent}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, buildingRent: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>உ) வகுப்பறைகள் எண்ணிக்கை</label>
                  <TamilPhoneticInput
                    value={data.podhu.classroomCount}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, classroomCount: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>ஊ) தீயணைப்பு சான்று</label>
                  <TamilPhoneticInput
                    value={data.podhu.fireCertificate}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, fireCertificate: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>எ) சுகாதார சான்று</label>
                  <TamilPhoneticInput
                    value={data.podhu.sanitaryCertificate}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, sanitaryCertificate: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>7. தோட்ட விஸ்தீரணம்</label>
                  <TamilPhoneticInput
                    value={data.podhu.gardenArea}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, gardenArea: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>8. விளையாட்டுமிடம் விஸ்தீரணம்</label>
                  <TamilPhoneticInput
                    value={data.podhu.playgroundArea}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, playgroundArea: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>10. குடிநீர் வசதி உள்ளதா?</label>
                  <TamilPhoneticInput
                    value={data.podhu.drinkingWaterAvailable}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, drinkingWaterAvailable: v } })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>எந்த முறையில்?</label>
                  <TamilPhoneticInput
                    value={data.podhu.drinkingWaterMethod}
                    onChange={(v) =>
                      setData({ ...data, podhu: { ...data.podhu, drinkingWaterMethod: v } })
                    }
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <h3 className="mb-2 text-xs font-bold text-slate-900 font-tamil dark:text-white">
                  9. சுகாதார வசதிகள்
                </h3>
                <div className="grid max-w-md grid-cols-3 gap-2.5 text-xs">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">பிரிவு</div>
                  <div className="font-semibold text-slate-900 dark:text-slate-200">சிறுநீர் பிறை</div>
                  <div className="font-semibold text-slate-900 dark:text-slate-200">கழிப்பறை</div>

                  <div className="self-center font-semibold text-slate-800 dark:text-slate-200">ஆண்கள்</div>
                  <input
                    type="text"
                    value={data.podhu.sanitary.boysUrinal}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: {
                          ...data.podhu,
                          sanitary: { ...data.podhu.sanitary, boysUrinal: e.target.value },
                        },
                      })
                    }
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={data.podhu.sanitary.boysToilet}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: {
                          ...data.podhu,
                          sanitary: { ...data.podhu.sanitary, boysToilet: e.target.value },
                        },
                      })
                    }
                    className={inputCls}
                  />

                  <div className="self-center font-semibold text-slate-800 dark:text-slate-200">பெண்கள்</div>
                  <input
                    type="text"
                    value={data.podhu.sanitary.girlsUrinal}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: {
                          ...data.podhu,
                          sanitary: { ...data.podhu.sanitary, girlsUrinal: e.target.value },
                        },
                      })
                    }
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={data.podhu.sanitary.girlsToilet}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: {
                          ...data.podhu,
                          sanitary: { ...data.podhu.sanitary, girlsToilet: e.target.value },
                        },
                      })
                    }
                    className={inputCls}
                  />

                  <div className="self-center font-semibold text-slate-800 dark:text-slate-200">ஆசிரியர்கள்</div>
                  <input
                    type="text"
                    value={data.podhu.sanitary.teachersUrinal}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: {
                          ...data.podhu,
                          sanitary: { ...data.podhu.sanitary, teachersUrinal: e.target.value },
                        },
                      })
                    }
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={data.podhu.sanitary.teachersToilet}
                    onChange={(e) =>
                      setData({
                        ...data,
                        podhu: {
                          ...data.podhu,
                          sanitary: { ...data.podhu.sanitary, teachersToilet: e.target.value },
                        },
                      })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            {/* Section 2 of Page 1: குடிக்கணக்கு விபரம் */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-base font-bold text-slate-900 font-tamil dark:text-white">
                  குடிக்கணக்கு விபரம்
                </h2>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full border-collapse text-center text-[11px]">
                  <thead className="bg-softblue text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                    <tr>
                      <th className="border border-slate-300 p-1.5 text-left dark:border-slate-700" rowSpan={3}>
                        விபரம்
                      </th>
                      <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={4}>SC</th>
                      <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={4}>SC-A / ST</th>
                      <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={4}>BC / BC-M</th>
                      <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={4}>MBC</th>
                      <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={4}>DNC / OC</th>
                      <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={4}>மொத்தம்</th>
                    </tr>
                    <tr>
                      {Array.from({ length: 6 }).map((_, gIdx) => (
                        <React.Fragment key={gIdx}>
                          <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={2}>6 - 11</th>
                          <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={2}>11 - 14</th>
                        </React.Fragment>
                      ))}
                    </tr>
                    <tr>
                      {Array.from({ length: 12 }).map((_, idx) => (
                        <React.Fragment key={idx}>
                          <th className="border border-slate-300 p-0.5 dark:border-slate-700">ஆண்</th>
                          <th className="border border-slate-300 p-0.5 dark:border-slate-700">பெண்</th>
                        </React.Fragment>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-slate-50 font-semibold dark:bg-slate-800/50">
                      <td className="border border-slate-300 p-1.5 text-left text-slate-900 dark:border-slate-700 dark:text-slate-100" rowSpan={2}>
                        கிராமத்தின் ஜனத்தொகை
                      </td>
                      {(['SC', 'SC-A/ST', 'BC/BC-M', 'MBC', 'DNC/OC', 'மொத்தம்'] as const).map(
                        (lbl) => (
                          <React.Fragment key={lbl}>
                            <td className="border border-slate-300 p-0.5 text-[10px] dark:border-slate-700" colSpan={2}>ஆண்</td>
                            <td className="border border-slate-300 p-0.5 text-[10px] dark:border-slate-700" colSpan={2}>பெண்</td>
                          </React.Fragment>
                        )
                      )}
                    </tr>
                    <tr>
                      {(['sc', 'scaSt', 'bcBcm', 'mbc', 'dncOc'] as const).map((gKey) => (
                        <React.Fragment key={gKey}>
                          <td className="border border-slate-300 p-1 dark:border-slate-700" colSpan={2}>
                            <NumericInput
                              value={data.kudikanakku.villagePopulation[gKey].boys}
                              onChange={(val) => updateVillagePop(gKey, 'boys', val)}
                              placeholder="0"
                              className="w-14 rounded border border-slate-300 px-1 py-0.5 text-center"
                            />
                          </td>
                          <td className="border border-slate-300 p-1 dark:border-slate-700" colSpan={2}>
                            <NumericInput
                              value={data.kudikanakku.villagePopulation[gKey].girls}
                              onChange={(val) => updateVillagePop(gKey, 'girls', val)}
                              placeholder="0"
                              className="w-14 rounded border border-slate-300 px-1 py-0.5 text-center"
                            />
                          </td>
                        </React.Fragment>
                      ))}
                      <td className="border border-slate-300 p-1 font-bold text-teal dark:border-slate-700" colSpan={2}>
                        {villageTotals.boys}
                      </td>
                      <td className="border border-slate-300 p-1 font-bold text-teal dark:border-slate-700" colSpan={2}>
                        {villageTotals.girls}
                      </td>
                    </tr>

                    {data.kudikanakku.rows.map((row, rIdx) => {
                      const rowTot = sumKudikanakkuRowTotals(row);
                      return (
                        <tr key={row.id}>
                          <td className="border border-slate-300 p-1.5 text-left font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-200">
                            {row.label}
                          </td>
                          {(['sc', 'scaSt', 'bcBcm', 'mbc', 'dncOc'] as const).map((gKey) =>
                            (
                              ['boys6to11', 'girls6to11', 'boys11to14', 'girls11to14'] as const
                            ).map((fKey) => (
                              <td
                                key={`${gKey}-${fKey}`}
                                className="border border-slate-300 p-0.5 dark:border-slate-700"
                              >
                                <NumericInput
                                  value={row[gKey][fKey]}
                                  onChange={(val) => updateKudiRow(rIdx, gKey, fKey, val)}
                                  placeholder="0"
                                  className="w-10 rounded border border-slate-300 px-0.5 py-0.5 text-center text-[11px]"
                                />
                              </td>
                            ))
                          )}
                          <td className="border border-slate-300 p-1 font-bold text-teal dark:border-slate-700">{rowTot.boys6to11}</td>
                          <td className="border border-slate-300 p-1 font-bold text-teal dark:border-slate-700">{rowTot.girls6to11}</td>
                          <td className="border border-slate-300 p-1 font-bold text-teal dark:border-slate-700">{rowTot.boys11to14}</td>
                          <td className="border border-slate-300 p-1 font-bold text-teal dark:border-slate-700">{rowTot.girls11to14}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Page 2 & 3 - ஆசிரியர்கள் பற்றிய விபரம் */}
        {step === 2 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-base font-bold text-slate-900 font-tamil dark:text-white">
                  ஆசிரியர்கள் பற்றிய விபரம் (பக்கம் 2 &amp; 3)
                </h2>
              </div>
              <button
                type="button"
                onClick={addTeacherRow}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal/30 bg-softblue px-3 py-1.5 text-xs font-semibold text-teal hover:bg-teal hover:text-white dark:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                {uiLang === 'ta' ? 'ஆசிரியர் சேர்க்க' : 'Add Teacher Row'}
              </button>
            </div>

            <div className="grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {(
                [
                  ['hm', 'த.ஆ.'],
                  ['tamilTeacher', 'தமிழ் ஆ.'],
                  ['craftTeacher', 'கைதொ.ஆ.'],
                  ['physicalEd', 'உ.க.ஆ.'],
                  ['sgt', 'இ.நி.ஆ.'],
                  ['others', 'இதரர்'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className={labelCls}>{label}</label>
                  <NumericInput
                    value={data.workingTeachersCounts[key]}
                    onChange={(val) => updateWorkingTeacherCount(key, val)}
                    placeholder="0"
                    className={inputCls}
                  />
                </div>
              ))}
              <div>
                <label className="mb-1 block text-xs font-bold text-teal font-tamil">மொத்தம்</label>
                <input
                  type="text"
                  readOnly
                  value={workingTeacherTotal}
                  className={`${inputCls} bg-softblue font-bold text-teal dark:bg-slate-800`}
                />
              </div>
            </div>

            {data.teacherDetails.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300">
                {uiLang === 'ta'
                  ? 'ஆசிரியர் விவரங்கள் இல்லை. மேலே உள்ள பொத்தானை அழுத்தி சேர்க்கவும்.'
                  : 'No teachers in list. Click Add Teacher Row to add staff.'}
              </div>
            ) : (
              <div className="space-y-4">
                {data.teacherDetails.map((teacher, idx) => (
                  <div
                    key={teacher.id}
                    className="space-y-3 rounded-xl border border-slate-200 bg-softblue/30 p-4 dark:border-slate-700 dark:bg-slate-800/50"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200/70 pb-2 dark:border-slate-700">
                      <span className="text-xs font-bold text-slate-900 font-tamil dark:text-white">
                        வரிசை எண் {idx + 1} {teacher.name ? `— ${teacher.name}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeTeacherRow(idx)}
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {uiLang === 'ta' ? 'நீக்கு' : 'Remove'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className={labelCls}>ஆசிரியர் பெயர்</label>
                        <TamilPhoneticInput
                          value={teacher.name}
                          onChange={(v) => updateTeacherRow(idx, { name: v })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>பதவி</label>
                        <TamilPhoneticInput
                          value={teacher.designation}
                          onChange={(v) => updateTeacherRow(idx, { designation: v })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>கிரேடு</label>
                        <TamilPhoneticInput
                          value={teacher.grade}
                          onChange={(v) => updateTeacherRow(idx, { grade: v })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>ஆண் / பெண்</label>
                        <select
                          value={teacher.gender}
                          onChange={(e) =>
                            updateTeacherRow(idx, {
                              gender: e.target.value as TeacherRosterRow['gender'],
                            })
                          }
                          className={inputCls}
                        >
                          <option value="">தேர்வு செய்க</option>
                          <option value="ஆண்">ஆண்</option>
                          <option value="பெண்">பெண்</option>
                          <option value="மற்றவை">மற்றவை</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>மதம்</label>
                        <TamilPhoneticInput
                          value={teacher.religion}
                          onChange={(v) => updateTeacherRow(idx, { religion: v })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>ஜாதி</label>
                        <TamilPhoneticInput
                          value={teacher.caste}
                          onChange={(v) => updateTeacherRow(idx, { caste: v })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>SC / SC-A / ST / BC / BC-M / MBC / DNC / OC</label>
                        <input
                          type="text"
                          value={teacher.community}
                          onChange={(e) => updateTeacherRow(idx, { community: e.target.value })}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>நடத்தும் வகுப்பு</label>
                        <input
                          type="text"
                          value={teacher.classesHandled}
                          onChange={(e) =>
                            updateTeacherRow(idx, { classesHandled: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>நிரந்தரமா? / தற்காலிகமா?</label>
                        <select
                          value={teacher.appointmentType}
                          onChange={(e) =>
                            updateTeacherRow(idx, {
                              appointmentType: e.target
                                .value as TeacherRosterRow['appointmentType'],
                            })
                          }
                          className={inputCls}
                        >
                          <option value="">தேர்வு செய்க</option>
                          <option value="நிரந்தரம்">நிரந்தரம்</option>
                          <option value="தற்காலிகம்">தற்காலிகம்</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>பிறந்த தேதி</label>
                        <input
                          type="date"
                          value={teacher.dateOfBirth}
                          onChange={(e) =>
                            updateTeacherRow(idx, { dateOfBirth: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>முதலில் பணியில் சேர்ந்த தேதி</label>
                        <input
                          type="date"
                          value={teacher.firstJoiningDate}
                          onChange={(e) =>
                            updateTeacherRow(idx, { firstJoiningDate: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>இப்பள்ளியில் சேர்ந்த தேதி</label>
                        <input
                          type="date"
                          value={teacher.schoolJoiningDate}
                          onChange={(e) =>
                            updateTeacherRow(idx, { schoolJoiningDate: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>பொதுக் கல்வி</label>
                        <input
                          type="text"
                          value={teacher.generalQualification}
                          onChange={(e) =>
                            updateTeacherRow(idx, { generalQualification: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>தொழிற் கல்வி</label>
                        <input
                          type="text"
                          value={teacher.professionalQualification}
                          onChange={(e) =>
                            updateTeacherRow(idx, {
                              professionalQualification: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>பிற பயிற்சிகள்</label>
                        <TamilPhoneticInput
                          value={teacher.otherTrainings}
                          onChange={(v) => updateTeacherRow(idx, { otherTrainings: v })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>மருத்துவ / ஈட்டிய விடுப்பு விபரம்</label>
                        <TamilPhoneticInput
                          value={teacher.leaveDetails}
                          onChange={(v) => updateTeacherRow(idx, { leaveDetails: v })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>சேமநலநிதி சந்தா எண்</label>
                        <input
                          type="text"
                          value={teacher.gpfAccountNo}
                          onChange={(e) =>
                            updateTeacherRow(idx, { gpfAccountNo: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>சேமநலநிதி சந்தா தொகை ரூ.</label>
                        <input
                          type="text"
                          value={teacher.gpfSubscription}
                          onChange={(e) =>
                            updateTeacherRow(idx, { gpfSubscription: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>ஆயுள் காப்பீடு பாலிசி எண்</label>
                        <input
                          type="text"
                          value={teacher.licPolicyNo}
                          onChange={(e) =>
                            updateTeacherRow(idx, { licPolicyNo: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>ஆயுள் காப்பீடு தொகை ரூ.</label>
                        <input
                          type="text"
                          value={teacher.licAmount}
                          onChange={(e) =>
                            updateTeacherRow(idx, { licAmount: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>அடிப்படை ஊதியம்</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={teacher.basicPay}
                          onChange={(e) =>
                            updateTeacherRow(idx, { basicPay: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>குடியிருக்கும் ஊர்</label>
                        <TamilPhoneticInput
                          value={teacher.residentialPlace}
                          onChange={(v) => updateTeacherRow(idx, { residentialPlace: v })}
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <label className={labelCls}>குறிப்பு</label>
                        <TamilPhoneticInput
                          value={teacher.remarks}
                          onChange={(v) => updateTeacherRow(idx, { remarks: v })}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Page 4 - மாணவர் வருகை பற்றிய விபரம் */}
        {step === 3 && (
          <div className="space-y-6">
            {/* Step 3A: Clear Class & Individual Section Fields Box */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-bold text-slate-900 font-tamil dark:text-white">
                    வகுப்பு மற்றும் பிரிவுகள் அமைப்பு
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextUnused =
                      ROMAN_CLASSES.find(
                        (r) => !classConfigs.some((c) => c.className === r)
                      ) || 'I';
                    setModalClassName(nextUnused);
                    setModalSectionCountText('1');
                    setShowAddClassModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal/90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {uiLang === 'ta' ? 'வகுப்பு சேர்க்க' : 'Add Class'}
                </button>
              </div>

              <p className="text-xs text-slate-700 font-tamil dark:text-slate-300">
                {uiLang === 'ta'
                  ? 'ஒவ்வொரு வகுப்பிற்கும் பிரிவுகளின் எண்ணிக்கை மற்றும் பிரிவு 1, பிரிவு 2 பெயர்களைத் தனித்தனியாக உள்ளிடவும்.'
                  : 'Set the section count and enter each section name separately (Section 1, Section 2, ...).'}
              </p>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {classConfigs.map((cfg, cIdx) => (
                  <div
                    key={cfg.className}
                    className="rounded-xl border border-slate-200 bg-softblue/40 p-4 space-y-3 dark:border-slate-700 dark:bg-slate-800/60"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200/80 pb-2 dark:border-slate-700">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        வகுப்பு {cfg.className}
                      </span>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                            பிரிவுகள்:
                          </span>
                          <SectionCountBox
                            value={cfg.sections.length}
                            onCommit={(val) => updateClassSectionCount(cIdx, val)}
                            className="w-12 rounded-md border border-slate-300 bg-white px-2 py-1 text-center text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeClassConfig(cIdx)}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          {uiLang === 'ta' ? 'நீக்கு' : 'Remove'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {cfg.sections.map((secName, sIdx) => (
                        <div key={`${cfg.className}-sec-${sIdx}`}>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                            {uiLang === 'ta' ? `பிரிவு ${sIdx + 1}` : `Section ${sIdx + 1}`}
                          </label>
                          <input
                            type="text"
                            value={secName}
                            onChange={(e) =>
                              updateClassSectionName(cIdx, sIdx, e.target.value)
                            }
                            placeholder={cfg.sections.length > 1 ? String.fromCharCode(65 + sIdx) : '-'}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Step 3B: Fixed Data-Entry Table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-bold text-slate-900 font-tamil dark:text-white">
                மாணவர் வருகை பற்றிய விபரம் (பக்கம் 4)
              </h2>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full border-collapse text-center text-[11px]">
                  <thead className="bg-softblue text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                    <tr>
                      <th className="border border-slate-300 p-1.5 dark:border-slate-700" rowSpan={3}>
                        வகுப்பு
                      </th>
                      <th className="border border-slate-300 p-1.5 dark:border-slate-700" rowSpan={3}>
                        பிரிவு
                      </th>
                      <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={2} rowSpan={2}>
                        துவக்கத்தில்
                      </th>
                      <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={2} rowSpan={2}>
                        சேர்ந்தவர்
                      </th>
                      <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={2} rowSpan={2}>
                        விட்டவர்
                      </th>
                      <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={2} rowSpan={2}>
                        முடிவில்
                      </th>
                      <th className="border border-slate-300 p-1 dark:border-slate-700" colSpan={2} rowSpan={2}>
                        சராசரி ஆஜர்
                      </th>
                      {(['SC', 'SC-A', 'ST', 'BC / BC-M', 'MBC', 'DNC / OC'] as const).map((c) => (
                        <th
                          key={c}
                          className="border border-slate-300 p-1 dark:border-slate-700"
                          colSpan={4}
                        >
                          {c}
                        </th>
                      ))}
                      <th className="border border-slate-300 p-1 dark:border-slate-700" rowSpan={3}>
                        குறிப்பு
                      </th>
                    </tr>
                    <tr>
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <React.Fragment key={idx}>
                          <th className="border border-slate-300 p-0.5 dark:border-slate-700" colSpan={2}>
                            பதிவு
                          </th>
                          <th className="border border-slate-300 p-0.5 dark:border-slate-700" colSpan={2}>
                            வருகை
                          </th>
                        </React.Fragment>
                      ))}
                    </tr>
                    <tr>
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <React.Fragment key={`m-${idx}`}>
                          <th className="border border-slate-300 p-0.5 dark:border-slate-700">ஆண்</th>
                          <th className="border border-slate-300 p-0.5 dark:border-slate-700">பெண்</th>
                        </React.Fragment>
                      ))}
                      {Array.from({ length: 12 }).map((_, idx) => (
                        <React.Fragment key={`c-${idx}`}>
                          <th className="border border-slate-300 p-0.5 dark:border-slate-700">ஆ</th>
                          <th className="border border-slate-300 p-0.5 dark:border-slate-700">பெ</th>
                        </React.Fragment>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.studentAttendance.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="border border-slate-300 px-2 py-1 font-bold text-slate-900 dark:border-slate-700 dark:text-white">
                          {row.className}
                        </td>
                        <td className="border border-slate-300 px-2 py-1 font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-200">
                          {row.sectionName || '-'}
                        </td>
                        {(
                          [
                            'openingBoys',
                            'openingGirls',
                            'admittedBoys',
                            'admittedGirls',
                            'leftBoys',
                            'leftGirls',
                            'closingBoys',
                            'closingGirls',
                            'avgAttendanceBoys',
                            'avgAttendanceGirls',
                          ] as const
                        ).map((field) => (
                          <td
                            key={field}
                            className="border border-slate-300 p-0.5 dark:border-slate-700"
                          >
                            <NumericInput
                              value={row[field]}
                              onChange={(val) => updateStudentRow(idx, { [field]: val })}
                              placeholder="0"
                              className={`w-11 rounded border border-slate-300 px-0.5 py-0.5 text-center ${
                                field.startsWith('closing') ? 'bg-softblue/60 font-semibold' : ''
                              }`}
                            />
                          </td>
                        ))}

                        {(['sc', 'sca', 'st', 'bcBcm', 'mbc', 'dncOc'] as const).map((comm) =>
                          (['regBoys', 'regGirls', 'attBoys', 'attGirls'] as const).map((sub) => (
                            <td
                              key={`${comm}-${sub}`}
                              className="border border-slate-300 p-0.5 dark:border-slate-700"
                            >
                              <NumericInput
                                value={row[comm][sub]}
                                onChange={(val) =>
                                  updateStudentRow(idx, {
                                    [comm]: {
                                      ...row[comm],
                                      [sub]: val,
                                    },
                                  })
                                }
                                placeholder="0"
                                className="w-10 rounded border border-slate-300 px-0.5 py-0.5 text-center"
                              />
                            </td>
                          ))
                        )}

                        <td className="border border-slate-300 p-0.5 dark:border-slate-700">
                          <input
                            type="text"
                            value={row.remarks}
                            onChange={(e) => updateStudentRow(idx, { remarks: e.target.value })}
                            className="w-24 rounded border border-slate-300 px-1 py-0.5"
                          />
                        </td>
                      </tr>
                    ))}

                    {/* மொத்தம் Row */}
                    <tr className="bg-softblue font-bold text-teal dark:bg-slate-800">
                      <td className="border border-slate-300 p-1.5 dark:border-slate-700" colSpan={2}>
                        மொத்தம்
                      </td>
                      <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals.openingBoys}</td>
                      <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals.openingGirls}</td>
                      <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals.admittedBoys}</td>
                      <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals.admittedGirls}</td>
                      <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals.leftBoys}</td>
                      <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals.leftGirls}</td>
                      <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals.closingBoys}</td>
                      <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals.closingGirls}</td>
                      <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals.avgAttendanceBoys}</td>
                      <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals.avgAttendanceGirls}</td>
                      {(['sc', 'sca', 'st', 'bcBcm', 'mbc', 'dncOc'] as const).map((comm) => (
                        <React.Fragment key={`tot-${comm}`}>
                          <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals[comm].regBoys}</td>
                          <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals[comm].regGirls}</td>
                          <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals[comm].attBoys}</td>
                          <td className="border border-slate-300 p-1 dark:border-slate-700">{studentTotals[comm].attGirls}</td>
                        </React.Fragment>
                      ))}
                      <td className="border border-slate-300 p-1 dark:border-slate-700" />
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Footer: இடம் & தேதி */}
              <div className="grid max-w-xl grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
                <div>
                  <label className={labelCls}>இடம்</label>
                  <TamilPhoneticInput
                    value={data.declarationPlace}
                    onChange={(v) => setData({ ...data, declarationPlace: v })}
                  />
                </div>
                <div>
                  <label className={labelCls}>தேதி</label>
                  <input
                    type="date"
                    value={data.declarationDate}
                    onChange={(e) => setData({ ...data, declarationDate: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add Class Modal */}
      {showAddClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 font-tamil dark:text-white">
                {uiLang === 'ta' ? 'புதிய வகுப்பு சேர்க்க' : 'Add Class'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddClassModal(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddClassSubmit} className="mt-4 space-y-4">
              <div>
                <label className={labelCls}>
                  {uiLang === 'ta' ? 'எந்த வகுப்பு?' : 'Which Class?'}
                </label>
                <select
                  value={modalClassName}
                  onChange={(e) => setModalClassName(e.target.value)}
                  className={inputCls}
                >
                  {ROMAN_CLASSES.map((r) => (
                    <option key={r} value={r}>
                      வகுப்பு {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>
                  {uiLang === 'ta' ? 'எத்தனை பிரிவுகள்?' : 'How many sections?'}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={modalSectionCountText}
                  onChange={(e) =>
                    setModalSectionCountText(e.target.value.replace(/[^0-9]/g, ''))
                  }
                  onWheel={(e) => (e.currentTarget as HTMLInputElement).blur()}
                  placeholder="1"
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddClassModal(false)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-navy hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  {uiLang === 'ta' ? 'ரத்து' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal px-4 py-2 text-xs font-semibold text-white hover:bg-teal/90"
                >
                  {uiLang === 'ta' ? 'சேர்க்க' : 'Add Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Common Sticky Footer */}
      <footer className="sticky bottom-0 z-20 border-t border-slate-200 bg-white/95 px-6 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <CommonTypingBar saveStatusText={lastSavedText} />

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {uiLang === 'ta' ? 'முந்தைய' : 'Previous'}
            </button>

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(3, s + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-2 text-xs font-semibold text-white hover:bg-teal/90"
              >
                {uiLang === 'ta' ? 'அடுத்த பக்கம்' : 'Next Page'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onPreview(data)}
                className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-2 text-xs font-semibold text-white shadow hover:bg-navy/90"
              >
                <Eye className="h-4 w-4" />
                {uiLang === 'ta' ? 'முன்னோட்டம்' : 'Preview'}
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
