import React from 'react';
import { X, FileText, CloudUpload, Printer } from 'lucide-react';

interface HelpGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const HelpGuideModal: React.FC<HelpGuideModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-navy font-tamil">
              உதவி வழிகாட்டி / Help Guide
            </h2>
            <p className="text-xs text-mutedgrey">
              3 simple steps to prepare and print your 4-Page Legal MR Form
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

        <div className="mt-5 space-y-4">
          <div className="flex gap-3 rounded-xl border border-slate-100 bg-softblue/60 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal text-white">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-navy">
                1. Save School &amp; Teacher Details Once
              </h3>
              <p className="mt-0.5 text-xs text-mutedgrey">
                Open <strong>Manage Teachers &amp; School Details</strong> to enter your UDISE code,
                school name, and staff roster. It is saved once to your private profile and
                auto-fills every future Monthly Return.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-slate-100 bg-softblue/60 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal text-white">
              <CloudUpload className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-navy">
                2. Fill Offline &amp; Save to Google Drive
              </h3>
              <p className="mt-0.5 text-xs text-mutedgrey">
                Type using the built-in <strong>[தமிழ் / ABC]</strong> phonetic toggle. All drafts
                auto-save on your device. When ready, click <strong>Save to Google Drive</strong> to
                store both the editable JSON and 4-Page Legal PDF inside{' '}
                <code className="rounded bg-white px-1 py-0.5 text-[11px]">Lumetaro - MR forms</code>.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-slate-100 bg-softblue/60 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal text-white">
              <Printer className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-navy">
                3. Print on 4 Legal Portrait Sheets
              </h3>
              <p className="mt-0.5 text-xs text-mutedgrey">
                Click <strong>Print (4 Legal Pages)</strong> on the Preview screen. Select{' '}
                <strong>Legal (8.5&quot; × 14&quot;)</strong> paper in your printer dialog for exact
                4-page alignment.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-teal px-5 py-2 text-sm font-semibold text-white hover:bg-teal/90"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
