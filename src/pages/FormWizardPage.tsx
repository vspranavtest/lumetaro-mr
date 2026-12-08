import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import type {
  ClassEnrolmentRow,
  MonthlyReturnData,
  TeacherAttendanceRow,
} from '../types/mr';
import { saveLocalDraft } from '../lib/db';
import { TamilPhoneticInput } from '../components/TamilPhoneticInput';
import { TAMIL_MONTHS, sumClassRow } from '../data/mrDefaults';

interface FormWizardPageProps {
  initialData: MonthlyReturnData;
  onBackToDashboard: () => void;
  onPreview: (data: MonthlyReturnData) => void;
}

const STEPS = [
  { id: 1, title: 'Front Left (Page 1)', subtitle: 'School Info & Enrolment' },
  { id: 2, title: 'Front Right (Page 2)', subtitle: 'Teachers & Attendance / Pay' },
  { id: 3, title: 'Back Top (Page 3)', subtitle: 'Mid-Day Meal & Nutrition' },
  { id: 4, title: 'Back Bottom (Page 4)', subtitle: 'Schemes, SMC & Declaration' },
];

export const FormWizardPage: React.FC<FormWizardPageProps> = ({
  initialData,
  onBackToDashboard,
  onPreview,
}) => {
  const [data, setData] = useState<MonthlyReturnData>(initialData);
  const [step, setStep] = useState(1);
  const [lastSavedText, setLastSavedText] = useState('Auto-saved locally');

  // Auto-save every 2 seconds into local IndexedDB (zero server calls)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!data.isSample) {
        saveLocalDraft(data).then(() => {
          setLastSavedText(`Saved locally at ${new Date().toLocaleTimeString()}`);
        });
      } else {
        setLastSavedText('Sample Demo Mode (local only)');
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [data]);

  const updateClassRow = (index: number, patch: Partial<ClassEnrolmentRow>) => {
    setData((prev) => ({
      ...prev,
      classEnrolment: prev.classEnrolment.map((row, idx) =>
        idx === index ? { ...row, ...patch } : row
      ),
    }));
  };

  const updateTeacherRow = (index: number, patch: Partial<TeacherAttendanceRow>) => {
    setData((prev) => ({
      ...prev,
      teacherAttendance: prev.teacherAttendance.map((row, idx) => {
        if (idx !== index) return row;
        const merged = { ...row, ...patch };
        if ('grossPay' in patch || 'deductions' in patch) {
          merged.netPay = Math.max(0, (merged.grossPay || 0) - (merged.deductions || 0));
        }
        return merged;
      }),
    }));
  };

  const addTeacherRow = () => {
    setData((prev) => ({
      ...prev,
      teacherAttendance: [
        ...prev.teacherAttendance,
        {
          id: `ta-${Date.now()}`,
          name: '',
          designation: 'இடைநிலை ஆசிரியர் (SGT)',
          ifhrmsId: '',
          daysPresent: prev.totalWorkingDays,
          casualLeave: 0,
          earnedLeave: 0,
          medicalLeave: 0,
          otherLeave: 0,
          grossPay: 0,
          deductions: 0,
          netPay: 0,
          remarks: '',
        },
      ],
    }));
  };

  const removeTeacherRow = (index: number) => {
    setData((prev) => ({
      ...prev,
      teacherAttendance: prev.teacherAttendance.filter((_, idx) => idx !== index),
    }));
  };

  const grandTotals = data.classEnrolment.reduce(
    (acc, row) => {
      const s = sumClassRow(row);
      acc.boys += s.boys;
      acc.girls += s.girls;
      acc.total += s.total;
      return acc;
    },
    { boys: 0, girls: 0, total: 0 }
  );

  return (
    <div className="min-h-screen bg-softblue pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-navy hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </button>
            <div>
              <h1 className="text-sm font-bold text-navy">
                Monthly Return (MR) — {data.month} {data.year}
                {data.isSample ? ' (Sample Demo)' : ''}
              </h1>
              <p className="flex items-center gap-1 text-[11px] text-teal">
                <CheckCircle2 className="h-3 w-3" />
                {lastSavedText}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onPreview(data)}
            className="inline-flex items-center gap-2 rounded-xl bg-teal px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal/90"
          >
            <Eye className="h-4 w-4" />
            Preview Full MR Form (4 Legal Pages)
          </button>
        </div>

        {/* 4-Step Navigation */}
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-2 px-6 pb-3 md:grid-cols-4">
          {STEPS.map((s) => {
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? 'border-teal bg-teal text-white shadow-sm'
                    : 'border-slate-200 bg-softblue/50 text-navy hover:bg-softblue'
                }`}
              >
                <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">
                  Step {s.id}: {s.title}
                </div>
                <div className="text-xs font-semibold">{s.subtitle}</div>
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-6xl px-6">
        {/* STEP 1: Front Left (Page 1) */}
        {step === 1 && (
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-navy font-tamil">
              பகுதி 1: பள்ளி விவரங்கள் &amp; வகுப்பு வாரியான மாணவர் எண்ணிக்கை (Front Left — Page 1)
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Return Month (மாதம்)
                </label>
                <select
                  value={data.month}
                  onChange={(e) => setData({ ...data, month: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy focus:border-teal focus:outline-none"
                >
                  {TAMIL_MONTHS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Year (ஆண்டு)
                </label>
                <input
                  type="text"
                  value={data.year}
                  onChange={(e) => setData({ ...data, year: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy focus:border-teal focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  UDISE Code
                </label>
                <input
                  type="text"
                  value={data.udiseCode}
                  onChange={(e) => setData({ ...data, udiseCode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy focus:border-teal focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Total Working Days (வேலை நாட்கள்)
                </label>
                <input
                  type="number"
                  min={0}
                  max={31}
                  value={data.totalWorkingDays}
                  onChange={(e) =>
                    setData({ ...data, totalWorkingDays: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy focus:border-teal focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  School Name (பள்ளியின் பெயர்)
                </label>
                <TamilPhoneticInput
                  value={data.schoolName}
                  onChange={(v) => setData({ ...data, schoolName: v })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Block &amp; District (ஒன்றியம் &amp; மாவட்டம்)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <TamilPhoneticInput
                    value={data.block}
                    onChange={(v) => setData({ ...data, block: v })}
                    placeholder="Block"
                  />
                  <TamilPhoneticInput
                    value={data.district}
                    onChange={(v) => setData({ ...data, district: v })}
                    placeholder="District"
                  />
                </div>
              </div>
            </div>

            {/* Class-wise Enrolment Table */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold text-navy">
                  Class-wise Enrolment &amp; Attendance (Auto-Totals)
                </h3>
                <span className="rounded-full bg-softblue px-3 py-1 text-xs font-bold text-teal">
                  Total Students: {grandTotals.total} (Boys: {grandTotals.boys}, Girls:{' '}
                  {grandTotals.girls})
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-center text-xs">
                  <thead className="bg-softblue text-navy">
                    <tr>
                      <th className="p-2 text-left">Class</th>
                      <th className="p-2">OC (B/G)</th>
                      <th className="p-2">BC (B/G)</th>
                      <th className="p-2">MBC (B/G)</th>
                      <th className="p-2">SC (B/G)</th>
                      <th className="p-2">ST (B/G)</th>
                      <th className="p-2">Total (B/G/All)</th>
                      <th className="p-2">Att. Days (B/G)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.classEnrolment.map((row, idx) => {
                      const s = sumClassRow(row);
                      return (
                        <tr key={row.className} className="hover:bg-slate-50">
                          <td className="p-2 text-left font-bold text-navy">{row.className}</td>
                          {(
                            [
                              ['boysOC', 'girlsOC'],
                              ['boysBC', 'girlsBC'],
                              ['boysMBC', 'girlsMBC'],
                              ['boysSC', 'girlsSC'],
                              ['boysST', 'girlsST'],
                            ] as const
                          ).map(([bKey, gKey]) => (
                            <td key={bKey} className="p-1.5">
                              <div className="flex items-center justify-center gap-1">
                                <input
                                  type="number"
                                  min={0}
                                  value={row[bKey]}
                                  onChange={(e) =>
                                    updateClassRow(idx, {
                                      [bKey]: Number(e.target.value) || 0,
                                    })
                                  }
                                  className="w-11 rounded border border-slate-300 px-1 py-1 text-center"
                                />
                                <input
                                  type="number"
                                  min={0}
                                  value={row[gKey]}
                                  onChange={(e) =>
                                    updateClassRow(idx, {
                                      [gKey]: Number(e.target.value) || 0,
                                    })
                                  }
                                  className="w-11 rounded border border-slate-300 px-1 py-1 text-center"
                                />
                              </div>
                            </td>
                          ))}
                          <td className="p-2 font-bold text-teal">
                            {s.boys} / {s.girls} / {s.total}
                          </td>
                          <td className="p-1.5">
                            <div className="flex items-center justify-center gap-1">
                              <input
                                type="number"
                                min={0}
                                value={row.totalAttendanceBoys}
                                onChange={(e) =>
                                  updateClassRow(idx, {
                                    totalAttendanceBoys: Number(e.target.value) || 0,
                                  })
                                }
                                className="w-14 rounded border border-slate-300 px-1 py-1 text-center"
                              />
                              <input
                                type="number"
                                min={0}
                                value={row.totalAttendanceGirls}
                                onChange={(e) =>
                                  updateClassRow(idx, {
                                    totalAttendanceGirls: Number(e.target.value) || 0,
                                  })
                                }
                                className="w-14 rounded border border-slate-300 px-1 py-1 text-center"
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Front Right (Page 2) */}
        {step === 2 && (
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-navy font-tamil">
                பகுதி 2: ஆசிரியர் வருகை &amp; ஊதிய விவரம் (Front Right — Page 2)
              </h2>
              <button
                type="button"
                onClick={addTeacherRow}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal/30 bg-softblue px-3 py-1.5 text-xs font-semibold text-teal hover:bg-teal hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Staff Row
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Sanctioned Posts (அனுமதிக்கப்பட்ட பணியிடங்கள்)
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.sanctionedPosts}
                  onChange={(e) =>
                    setData({ ...data, sanctionedPosts: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Working Posts (பணிபுரிவோர்)
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.workingPosts}
                  onChange={(e) =>
                    setData({ ...data, workingPosts: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Vacant Posts (காலியிடங்கள்)
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.vacantPosts}
                  onChange={(e) =>
                    setData({ ...data, vacantPosts: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy"
                />
              </div>
            </div>

            <div className="space-y-4">
              {data.teacherAttendance.map((row, idx) => (
                <div
                  key={row.id}
                  className="rounded-xl border border-slate-200 bg-softblue/30 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy">Staff #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeTeacherRow(idx)}
                      className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] text-mutedgrey">Name</label>
                      <TamilPhoneticInput
                        value={row.name}
                        onChange={(v) => updateTeacherRow(idx, { name: v })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-mutedgrey">Designation</label>
                      <TamilPhoneticInput
                        value={row.designation}
                        onChange={(v) => updateTeacherRow(idx, { designation: v })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-mutedgrey">IFHRMS ID</label>
                      <input
                        type="text"
                        value={row.ifhrmsId}
                        onChange={(e) => updateTeacherRow(idx, { ifhrmsId: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
                    <div>
                      <label className="mb-1 block text-[11px] text-mutedgrey">Days Present</label>
                      <input
                        type="number"
                        min={0}
                        value={row.daysPresent}
                        onChange={(e) =>
                          updateTeacherRow(idx, { daysPresent: Number(e.target.value) || 0 })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-mutedgrey">CL</label>
                      <input
                        type="number"
                        min={0}
                        value={row.casualLeave}
                        onChange={(e) =>
                          updateTeacherRow(idx, { casualLeave: Number(e.target.value) || 0 })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-mutedgrey">EL / ML</label>
                      <input
                        type="number"
                        min={0}
                        value={row.earnedLeave}
                        onChange={(e) =>
                          updateTeacherRow(idx, { earnedLeave: Number(e.target.value) || 0 })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-mutedgrey">Gross Pay (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={row.grossPay}
                        onChange={(e) =>
                          updateTeacherRow(idx, { grossPay: Number(e.target.value) || 0 })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-mutedgrey">Deductions (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={row.deductions}
                        onChange={(e) =>
                          updateTeacherRow(idx, { deductions: Number(e.target.value) || 0 })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-mutedgrey">Net Pay (₹)</label>
                      <input
                        type="number"
                        readOnly
                        value={row.netPay}
                        className="w-full rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-sm font-semibold text-teal"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] text-mutedgrey">Remarks (குறிப்பு)</label>
                    <TamilPhoneticInput
                      value={row.remarks}
                      onChange={(v) => updateTeacherRow(idx, { remarks: v })}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 3: Back Top Half (Page 3) */}
        {step === 3 && (
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-navy font-tamil">
              பகுதி 3: சத்துணவுத் திட்ட விவரங்கள் (Back Top Half — Page 3)
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Organizer Name (சத்துணவு அமைப்பாளர்)
                </label>
                <TamilPhoneticInput
                  value={data.midDayMeal.organizerName}
                  onChange={(v) =>
                    setData({ ...data, midDayMeal: { ...data.midDayMeal, organizerName: v } })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Beneficiaries Enrolled (பயனாளிகள்)
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.midDayMeal.beneficiariesEnrolled}
                  onChange={(e) =>
                    setData({
                      ...data,
                      midDayMeal: {
                        ...data.midDayMeal,
                        beneficiariesEnrolled: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Total Meals Served (வழங்கப்பட்ட உணவு)
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.midDayMeal.mealsServedTotal}
                  onChange={(e) =>
                    setData({
                      ...data,
                      midDayMeal: {
                        ...data.midDayMeal,
                        mealsServedTotal: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Rice Opening Balance (Kg)
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.midDayMeal.riceOpeningKg}
                  onChange={(e) =>
                    setData({
                      ...data,
                      midDayMeal: {
                        ...data.midDayMeal,
                        riceOpeningKg: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Rice Received (Kg)
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.midDayMeal.riceReceivedKg}
                  onChange={(e) =>
                    setData({
                      ...data,
                      midDayMeal: {
                        ...data.midDayMeal,
                        riceReceivedKg: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Rice Consumed (Kg)
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.midDayMeal.riceConsumedKg}
                  onChange={(e) =>
                    setData({
                      ...data,
                      midDayMeal: {
                        ...data.midDayMeal,
                        riceConsumedKg: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Dal Consumed (Kg)
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.midDayMeal.dalConsumedKg}
                  onChange={(e) =>
                    setData({
                      ...data,
                      midDayMeal: {
                        ...data.midDayMeal,
                        dalConsumedKg: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Oil Consumed (Litres)
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.midDayMeal.oilConsumedLitres}
                  onChange={(e) =>
                    setData({
                      ...data,
                      midDayMeal: {
                        ...data.midDayMeal,
                        oilConsumedLitres: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Eggs Distributed (முட்டைகள்)
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.midDayMeal.eggsDistributed}
                  onChange={(e) =>
                    setData({
                      ...data,
                      midDayMeal: {
                        ...data.midDayMeal,
                        eggsDistributed: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Back Bottom Half (Page 4) */}
        {step === 4 && (
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-navy font-tamil">
              பகுதி 4: நலத்திட்டங்கள், SMC &amp; உறுதிமொழி (Back Bottom Half — Page 4)
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Textbooks Distributed (பாடநூல்கள்)
                </label>
                <TamilPhoneticInput
                  value={data.schemes.textbooksDistributed}
                  onChange={(v) =>
                    setData({ ...data, schemes: { ...data.schemes, textbooksDistributed: v } })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Notebooks Distributed (நோட்டுப் புத்தகங்கள்)
                </label>
                <TamilPhoneticInput
                  value={data.schemes.notebooksDistributed}
                  onChange={(v) =>
                    setData({ ...data, schemes: { ...data.schemes, notebooksDistributed: v } })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Uniforms Distributed (சீருடைகள்)
                </label>
                <TamilPhoneticInput
                  value={data.schemes.uniformsDistributed}
                  onChange={(v) =>
                    setData({ ...data, schemes: { ...data.schemes, uniformsDistributed: v } })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  School Bags / Bicycles (புத்தகப் பை / மிதிவண்டி)
                </label>
                <TamilPhoneticInput
                  value={data.schemes.bicyclesOrBags}
                  onChange={(v) =>
                    setData({ ...data, schemes: { ...data.schemes, bicyclesOrBags: v } })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  SMC Meeting Date (பள்ளி மேலாண்மைக் குழு கூட்டம்)
                </label>
                <input
                  type="date"
                  value={data.schemes.smcMeetingDate}
                  onChange={(e) =>
                    setData({
                      ...data,
                      schemes: { ...data.schemes, smcMeetingDate: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  SMC Members Present
                </label>
                <input
                  type="number"
                  min={0}
                  value={data.schemes.smcMembersPresent}
                  onChange={(e) =>
                    setData({
                      ...data,
                      schemes: {
                        ...data.schemes,
                        smcMembersPresent: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-mutedgrey">
                Inspection &amp; General Remarks (ஆய்வு மற்றும் பொதுக் குறிப்புகள்)
              </label>
              <TamilPhoneticInput
                multiline
                rows={3}
                value={data.schemes.inspectionRemarks}
                onChange={(v) =>
                  setData({ ...data, schemes: { ...data.schemes, inspectionRemarks: v } })
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Headmaster Name (தலைமை ஆசிரியர்)
                </label>
                <TamilPhoneticInput
                  value={data.headmasterName}
                  onChange={(v) => setData({ ...data, headmasterName: v })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Place (இடம்)
                </label>
                <TamilPhoneticInput
                  value={data.declarationPlace}
                  onChange={(v) => setData({ ...data, declarationPlace: v })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Date (நாள்)
                </label>
                <input
                  type="date"
                  value={data.declarationDate}
                  onChange={(e) => setData({ ...data, declarationDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* Bottom Wizard Navigation */}
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-slate-50 disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous Section
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal/90"
            >
              Next Section
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onPreview(data)}
              className="inline-flex items-center gap-2 rounded-xl bg-navy px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-navy/90"
            >
              <Eye className="h-4 w-4" />
              Preview Full MR Form (4 Legal Pages)
            </button>
          )}
        </div>
      </main>
    </div>
  );
};
