import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Save } from 'lucide-react';
import type { SchoolProfile, TeacherRosterRow } from '../types/mr';
import { TamilPhoneticInput } from './TamilPhoneticInput';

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
  const [profile, setProfile] = useState<SchoolProfile>(initialProfile);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setProfile(initialProfile);
      setError(null);
    }
  }, [open, initialProfile]);

  if (!open) return null;

  const addTeacherRow = () => {
    const newRow: TeacherRosterRow = {
      id: `t-${Date.now()}`,
      name: '',
      designation: 'இடைநிலை ஆசிரியர் (SGT)',
      qualification: '',
      scaleOfPay: '',
      dateOfBirth: '',
      dateOfJoining: '',
      aadhaarOrIfhrms: '',
      subjectHandled: 'All Subjects',
    };
    setProfile((prev) => ({
      ...prev,
      teachers: [...prev.teachers, newRow],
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-navy font-tamil">
              ஆசிரியர் &amp; பள்ளி விவரங்கள் / Manage Teachers &amp; School Details
            </h2>
            <p className="text-xs text-mutedgrey">
              Saved once to your private Firestore profile and cached offline for automatic MR
              prefill.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-mutedgrey hover:bg-slate-100 hover:text-navy"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* School Info */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-navy">School Fixed Details</h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  School Name (பள்ளியின் பெயர்)
                </label>
                <TamilPhoneticInput
                  value={profile.schoolName}
                  onChange={(v) => setProfile({ ...profile, schoolName: v })}
                  placeholder="e.g. அரசு தொடக்கப் பள்ளி..."
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  UDISE Code (11 digits)
                </label>
                <input
                  type="text"
                  value={profile.udiseCode}
                  onChange={(e) => setProfile({ ...profile, udiseCode: e.target.value })}
                  placeholder="e.g. 33290401201"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy focus:border-teal focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  District (மாவட்டம்)
                </label>
                <TamilPhoneticInput
                  value={profile.district}
                  onChange={(v) => setProfile({ ...profile, district: v })}
                  placeholder="District"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Block (ஒன்றியம்)
                </label>
                <TamilPhoneticInput
                  value={profile.block}
                  onChange={(v) => setProfile({ ...profile, block: v })}
                  placeholder="Block"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Village / Panchayat (ஊராட்சி)
                </label>
                <TamilPhoneticInput
                  value={profile.villagePanchayat}
                  onChange={(v) => setProfile({ ...profile, villagePanchayat: v })}
                  placeholder="Village / Town"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedgrey">
                  Headmaster Name (தலைமை ஆசிரியர்)
                </label>
                <TamilPhoneticInput
                  value={profile.headmasterName}
                  onChange={(v) => setProfile({ ...profile, headmasterName: v })}
                  placeholder="Headmaster Name"
                />
              </div>
            </div>
          </div>

          {/* Teacher Roster */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy">
                Teacher Roster ({profile.teachers.length})
              </h3>
              <button
                type="button"
                onClick={addTeacherRow}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal/30 bg-softblue px-3 py-1.5 text-xs font-semibold text-teal hover:bg-teal hover:text-white transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Teacher
              </button>
            </div>

            {profile.teachers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-mutedgrey">
                No teachers added yet. Click <strong>Add Teacher</strong> to prefill your staff
                list on every MR form.
              </div>
            ) : (
              <div className="space-y-3">
                {profile.teachers.map((teacher, idx) => (
                  <div
                    key={teacher.id}
                    className="rounded-xl border border-slate-200 bg-softblue/40 p-4"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-navy">Teacher #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeTeacher(teacher.id)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-mutedgrey">
                          Teacher Name
                        </label>
                        <TamilPhoneticInput
                          value={teacher.name}
                          onChange={(v) => updateTeacher(teacher.id, { name: v })}
                          placeholder="Name"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-mutedgrey">
                          Designation
                        </label>
                        <TamilPhoneticInput
                          value={teacher.designation}
                          onChange={(v) => updateTeacher(teacher.id, { designation: v })}
                          placeholder="HM / SGT / B.T. Asst"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-mutedgrey">
                          IFHRMS / CPS / GPF ID
                        </label>
                        <input
                          type="text"
                          value={teacher.aadhaarOrIfhrms}
                          onChange={(e) =>
                            updateTeacher(teacher.id, { aadhaarOrIfhrms: e.target.value })
                          }
                          placeholder="Employee ID"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy focus:border-teal focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-navy hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-teal px-5 py-2 text-sm font-semibold text-white hover:bg-teal/90 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Teacher Details'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
