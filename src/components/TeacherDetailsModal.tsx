import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Save } from 'lucide-react';
import type { SchoolCategory, SchoolProfile, TeacherRosterRow } from '../types/mr';
import { createEmptyTeacherRow, ROMAN_CLASSES } from '../data/mrDefaults';
import { useUiLang } from '../lib/usageAndTheme';
import { TamilPhoneticInput } from './TamilPhoneticInput';
import { CommonTypingBar } from './CommonTypingBar';

interface TeacherDetailsModalProps {
  open: boolean;
  initialProfile: SchoolProfile;
  onClose: () => void;
  onSave: (updated: SchoolProfile) => Promise<void>;
}

export const TeacherDetailsModal: React.FC<TeacherDetailsModalProps> = ({
  open,
  initialProfile,
  onClose,
  onSave,
}) => {
  const [uiLang] = useUiLang();
  const [profile, setProfile] = useState<SchoolProfile>(initialProfile);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setProfile({
        ...initialProfile,
        teachers: (initialProfile.teachers || []).map((t, idx) => ({
          ...createEmptyTeacherRow(idx),
          ...t,
        })),
      });
      setError(null);
    }
  }, [open, initialProfile]);

  if (!open) return null;

  const addTeacherRow = () => {
    setProfile((prev) => ({
      ...prev,
      teachers: [...prev.teachers, createEmptyTeacherRow(prev.teachers.length)],
    }));
  };

  const updateTeacher = (id: string, patch: Partial<TeacherRosterRow>) => {
    setProfile((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const removeTeacher = (id: string) => {
    setProfile((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== id),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave(profile);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save teacher details.');
    } finally {
      setSaving(false);
    }
  };

  const labelCls = 'mb-1 block text-xs font-semibold text-slate-800 dark:text-slate-200 font-tamil';
  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-3 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-[96vw] max-w-7xl flex-col rounded-2xl bg-white shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 font-tamil dark:text-white">
              {uiLang === 'ta'
                ? 'ஆசிரியர் & பள்ளி விவரங்கள்'
                : 'Manage Teachers & School Details'}
            </h2>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-tamil">
              {uiLang === 'ta'
                ? 'அனைத்து விவரங்களும் கட்டாயமில்லை — காலியாக உள்ளவற்றை அறிக்கை நிரப்பும்போது பூர்த்தி செய்யலாம்.'
                : 'All teacher fields are optional — any blank field can be filled manually during MR entry.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-navy dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300">
                {error}
              </div>
            )}

            {/* School Info */}
            <div>
              <h3 className="mb-3 text-sm font-bold text-slate-900 font-tamil dark:text-white">
                {uiLang === 'ta' ? 'பள்ளி அடிப்படை விவரங்கள்' : 'School Fixed Details'}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className={labelCls}>பள்ளி வகை</label>
                  <select
                    value={profile.schoolCategory || 'தொடக்கப்பள்ளி'}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        schoolCategory: e.target.value as SchoolCategory,
                      })
                    }
                    className={inputClass}
                  >
                    <option value="தொடக்கப்பள்ளி">தொடக்கப்பள்ளி (I – V)</option>
                    <option value="நடுநிலைப்பள்ளி">நடுநிலைப்பள்ளி (I – VIII)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>பள்ளி ஊர் பெயர்</label>
                  <TamilPhoneticInput
                    value={profile.schoolName}
                    onChange={(v) => setProfile({ ...profile, schoolName: v })}
                    placeholder="எ.கா. புதுர்வயல்"
                  />
                </div>
                <div>
                  <label className={labelCls}>UDISE எண்</label>
                  <input
                    type="text"
                    value={profile.udiseCode}
                    onChange={(e) => setProfile({ ...profile, udiseCode: e.target.value })}
                    placeholder="33290401201"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelCls}>ஒன்றியம்</label>
                  <TamilPhoneticInput
                    value={profile.block}
                    onChange={(v) => setProfile({ ...profile, block: v })}
                  />
                </div>
                <div>
                  <label className={labelCls}>மாவட்டம்</label>
                  <TamilPhoneticInput
                    value={profile.district}
                    onChange={(v) => setProfile({ ...profile, district: v })}
                  />
                </div>
                <div>
                  <label className={labelCls}>தலைமை ஆசிரியர்</label>
                  <TamilPhoneticInput
                    value={profile.headmasterName}
                    onChange={(v) => setProfile({ ...profile, headmasterName: v })}
                  />
                </div>
              </div>
            </div>

            {/* Teacher Roster */}
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-tamil dark:text-white">
                    {uiLang === 'ta'
                      ? `ஆசிரியர்கள் பட்டியல் (${profile.teachers.length})`
                      : `Teacher Roster (${profile.teachers.length})`}
                  </h3>
                  <p className="text-xs text-slate-700 dark:text-slate-300 font-tamil">
                    {uiLang === 'ta'
                      ? 'மாதாந்திர அறிக்கை பக்கம் 2–3ல் இடம்பெறும் ஆசிரியர்களை மட்டும் சேர்க்கவும்.'
                      : 'Add teachers who appear on Pages 2–3 of the Monthly Return.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addTeacherRow}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal/30 bg-softblue px-3.5 py-2 text-xs font-semibold text-teal transition hover:bg-teal hover:text-white dark:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {uiLang === 'ta' ? 'ஆசிரியர் சேர்க்க' : 'Add Teacher'}
                </button>
              </div>

              {profile.teachers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                  {uiLang === 'ta'
                    ? 'ஆசிரியர்கள் இன்னும் சேர்க்கப்படவில்லை.'
                    : 'No teachers added yet.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {profile.teachers.map((teacher, idx) => (
                    <div
                      key={teacher.id}
                      className="space-y-3 rounded-xl border border-slate-200 bg-softblue/40 p-4 dark:border-slate-700 dark:bg-slate-800/60"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200/70 pb-2 dark:border-slate-700">
                        <span className="text-xs font-bold text-slate-900 font-tamil dark:text-white">
                          ஆசிரியர் #{idx + 1} {teacher.name ? `— ${teacher.name}` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeTeacher(teacher.id)}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50"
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
                            onChange={(v) => updateTeacher(teacher.id, { name: v })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>பதவி</label>
                          <TamilPhoneticInput
                            value={teacher.designation}
                            onChange={(v) => updateTeacher(teacher.id, { designation: v })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>கிரேடு</label>
                          <TamilPhoneticInput
                            value={teacher.grade}
                            onChange={(v) => updateTeacher(teacher.id, { grade: v })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>ஆண் / பெண்</label>
                          <select
                            value={teacher.gender}
                            onChange={(e) =>
                              updateTeacher(teacher.id, {
                                gender: e.target.value as TeacherRosterRow['gender'],
                              })
                            }
                            className={inputClass}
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
                            onChange={(v) => updateTeacher(teacher.id, { religion: v })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>ஜாதி</label>
                          <TamilPhoneticInput
                            value={teacher.caste}
                            onChange={(v) => updateTeacher(teacher.id, { caste: v })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>SC / SC-A / ST / BC / BC-M / MBC / DNC / OC</label>
                          <input
                            type="text"
                            value={teacher.community}
                            onChange={(e) =>
                              updateTeacher(teacher.id, { community: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>நடத்தும் வகுப்பு</label>
                          <input
                            type="text"
                            list={`roman-list-${teacher.id}`}
                            value={teacher.classesHandled}
                            onChange={(e) =>
                              updateTeacher(teacher.id, { classesHandled: e.target.value })
                            }
                            placeholder="I முதல் V வரை"
                            className={inputClass}
                          />
                          <datalist id={`roman-list-${teacher.id}`}>
                            {ROMAN_CLASSES.map((r) => (
                              <option key={r} value={`I முதல் ${r} வரை`} />
                            ))}
                          </datalist>
                        </div>

                        <div>
                          <label className={labelCls}>நிரந்தரமா? / தற்காலிகமா?</label>
                          <select
                            value={teacher.appointmentType}
                            onChange={(e) =>
                              updateTeacher(teacher.id, {
                                appointmentType: e.target
                                  .value as TeacherRosterRow['appointmentType'],
                              })
                            }
                            className={inputClass}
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
                              updateTeacher(teacher.id, { dateOfBirth: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>முதலில் பணியில் சேர்ந்த தேதி</label>
                          <input
                            type="date"
                            value={teacher.firstJoiningDate}
                            onChange={(e) =>
                              updateTeacher(teacher.id, { firstJoiningDate: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>இப்பள்ளியில் சேர்ந்த தேதி</label>
                          <input
                            type="date"
                            value={teacher.schoolJoiningDate}
                            onChange={(e) =>
                              updateTeacher(teacher.id, { schoolJoiningDate: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className={labelCls}>பொதுக் கல்வி</label>
                          <input
                            type="text"
                            value={teacher.generalQualification}
                            onChange={(e) =>
                              updateTeacher(teacher.id, { generalQualification: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>தொழிற் கல்வி</label>
                          <input
                            type="text"
                            value={teacher.professionalQualification}
                            onChange={(e) =>
                              updateTeacher(teacher.id, {
                                professionalQualification: e.target.value,
                              })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>பிற பயிற்சிகள்</label>
                          <TamilPhoneticInput
                            value={teacher.otherTrainings}
                            onChange={(v) => updateTeacher(teacher.id, { otherTrainings: v })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>மருத்துவ / ஈட்டிய விடுப்பு விபரம்</label>
                          <TamilPhoneticInput
                            value={teacher.leaveDetails}
                            onChange={(v) => updateTeacher(teacher.id, { leaveDetails: v })}
                          />
                        </div>

                        <div>
                          <label className={labelCls}>சேமநலநிதி சந்தா எண்</label>
                          <input
                            type="text"
                            value={teacher.gpfAccountNo}
                            onChange={(e) =>
                              updateTeacher(teacher.id, { gpfAccountNo: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>சேமநலநிதி சந்தா தொகை ரூ.</label>
                          <input
                            type="text"
                            value={teacher.gpfSubscription}
                            onChange={(e) =>
                              updateTeacher(teacher.id, { gpfSubscription: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>ஆயுள் காப்பீடு பாலிசி எண்</label>
                          <input
                            type="text"
                            value={teacher.licPolicyNo}
                            onChange={(e) =>
                              updateTeacher(teacher.id, { licPolicyNo: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>ஆயுள் காப்பீடு தொகை ரூ.</label>
                          <input
                            type="text"
                            value={teacher.licAmount}
                            onChange={(e) =>
                              updateTeacher(teacher.id, { licAmount: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className={labelCls}>அடிப்படை ஊதியம்</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={teacher.basicPay}
                            onChange={(e) =>
                              updateTeacher(teacher.id, { basicPay: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>குடியிருக்கும் ஊர்</label>
                          <TamilPhoneticInput
                            value={teacher.residentialPlace}
                            onChange={(v) => updateTeacher(teacher.id, { residentialPlace: v })}
                          />
                        </div>
                        <div className="lg:col-span-2">
                          <label className={labelCls}>குறிப்பு</label>
                          <TamilPhoneticInput
                            value={teacher.remarks}
                            onChange={(v) => updateTeacher(teacher.id, { remarks: v })}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Modal Footer with Common Typing Bar & Save */}
          <div className="border-t border-slate-200 bg-slate-50/80 px-6 py-3 dark:border-slate-800 dark:bg-slate-900/90">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <CommonTypingBar />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-navy hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {uiLang === 'ta' ? 'ரத்து' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal px-5 py-2 text-xs font-semibold text-white hover:bg-teal/90 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving
                    ? uiLang === 'ta'
                      ? 'சேமிக்கிறது...'
                      : 'Saving...'
                    : uiLang === 'ta'
                    ? 'ஆசிரியர் விவரங்களை சேமி'
                    : 'Save Teacher Details'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
