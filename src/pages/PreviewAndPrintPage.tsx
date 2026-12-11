import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  Pencil,
  CloudUpload,
  CheckCircle2,
  ArrowLeft,
  X,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  Columns2,
  Maximize2,
  MoveHorizontal,
} from 'lucide-react';
import type { MonthlyReturnData, TeacherRosterRow } from '../types/mr';
import {
  buildDefaultMRBaseName,
  saveMRToDrive,
} from '../lib/googleDrive';
import { clearLocalDraft } from '../lib/db';
import { useUiLang } from '../lib/usageAndTheme';
import {
  computeStudentTotals,
  formatDateDDMMYYYY,
  sumKudikanakkuRowTotals,
  sumSanctionedPosts,
  sumVillagePopTotals,
} from '../data/mrDefaults';

interface PreviewAndPrintPageProps {
  data: MonthlyReturnData;
  onBackToEdit: () => void;
  onSavedToDrive: (updated: MonthlyReturnData, savedPdf: boolean) => void;
  onGoToDashboard: () => void;
}

export const PreviewAndPrintPage: React.FC<PreviewAndPrintPageProps> = ({
  data,
  onBackToEdit,
  onSavedToDrive,
  onGoToDashboard,
}) => {
  const [uiLang] = useUiLang();
  const page1Ref = useRef<HTMLElement>(null);
  const page2Ref = useRef<HTMLElement>(null);
  const page3Ref = useRef<HTMLElement>(null);
  const page4Ref = useRef<HTMLElement>(null);

  const [savingDrive, setSavingDrive] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState<string | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [twoPageView, setTwoPageView] = useState(false);

  const handleFitWidth = (useTwoPages = twoPageView) => {
    const targetPx = useTwoPages ? 8.5 * 96 * 2 + 40 : 8.5 * 96;
    const avail = Math.max(320, window.innerWidth - 64);
    setZoomLevel(Math.min(1.5, Math.max(0.35, Number((avail / targetPx).toFixed(2)))));
  };

  const handleFitPage = (useTwoPages = twoPageView) => {
    const availW = Math.max(320, window.innerWidth - 64);
    const availH = Math.max(320, window.innerHeight - 130);
    const sheetW = useTwoPages ? 8.5 * 96 * 2 + 40 : 8.5 * 96;
    const sheetH = 13.8 * 96;
    setZoomLevel(
      Math.min(1.5, Math.max(0.35, Number(Math.min(availW / sheetW, availH / sheetH).toFixed(2))))
    );
  };

  const handleToggleTwoPageView = () => {
    const next = !twoPageView;
    setTwoPageView(next);
    if (next) {
      handleFitWidth(true);
    } else {
      setZoomLevel(1);
    }
  };

  const [showSaveModal, setShowSaveModal] = useState(false);
  const [customFileName, setCustomFileName] = useState(() =>
    data.customFileName || buildDefaultMRBaseName(data)
  );
  const [postSavePrompt, setPostSavePrompt] = useState<{
    pdfUrl: string;
    pdfFileName: string;
  } | null>(null);

  const generateMultiOrientationPdfBlob = async (): Promise<Blob> => {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const pages: Array<{ el: HTMLElement | null; orientation: 'portrait' | 'landscape' }> = [
      { el: page1Ref.current, orientation: 'portrait' },
      { el: page2Ref.current, orientation: 'portrait' },
      { el: page3Ref.current, orientation: 'portrait' },
      { el: page4Ref.current, orientation: 'landscape' },
    ];

    const pdf = new jsPDF({
      unit: 'in',
      format: 'legal',
      orientation: 'portrait',
    });

    for (let i = 0; i < pages.length; i += 1) {
      const item = pages[i];
      if (!item.el) continue;

      const elWidth = item.el.offsetWidth;
      const elHeight = item.el.offsetHeight;

      const canvas = await html2canvas(item.el, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        scrollX: 0,
        scrollY: 0,
        windowWidth: Math.max(1600, elWidth + 100),
        windowHeight: Math.max(1600, elHeight + 100),
        width: elWidth,
        height: elHeight,
        onclone: (clonedDoc) => {
          clonedDoc.documentElement.classList.remove('dark');
          clonedDoc
            .querySelectorAll<HTMLElement>('.preview-zoom-wrapper')
            .forEach((node) => {
              node.style.zoom = '1';
            });
          clonedDoc
            .querySelectorAll<HTMLElement>('.legal-page-sheet, .legal-page-landscape')
            .forEach((node) => {
              node.style.boxShadow = 'none';
            });
        },
      });
      const imgData = canvas.toDataURL('image/jpeg', 0.96);

      if (i > 0) {
        pdf.addPage('legal', item.orientation);
      }

      const pageW = item.orientation === 'landscape' ? 14 : 8.5;
      const pageH = item.orientation === 'landscape' ? 8.5 : 14;
      const imgRatio = canvas.width / canvas.height;
      let renderW = pageW;
      let renderH = renderW / imgRatio;
      if (renderH > pageH) {
        renderH = pageH;
        renderW = renderH * imgRatio;
      }

      pdf.addImage(imgData, 'JPEG', 0, 0, renderW, renderH);
    }

    return pdf.output('blob');
  };

  const handleOpenSaveModal = () => {
    setCustomFileName(data.customFileName || buildDefaultMRBaseName(data));
    setDriveError(null);
    setShowSaveModal(true);
  };

  const handleConfirmSaveToDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowSaveModal(false);
    setSavingDrive(true);
    setDriveError(null);
    setSavedSuccess(null);

    try {
      const pdfBlob = await generateMultiOrientationPdfBlob();
      const result = await saveMRToDrive(pdfBlob, data, customFileName);
      await clearLocalDraft();

      const updatedData: MonthlyReturnData = {
        ...data,
        customFileName: result.pdfFileName.replace(/\.pdf$/i, ''),
        drivePdfFileId: result.pdfFileId,
        driveJsonFileId: result.jsonFileId,
      };
      onSavedToDrive(updatedData, true);
      setSavedSuccess(
        `Saved ${result.pdfFileName} & ${result.jsonFileName} to "Lumetaro - MR forms" in Google Drive!`
      );
      setPostSavePrompt({
        pdfUrl: result.pdfWebViewLink,
        pdfFileName: result.pdfFileName,
      });
    } catch (err: unknown) {
      setDriveError(
        err instanceof Error ? err.message : 'Failed to save files to Google Drive.'
      );
    } finally {
      setSavingDrive(false);
    }
  };

  const sanctionedTotal = sumSanctionedPosts(data.podhu.sanctionedPosts);
  const workingTeacherTotal = sumSanctionedPosts(data.workingTeachersCounts);
  const villagePopTotals = sumVillagePopTotals(data.kudikanakku.villagePopulation);
  const studentTotals = computeStudentTotals(data.studentAttendance);

  // Build Page 2 & 3 rows: if <= 12 teachers, leave 1 blank spacer row between each teacher; if > 12, list normally
  const teacherPrintRows: Array<{ index: number | null; teacher: TeacherRosterRow | null }> = [];
  const addSpacerBetweenTeachers = data.teacherDetails.length <= 12;
  data.teacherDetails.forEach((teacher, idx) => {
    teacherPrintRows.push({ index: idx + 1, teacher });
    if (addSpacerBetweenTeachers) {
      teacherPrintRows.push({ index: null, teacher: null });
    }
  });
  const targetTeacherRows = 28;
  while (teacherPrintRows.length < targetTeacherRows) {
    teacherPrintRows.push({ index: null, teacher: null });
  }

  // Pad Page 4 student rows with extra blank rows to fill the landscape sheet neatly
  const minStudentRows = 13;
  const blankStudentRowCount = Math.max(0, minStudentRows - data.studentAttendance.length);

  // Value span helper aligned parallel to colons without extra indentation
  const dottedVal = (val?: string | number, minW = 'min-w-[72px]') => (
    <span className={`inline-block pl-1 align-bottom ${minW}`}>
      {val !== undefined && val !== '' ? val : '\u00A0'}
    </span>
  );

  const renderVertical = (
    text: React.ReactNode,
    boxClass = 'min-h-[2.4rem]',
    textClass = ''
  ) => (
    <div className={`vertical-th-box ${boxClass}`}>
      <span className={`vertical-th ${textClass}`}>{text}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-softblue dark:bg-slate-950">
      {/* Top Action Bar (hidden during print) */}
      <div className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-6 py-3.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToEdit}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="h-4 w-4" />
              <Pencil className="h-3.5 w-3.5" />
              திருத்த / Back to Edit
            </button>
            <div>
              <h1 className="text-sm font-bold text-slate-900 font-tamil dark:text-white">
                {uiLang === 'ta' ? 'முன்னோட்டம்' : 'Preview'} — {data.month} {data.year}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Chrome-like Zoom, Fit & 2-Page Controls */}
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-1.5 py-1 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
                title={uiLang === 'ta' ? 'சிறிதாக்கு' : 'Zoom Out'}
                className="rounded-lg p-1 text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel(1)}
                title={uiLang === 'ta' ? '100% மீட்டமை' : 'Reset 100%'}
                className="min-w-[40px] text-center text-[11px] font-semibold text-slate-800 dark:text-slate-100"
              >
                {Math.round(zoomLevel * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
                title={uiLang === 'ta' ? 'பெரிதாக்கு' : 'Zoom In'}
                className="rounded-lg p-1 text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>

              <span className="mx-0.5 h-4 w-px bg-slate-300 dark:bg-slate-600" />

              <button
                type="button"
                onClick={() => handleFitWidth()}
                title={uiLang === 'ta' ? 'திரை அகலத்திற்கு பொருத்து' : 'Fit to Width'}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <MoveHorizontal className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{uiLang === 'ta' ? 'அகலம்' : 'Fit Width'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleFitPage()}
                title={uiLang === 'ta' ? 'முழு பக்கத்திற்கு பொருத்து' : 'Fit to Page'}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{uiLang === 'ta' ? 'முழு பக்கம்' : 'Fit Page'}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleTwoPageView}
                title={uiLang === 'ta' ? '2 பக்க காட்சி' : 'Two-Page View'}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                  twoPageView
                    ? 'bg-teal text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{uiLang === 'ta' ? '2 பக்கங்கள்' : '2-Page'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleOpenSaveModal}
              disabled={savingDrive}
              className="inline-flex items-center gap-2 rounded-xl bg-teal px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal/90 disabled:opacity-60"
            >
              <CloudUpload className="h-4 w-4" />
              {savingDrive
                ? uiLang === 'ta'
                  ? 'சேமிக்கிறது...'
                  : 'Uploading PDF & JSON...'
                : uiLang === 'ta'
                ? 'Google Drive-ல் சேமி'
                : 'Save to Google Drive'}
            </button>
          </div>
        </div>

        {savedSuccess && (
          <div className="mx-auto mt-2.5 flex max-w-7xl items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            {savedSuccess}
          </div>
        )}
        {driveError && (
          <div className="mx-auto mt-2.5 max-w-7xl rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
            {driveError}
          </div>
        )}
      </div>

      {/* Save to Google Drive Filename Modal */}
      {showSaveModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 font-tamil dark:text-white">
                Save to Google Drive (Lumetaro - MR forms)
              </h3>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmSaveToDrive} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  File Name (PDF &amp; JSON)
                </label>
                <input
                  type="text"
                  required
                  value={customFileName}
                  onChange={(e) => setCustomFileName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                  If a file with this name already exists in Drive, a suffix (e.g. <code>_1</code>)
                  is added automatically so previous files are never overwritten.
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSaveModal(false)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-navy hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal px-4 py-2 text-xs font-semibold text-white hover:bg-teal/90"
                >
                  Save PDF &amp; JSON
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Post-Save Print Prompt Modal */}
      {postSavePrompt && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
              <h3 className="text-sm font-bold text-slate-900 font-tamil dark:text-white">
                {uiLang === 'ta'
                  ? 'Google Drive-ல் சேமிக்கப்பட்டது!'
                  : 'Saved to Google Drive!'}
              </h3>
            </div>
            <p className="mt-2 text-xs text-slate-700 font-tamil dark:text-slate-300">
              {uiLang === 'ta'
                ? `${postSavePrompt.pdfFileName} சேமிக்கப்பட்டது. இப்போது இந்த PDF கோப்பை அச்சிட (Print) புதிய தாவலில் திறக்கவா?`
                : `${postSavePrompt.pdfFileName} has been saved. Do you want to open the PDF in a new tab to print it now?`}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPostSavePrompt(null);
                  onGoToDashboard();
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-navy hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {uiLang === 'ta' ? 'இல்லை, முகப்புக்குச் செல்' : 'No, Go to Dashboard'}
              </button>
              <button
                type="button"
                onClick={() => {
                  window.open(postSavePrompt.pdfUrl, '_blank', 'noopener,noreferrer');
                  setPostSavePrompt(null);
                  onGoToDashboard();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-4 py-2 text-xs font-semibold text-white hover:bg-teal/90"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {uiLang === 'ta' ? 'ஆம், PDF-ஐத் திற' : 'Yes, Open PDF'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4 Legal Sheets (No outer page border, pure black & white matching photos) */}
      <div className="print-container flex flex-col items-center gap-8 py-8 overflow-x-auto px-4">
        <div
          className={`preview-zoom-wrapper gap-8 print:flex print:flex-col print:gap-0 ${
            twoPageView
              ? 'grid grid-cols-1 lg:grid-cols-2 items-start justify-items-center'
              : 'flex flex-col items-center'
          }`}
          style={{ zoom: zoomLevel }}
        >
          {/* ================= LEGAL PAGE 1: பொது விபரங்கள் & குடிக்கணக்கு விபரம் ================= */}
          <section
            ref={page1Ref}
            className="legal-page-sheet font-tamil text-[10.5px] leading-relaxed text-black flex flex-col justify-between"
          >
            <div>
              {/* Top Titles (no letter-spacing so Tamil vowel signs never split in PDF) */}
              <div className="text-center space-y-2">
                <h2 className="text-[16px] font-bold">மாதாந்திர அறிக்கை</h2>
                <p className="text-[11.5px] font-semibold">
                  {data.month} மாதம் {data.year}
                </p>
                <p className="text-[11.5px] font-semibold">
                  ஊராட்சி ஒன்றிய {data.podhu.schoolCategory} {data.podhu.schoolPlace}
                </p>
              </div>

              <h3 className="mt-5 mb-2.5 text-center text-[13px] font-bold">பொது விபரங்கள்</h3>

              {/* Items 1 & 2 (aligned colons) */}
              <table className="w-full border-collapse text-[10.5px]">
                <tbody>
                  <tr>
                    <td className="w-[46%] py-1 align-bottom">
                      1. &nbsp; பள்ளி திறந்த தேதி மேற்படி உத்தரவு எண்ணும் தேதியும்
                    </td>
                    <td className="w-[2%] py-1 align-bottom font-bold">:</td>
                    <td className="w-[52%] py-1 align-bottom">
                      {dottedVal(
                        [formatDateDDMMYYYY(data.podhu.schoolStartDate), data.podhu.schoolStartOrder]
                          .filter(Boolean)
                          .join(' '),
                        'w-full text-left'
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 align-bottom">2. &nbsp; அங்கீகாரமான வகுப்புகள்</td>
                    <td className="py-1 align-bottom font-bold">:</td>
                    <td className="py-1 align-bottom">
                      {dottedVal(
                        `${data.podhu.recognizedClassFrom} \u00A0 முதல் \u00A0 ${data.podhu.recognizedClassTo} \u00A0 வரை`,
                        'w-full text-left'
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 pl-5 align-bottom">
                      அ) &nbsp;&nbsp; நிரந்தரம் &nbsp;&nbsp;&nbsp; உத்தரவு எண்ணும் தேதியும்
                    </td>
                    <td className="py-1 align-bottom font-bold">:</td>
                    <td className="py-1 align-bottom">
                      {dottedVal(data.podhu.permanentOrderNoDate, 'w-full text-left')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 pl-5 align-bottom">
                      ஆ) &nbsp;&nbsp; தற்காலிகம் &nbsp;&nbsp; உத்தரவு எண்ணும் தேதியும்
                    </td>
                    <td className="py-1 align-bottom font-bold">:</td>
                    <td className="py-1 align-bottom">
                      {dottedVal(data.podhu.temporaryOrderNoDate, 'w-full text-left')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 pl-12 align-bottom">அங்கீகாரம் முடியும் தேதி</td>
                    <td className="py-1 align-bottom font-bold">:</td>
                    <td className="py-1 align-bottom">
                      {dottedVal(data.podhu.recognitionExpiryDate, 'w-full text-left')}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Sanctioned Posts Table */}
              <table className="mt-2.5 w-full table-fixed border-collapse border border-black text-center text-[10px]">
                <colgroup>
                  <col style={{ width: '26%' }} />
                  <col style={{ width: '10.57%' }} />
                  <col style={{ width: '10.57%' }} />
                  <col style={{ width: '10.57%' }} />
                  <col style={{ width: '10.57%' }} />
                  <col style={{ width: '10.57%' }} />
                  <col style={{ width: '10.57%' }} />
                  <col style={{ width: '10.58%' }} />
                </colgroup>
                <tbody>
                  <tr>
                    <td className="w-[26%] border border-black px-1.5 py-1 text-center" rowSpan={2}>
                      அனுமதிக்கப்பட்ட பணியிடங்களின் எண்ணிக்கை
                    </td>
                    <td className="border border-black px-1 py-1">த.ஆ.</td>
                    <td className="border border-black px-1 py-1">தமிழ் ஆ.</td>
                    <td className="border border-black px-1 py-1">உ.க.ஆ.</td>
                    <td className="border border-black px-1 py-1">கைதொ.ஆ.</td>
                    <td className="border border-black px-1 py-1">இ.நி.ஆ.</td>
                    <td className="border border-black px-1 py-1">இதரர்</td>
                    <td className="border border-black px-1 py-1">மொத்தம்</td>
                  </tr>
                  <tr className="h-7">
                    <td className="border border-black py-1">{data.podhu.sanctionedPosts.hm || ''}</td>
                    <td className="border border-black py-1">
                      {data.podhu.sanctionedPosts.tamilTeacher || ''}
                    </td>
                    <td className="border border-black py-1">
                      {data.podhu.sanctionedPosts.physicalEd || ''}
                    </td>
                    <td className="border border-black py-1">
                      {data.podhu.sanctionedPosts.craftTeacher || ''}
                    </td>
                    <td className="border border-black py-1">{data.podhu.sanctionedPosts.sgt || ''}</td>
                    <td className="border border-black py-1">
                      {data.podhu.sanctionedPosts.others || ''}
                    </td>
                    <td className="border border-black py-1 font-bold">{sanctionedTotal || ''}</td>
                  </tr>
                </tbody>
              </table>

              {/* Items 3 & 4 */}
              <table className="mt-2.5 w-full border-collapse text-[10.5px]">
                <tbody>
                  <tr>
                    <td className="w-[46%] py-1 align-top">3. &nbsp; நிர்வாகியின் பெயரும், விலாசமும்</td>
                    <td className="w-[2%] py-1 align-top font-bold">:</td>
                    <td className="w-[52%] py-1 align-top leading-relaxed">
                      <span className="inline-block pl-1">
                        உயர்திரு. வட்டாரக் கல்வி அலுவலர் அவர்கள்,
                        <br />
                        ஊராட்சி ஒன்றியம் {data.podhu.adminOfficePlace}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 align-bottom">4. &nbsp; பள்ளி நேரம்</td>
                    <td className="py-1.5 align-bottom font-bold">:</td>
                    <td className="py-1.5 align-bottom">
                      <span className="inline-block pl-1">
                        காலை {data.podhu.timingMorningFrom} முதல் {data.podhu.timingMorningTo} முடிய
                        &nbsp;&nbsp; மாலை {data.podhu.timingEveningFrom} முதல்{' '}
                        {data.podhu.timingEveningTo} முடிய
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Items 5 & 6 aligned colons */}
              <table className="w-full border-collapse text-[10.5px]">
                <tbody>
                  <tr>
                    <td className="w-[46%] py-1">5. &nbsp; வாராந்திர விடுமுறை நாட்கள்</td>
                    <td className="w-[2%] py-1 font-bold">:</td>
                    <td className="w-[52%] py-1" colSpan={3}>
                      {dottedVal(data.podhu.weeklyHolidays, 'w-full text-left')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1">6. &nbsp; கட்டிடம் : &nbsp; அ) &nbsp; விஸ்தீரணம்</td>
                    <td className="py-1 font-bold">:</td>
                    <td className="py-1" colSpan={3}>
                      {dottedVal(data.podhu.buildingArea, 'w-full text-left')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 pl-6">ஆ) &nbsp; எத்தனை பிள்ளைகளுக்கு இடவசதி உண்டு</td>
                    <td className="py-1 font-bold">:</td>
                    <td className="w-[22%] py-1">
                      {dottedVal(data.podhu.buildingCapacity, 'w-full text-left')}
                    </td>
                    <td className="w-[21%] py-1 pl-2">ஊ) &nbsp; தீயணைப்பு சான்று :</td>
                    <td className="w-[15%] py-1">
                      {dottedVal(data.podhu.fireCertificate, 'w-full text-left')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 pl-6">இ) &nbsp; சொந்தமா? வாடகையா?</td>
                    <td className="py-1 font-bold">:</td>
                    <td className="py-1">
                      {dottedVal(data.podhu.buildingOwnership, 'w-full text-left')}
                    </td>
                    <td className="py-1 pl-2">எ) &nbsp; சுகாதார சான்று &nbsp;&nbsp;&nbsp;&nbsp;:</td>
                    <td className="py-1">
                      {dottedVal(data.podhu.sanitaryCertificate, 'w-full text-left')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 pl-6">ஈ) &nbsp; வாடகையானால் வாடகைத் தொகை</td>
                    <td className="py-1 font-bold">:</td>
                    <td className="py-1" colSpan={3}>
                      {dottedVal(data.podhu.buildingRent, 'w-full text-left')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 pl-6">உ) &nbsp; எத்தனை வகுப்பறைகள் உள்ளன?</td>
                    <td className="py-1 font-bold">:</td>
                    <td className="py-1" colSpan={3}>
                      {dottedVal(data.podhu.classroomCount, 'w-full text-left')}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Items 7 & 8 aligned colons */}
              <table className="w-full border-collapse text-[10.5px]">
                <tbody>
                  <tr>
                    <td className="w-[46%] py-1">7. &nbsp; தோட்ட விஸ்தீரணம்</td>
                    <td className="w-[2%] py-1 font-bold">:</td>
                    <td className="w-[52%] py-1">
                      {dottedVal(data.podhu.gardenArea, 'w-full text-left')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1">8. &nbsp; விளையாட்டுமிடம் விஸ்தீரணம்</td>
                    <td className="py-1 font-bold">:</td>
                    <td className="py-1">
                      {dottedVal(data.podhu.playgroundArea, 'w-full text-left')}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Item 9: Sanitary Table */}
              <table className="mt-2.5 w-full border-collapse border border-black text-center text-[10px]">
                <tbody>
                  <tr className="h-8">
                    <td className="w-1/3 border border-black px-2 py-1 text-center">
                      9. &nbsp; சுகாதார வசதிகள்
                    </td>
                    <td className="w-1/3 border border-black px-2 py-1">சிறுநீர் பிறை</td>
                    <td className="w-1/3 border border-black px-2 py-1">கழிப்பறை</td>
                  </tr>
                  <tr className="h-8">
                    <td className="border border-black px-2 py-1 text-center">ஆண்கள்</td>
                    <td className="border border-black py-1">{data.podhu.sanitary.boysUrinal}</td>
                    <td className="border border-black py-1">{data.podhu.sanitary.boysToilet}</td>
                  </tr>
                  <tr className="h-8">
                    <td className="border border-black px-2 py-1 text-center">பெண்கள்</td>
                    <td className="border border-black py-1">{data.podhu.sanitary.girlsUrinal}</td>
                    <td className="border border-black py-1">{data.podhu.sanitary.girlsToilet}</td>
                  </tr>
                  <tr className="h-8">
                    <td className="border border-black px-2 py-1 text-center">ஆசிரியர்கள்</td>
                    <td className="border border-black py-1">
                      {data.podhu.sanitary.teachersUrinal}
                    </td>
                    <td className="border border-black py-1">
                      {data.podhu.sanitary.teachersToilet}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Items 10, 11, 12, 13 */}
              <table className="mt-2 w-full border-collapse text-[10.5px]">
                <tbody>
                  <tr>
                    <td className="w-[40%] py-1">
                      10. குடிநீர் வசதி செய்யப்பட்டுள்ளதா? :
                    </td>
                    <td className="w-[16%] py-1">
                      {dottedVal(data.podhu.drinkingWaterAvailable, 'w-full text-left')}
                    </td>
                    <td className="w-[18%] py-1 pl-2">எந்த முறையில்? :</td>
                    <td className="w-[26%] py-1">
                      {dottedVal(data.podhu.drinkingWaterMethod, 'w-full text-left')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 align-top" colSpan={4}>
                      <div className="flex items-start gap-4">
                        <span className="shrink-0">11. பள்ளி வேலை நாட்கள்</span>
                        <div className="space-y-1">
                          <div>
                            அ) &nbsp; இம்மாதம் :{' '}
                            {dottedVal(data.podhu.workingDaysThisMonth, 'min-w-[80px]')}
                          </div>
                          <div>
                            ஆ) &nbsp; ஜூன் மாதம் முதல் மொத்த நாட்கள் :{' '}
                            {dottedVal(data.podhu.workingDaysFromJune, 'min-w-[70px]')}
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1" colSpan={4}>
                      12. மதிய உணவு உண்ணும் மாணவர்களின் எண்ணிக்கை :{' '}
                      {dottedVal(data.podhu.midDayMealCount, 'min-w-[160px] text-left')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1" colSpan={2}>
                      13. வட்டாரக் கல்வி அலுவலர் பார்வை தேதி :{' '}
                      {dottedVal(formatDateDDMMYYYY(data.podhu.beoVisitDate), 'min-w-[90px]')}
                    </td>
                    <td className="py-1" colSpan={2}>
                      தணிக்கை செய்த தேதி :{' '}
                      {dottedVal(formatDateDDMMYYYY(data.podhu.auditDate), 'min-w-[90px]')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Section 2 of Page 1: குடிக்கணக்கு விபரம் (table-fixed + vertical headers so width fits 100%) */}
            <div className="mt-5">
              <h3 className="mb-1.5 text-center text-[13px] font-bold">குடிக்கணக்கு விபரம்</h3>

              <table className="w-full table-fixed border-collapse border border-black text-center text-[8px]">
                <colgroup>
                  <col style={{ width: '13.6%' }} />
                  {Array.from({ length: 24 }).map((_, i) => (
                    <col key={i} style={{ width: '3.6%' }} />
                  ))}
                </colgroup>
                <thead>
                  <tr className="font-bold">
                    <th className="border border-black px-1 py-1" rowSpan={3}>
                      விபரம்
                    </th>
                    <th className="border border-black py-0.5" colSpan={4}>SC</th>
                    <th className="border border-black py-0.5" colSpan={4}>SC-A / ST</th>
                    <th className="border border-black py-0.5" colSpan={4}>BC / BC-M</th>
                    <th className="border border-black py-0.5" colSpan={4}>MBC</th>
                    <th className="border border-black py-0.5" colSpan={4}>DNC / OC</th>
                    <th className="border border-black py-0.5" colSpan={4}>மொத்தம்</th>
                  </tr>
                  <tr>
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <React.Fragment key={idx}>
                        <th className="border border-black py-0.5 text-[7px]" colSpan={2}>6 - 11</th>
                        <th className="border border-black py-0.5 text-[7px]" colSpan={2}>11 - 14</th>
                      </React.Fragment>
                    ))}
                  </tr>
                  <tr className="h-11">
                    {Array.from({ length: 12 }).map((_, idx) => (
                      <React.Fragment key={idx}>
                        <th className="border border-black p-0 align-middle">
                          {renderVertical('ஆண்', 'min-h-[2.6rem]', 'text-[7.5px]')}
                        </th>
                        <th className="border border-black p-0 align-middle">
                          {renderVertical('பெண்', 'min-h-[2.6rem]', 'text-[7.5px]')}
                        </th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* கிராமத்தின் ஜனத்தொகை */}
                  <tr className="h-10">
                    <td className="border border-black px-1 py-1 text-center font-medium leading-tight">
                      கிராமத்தின் ஜனத்தொகை
                    </td>
                    {(['sc', 'scaSt', 'bcBcm', 'mbc', 'dncOc'] as const).map((gKey) => (
                      <React.Fragment key={gKey}>
                        <td className="border border-black py-0.5" colSpan={2}>
                          {data.kudikanakku.villagePopulation[gKey].boys || ''}
                        </td>
                        <td className="border border-black py-0.5" colSpan={2}>
                          {data.kudikanakku.villagePopulation[gKey].girls || ''}
                        </td>
                      </React.Fragment>
                    ))}
                    <td className="border border-black py-0.5 font-bold" colSpan={2}>
                      {villagePopTotals.boys || ''}
                    </td>
                    <td className="border border-black py-0.5 font-bold" colSpan={2}>
                      {villagePopTotals.girls || ''}
                    </td>
                  </tr>

                  {/* Standard 5 rows */}
                  {data.kudikanakku.rows.map((row) => {
                    const tot = sumKudikanakkuRowTotals(row);
                    return (
                      <tr key={row.id} className="h-10">
                        <td className="border border-black px-1 py-1 text-center leading-tight">
                          {row.label}
                        </td>
                        {(['sc', 'scaSt', 'bcBcm', 'mbc', 'dncOc'] as const).map((gKey) =>
                          (['boys6to11', 'girls6to11', 'boys11to14', 'girls11to14'] as const).map(
                            (fKey) => (
                              <td key={`${gKey}-${fKey}`} className="border border-black py-0.5">
                                {row[gKey][fKey] || ''}
                              </td>
                            )
                          )
                        )}
                        <td className="border border-black py-0.5 font-bold">
                          {tot.boys6to11 || ''}
                        </td>
                        <td className="border border-black py-0.5 font-bold">
                          {tot.girls6to11 || ''}
                        </td>
                        <td className="border border-black py-0.5 font-bold">
                          {tot.boys11to14 || ''}
                        </td>
                        <td className="border border-black py-0.5 font-bold">
                          {tot.girls11to14 || ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* ================= LEGAL PAGE 2: ஆசிரியர்கள் பற்றிய விபரம் (Left Half) ================= */}
          <section
            ref={page2Ref}
            className="legal-page-sheet font-tamil text-[9px] leading-snug text-black flex flex-col"
          >
            <div className="text-right text-[9px]">பகுதி 1</div>
            <h2 className="mt-1 text-center text-[15px] font-bold">
              ஆசிரியர்கள் பற்றிய விபரம்
            </h2>

            {/* Working Teachers Count Bar (First 3 items on Page 2) */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 text-[9px]">
              <span className="font-semibold">பணியாற்றும் ஆசிரியர்களின் எண்ணிக்கை :</span>
              <span>த.ஆ. : {data.workingTeachersCounts.hm || ''}</span>
              <span>தமிழ் ஆ. : {data.workingTeachersCounts.tamilTeacher || ''}</span>
              <span>கைதொ.ஆ. : {data.workingTeachersCounts.craftTeacher || ''}</span>
            </div>

            <table className="mt-3 w-full flex-1 table-fixed border-collapse border border-black text-center text-[8px]">
              <colgroup>
                <col style={{ width: '3.5%' }} />
                <col style={{ width: '18.5%' }} />
                <col style={{ width: '11%' }} />
                <col style={{ width: '7%' }} />
                <col style={{ width: '4.5%' }} />
                <col style={{ width: '6.5%' }} />
                <col style={{ width: '6.5%' }} />
                <col style={{ width: '6.5%' }} />
                <col style={{ width: '6%' }} />
                <col style={{ width: '6%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: '8%' }} />
              </colgroup>
              <thead>
                <tr className="h-24 font-bold">
                  <th className="border border-black p-0">
                    {renderVertical('வரிசை எண்.', 'min-h-[5.5rem]')}
                  </th>
                  <th className="border border-black px-1 py-1">ஆசிரியர் பெயர்</th>
                  <th className="border border-black px-1 py-1">பதவி</th>
                  <th className="border border-black px-1 py-1">கிரேடு</th>
                  <th className="border border-black p-0">
                    {renderVertical('ஆண் / பெண்', 'min-h-[5.5rem]')}
                  </th>
                  <th className="border border-black px-0.5 py-1">மதம்</th>
                  <th className="border border-black px-0.5 py-1">ஜாதி</th>
                  <th className="border border-black p-0">
                    {renderVertical(
                      <>
                        SC/SC-A/ST/
                        <br />
                        BC/MBC/OC
                      </>,
                      'min-h-[5.5rem]',
                      'text-[6.5px]'
                    )}
                  </th>
                  <th className="border border-black p-0">
                    {renderVertical('நடத்தும் வகுப்பு', 'min-h-[5.5rem]')}
                  </th>
                  <th className="border border-black p-0">
                    {renderVertical(
                      <>
                        நிரந்தரமா? /
                        <br />
                        தற்காலிகமா?
                      </>,
                      'min-h-[5.5rem]',
                      'text-[7px]'
                    )}
                  </th>
                  <th className="border border-black p-0">
                    {renderVertical('பிறந்த தேதி', 'min-h-[5.5rem]')}
                  </th>
                  <th className="border border-black p-0">
                    {renderVertical(
                      <>
                        முதலில் பணியில்
                        <br />
                        சேர்ந்த தேதி
                      </>,
                      'min-h-[5.5rem]',
                      'text-[7px]'
                    )}
                  </th>
                  <th className="border border-black border-r-2 border-r-black p-0">
                    {renderVertical(
                      <>
                        இப்பள்ளியில்
                        <br />
                        சேர்ந்த தேதி
                      </>,
                      'min-h-[5.5rem]',
                      'text-[7px]'
                    )}
                  </th>
                </tr>
              </thead>
              <tbody>
                {teacherPrintRows.map((slot, rIdx) => (
                  <tr key={`p2-row-${rIdx}`} className="h-7">
                    <td className="border border-black px-0.5 py-0.5">{slot.index ?? ''}</td>
                    <td className="border border-black px-1 py-0.5 text-center font-medium">
                      {slot.teacher?.name || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.designation || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.grade || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.gender || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.religion || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.caste || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.community || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.classesHandled || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.appointmentType || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5 text-[7px]">
                      {formatDateDDMMYYYY(slot.teacher?.dateOfBirth)}
                    </td>
                    <td className="border border-black px-0.5 py-0.5 text-[7px]">
                      {formatDateDDMMYYYY(slot.teacher?.firstJoiningDate)}
                    </td>
                    <td className="border border-black border-r-2 border-r-black px-0.5 py-0.5 text-[7px]">
                      {formatDateDDMMYYYY(slot.teacher?.schoolJoiningDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* ================= LEGAL PAGE 3: ஆசிரியர்கள் பற்றிய விபரம் (Right Half, no வ.எண்) ================= */}
          <section
            ref={page3Ref}
            className="legal-page-sheet font-tamil text-[9px] leading-snug text-black flex flex-col"
          >
            <div className="text-right text-[9px]">பகுதி 2</div>
            <h2 className="mt-1 text-center text-[15px] font-bold">
              ஆசிரியர்கள் பற்றிய விபரம்
            </h2>

            <div className="mt-3 flex items-end justify-between gap-4 text-[9px]">
              <div className="flex flex-wrap items-center gap-4">
                <span>உ.க.ஆ. : {data.workingTeachersCounts.physicalEd || ''}</span>
                <span>இ.நி.ஆ. : {data.workingTeachersCounts.sgt || ''}</span>
                <span>இதரர் : {data.workingTeachersCounts.others || ''}</span>
                <span className="font-bold">மொத்தம் : {workingTeacherTotal || ''}</span>
              </div>
              <div className="text-right leading-snug">
                <div className="font-semibold">
                  பள்ளி : ஊராட்சி ஒன்றிய {data.podhu.schoolCategory} {data.podhu.schoolPlace}
                </div>
                <div>
                  மாதம் : {data.month} {data.year}
                </div>
              </div>
            </div>

            <table className="mt-3 w-full flex-1 table-fixed border-collapse border border-black text-center text-[8px]">
              <colgroup>
                <col style={{ width: '10%' }} />
                <col style={{ width: '10%' }} />
                <col style={{ width: '9%' }} />
                <col style={{ width: '12%' }} />
                <col style={{ width: '8.5%' }} />
                <col style={{ width: '7.5%' }} />
                <col style={{ width: '8.5%' }} />
                <col style={{ width: '7.5%' }} />
                <col style={{ width: '8.5%' }} />
                <col style={{ width: '8.5%' }} />
                <col style={{ width: '10%' }} />
              </colgroup>
              <thead>
                <tr className="font-bold">
                  <th className="border border-black border-l-2 border-l-black px-1 py-1" colSpan={2}>
                    கல்வித் தகுதி
                  </th>
                  <th className="border border-black px-1 py-1" rowSpan={2}>
                    பிற பயிற்சிகள்
                  </th>
                  <th className="border border-black px-1 py-1" rowSpan={2}>
                    மருத்துவ விடுப்பு ஈட்டிய விடுப்பு விபரம்
                  </th>
                  <th className="border border-black px-1 py-1" colSpan={2}>
                    சேமநலநிதி
                  </th>
                  <th className="border border-black px-1 py-1" colSpan={2}>
                    ஆயுள் காப்பீடு
                  </th>
                  <th className="border border-black px-1 py-1" rowSpan={2}>
                    அடிப்படை ஊதியம்
                  </th>
                  <th className="border border-black p-0" rowSpan={2}>
                    {renderVertical(
                      <>
                        குடியிருக்கும்
                        <br />
                        ஊர்
                      </>,
                      'min-h-[5rem]'
                    )}
                  </th>
                  <th className="border border-black px-1 py-1" rowSpan={2}>
                    குறிப்பு
                  </th>
                </tr>
                <tr className="h-16 font-bold">
                  <th className="border border-black border-l-2 border-l-black px-0.5 py-0.5">
                    பொதுக் கல்வி
                  </th>
                  <th className="border border-black px-0.5 py-0.5">தொழிற் கல்வி</th>
                  <th className="border border-black px-0.5 py-0.5">சந்தா எண்</th>
                  <th className="border border-black px-0.5 py-0.5">சந்தா தொகை ரூ.</th>
                  <th className="border border-black px-0.5 py-0.5">பாலிசி எண்</th>
                  <th className="border border-black px-0.5 py-0.5">தொகை ரூ.</th>
                </tr>
              </thead>
              <tbody>
                {teacherPrintRows.map((slot, rIdx) => (
                  <tr key={`p3-row-${rIdx}`} className="h-7">
                    <td className="border border-black border-l-2 border-l-black px-0.5 py-0.5">
                      {slot.teacher?.generalQualification || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.professionalQualification || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.otherTrainings || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.leaveDetails || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.gpfAccountNo || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.gpfSubscription || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.licPolicyNo || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.licAmount || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.basicPay || ''}
                    </td>
                    <td className="border border-black px-0.5 py-0.5">
                      {slot.teacher?.residentialPlace || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center">
                      {slot.teacher?.remarks || ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* ================= LEGAL PAGE 4: மாணவர் வருகை பற்றிய விபரம் (LANDSCAPE) ================= */}
          <section
            ref={page4Ref}
            className="legal-page-landscape font-tamil text-[9px] leading-tight text-black flex flex-col justify-between"
          >
            <div className="flex flex-1 flex-col">
              <h2 className="text-center text-[15px] font-bold">
                மாணவர் வருகை பற்றிய விபரம்
              </h2>

              <table className="mt-2 w-full flex-1 table-fixed border-collapse border border-black text-center text-[7.5px]">
                <colgroup>
                  <col style={{ width: '3.4%' }} />
                  <col style={{ width: '3.4%' }} />
                  {Array.from({ length: 34 }).map((_, i) => (
                    <col key={i} style={{ width: '2.6529%' }} />
                  ))}
                  <col style={{ width: '3%' }} />
                </colgroup>
                <thead>
                  <tr className="font-bold">
                    <th className="border border-black p-0" rowSpan={3}>
                      {renderVertical('வகுப்பு', 'min-h-[5.2rem]')}
                    </th>
                    <th className="border border-black p-0" rowSpan={3}>
                      {renderVertical('பிரிவுகள்', 'min-h-[5.2rem]')}
                    </th>
                    <th className="border border-black px-0.5 py-1" colSpan={2} rowSpan={2}>
                      மாத துவக்கத்தில் சேரல்
                    </th>
                    <th className="border border-black px-0.5 py-1" colSpan={2} rowSpan={2}>
                      சேர்ந்தவர்கள்
                    </th>
                    <th className="border border-black px-0.5 py-1" colSpan={2} rowSpan={2}>
                      விட்டவர்கள்
                    </th>
                    <th className="border border-black px-0.5 py-1" colSpan={2} rowSpan={2}>
                      நாளது மாத முடிவில் சேரல்
                    </th>
                    <th className="border border-black px-0.5 py-1" colSpan={2} rowSpan={2}>
                      நாளது மாத சராசரி ஆஜர்
                    </th>
                    <th className="border border-black py-0.5" colSpan={4}>SC</th>
                    <th className="border border-black py-0.5" colSpan={4}>SC-A</th>
                    <th className="border border-black py-0.5" colSpan={4}>ST</th>
                    <th className="border border-black py-0.5" colSpan={4}>BC / BC-M</th>
                    <th className="border border-black py-0.5" colSpan={4}>MBC</th>
                    <th className="border border-black py-0.5" colSpan={4}>DNC / OC</th>
                    <th className="border border-black p-0" rowSpan={3}>
                      {renderVertical('குறிப்பு', 'min-h-[5.2rem]')}
                    </th>
                  </tr>
                  <tr className="h-6">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <React.Fragment key={idx}>
                        <th className="border border-black px-0.5 py-1" colSpan={2}>
                          பதிவு
                        </th>
                        <th className="border border-black px-0.5 py-1" colSpan={2}>
                          வருகை
                        </th>
                      </React.Fragment>
                    ))}
                  </tr>
                  <tr className="h-12">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <React.Fragment key={`h-m-${idx}`}>
                        <th className="border border-black p-0">
                          {renderVertical('ஆண்', 'min-h-[2.8rem]', 'text-[7px]')}
                        </th>
                        <th className="border border-black p-0">
                          {renderVertical('பெண்', 'min-h-[2.8rem]', 'text-[7px]')}
                        </th>
                      </React.Fragment>
                    ))}
                    {Array.from({ length: 12 }).map((_, idx) => (
                      <React.Fragment key={`h-c-${idx}`}>
                        <th className="border border-black p-0">
                          {renderVertical('ஆ', 'min-h-[2.8rem]', 'text-[7px]')}
                        </th>
                        <th className="border border-black p-0">
                          {renderVertical('பெ', 'min-h-[2.8rem]', 'text-[7px]')}
                        </th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.studentAttendance.map((row) => (
                    <tr key={row.id} className="h-8">
                      <td className="border border-black py-0.5 font-bold">{row.className}</td>
                      <td className="border border-black py-0.5">{row.sectionName || ''}</td>
                      <td className="border border-black py-0.5">{row.openingBoys || ''}</td>
                      <td className="border border-black py-0.5">{row.openingGirls || ''}</td>
                      <td className="border border-black py-0.5">{row.admittedBoys || ''}</td>
                      <td className="border border-black py-0.5">{row.admittedGirls || ''}</td>
                      <td className="border border-black py-0.5">{row.leftBoys || ''}</td>
                      <td className="border border-black py-0.5">{row.leftGirls || ''}</td>
                      <td className="border border-black py-0.5">{row.closingBoys || ''}</td>
                      <td className="border border-black py-0.5">{row.closingGirls || ''}</td>
                      <td className="border border-black py-0.5">{row.avgAttendanceBoys || ''}</td>
                      <td className="border border-black py-0.5">{row.avgAttendanceGirls || ''}</td>

                      {(['sc', 'sca', 'st', 'bcBcm', 'mbc', 'dncOc'] as const).map((comm) => (
                        <React.Fragment key={`${row.id}-${comm}`}>
                          <td className="border border-black py-0.5">{row[comm].regBoys || ''}</td>
                          <td className="border border-black py-0.5">{row[comm].regGirls || ''}</td>
                          <td className="border border-black py-0.5">{row[comm].attBoys || ''}</td>
                          <td className="border border-black py-0.5">{row[comm].attGirls || ''}</td>
                        </React.Fragment>
                      ))}
                      <td className="border border-black px-1 py-0.5 text-center">{row.remarks}</td>
                    </tr>
                  ))}

                  {/* Extra blank rows if fewer classes so layout matches physical image */}
                  {Array.from({ length: blankStudentRowCount }).map((_, bIdx) => (
                    <tr key={`blank-stu-${bIdx}`} className="h-8">
                      {Array.from({ length: 37 }).map((__, cIdx) => (
                        <td key={cIdx} className="border border-black py-0.5" />
                      ))}
                    </tr>
                  ))}

                  {/* மொத்தம் Row */}
                  <tr className="h-8 font-bold">
                    <td className="border border-black px-1 py-0.5" colSpan={2}>
                      மொத்தம்
                    </td>
                    <td className="border border-black py-0.5">{studentTotals.openingBoys || ''}</td>
                    <td className="border border-black py-0.5">{studentTotals.openingGirls || ''}</td>
                    <td className="border border-black py-0.5">{studentTotals.admittedBoys || ''}</td>
                    <td className="border border-black py-0.5">{studentTotals.admittedGirls || ''}</td>
                    <td className="border border-black py-0.5">{studentTotals.leftBoys || ''}</td>
                    <td className="border border-black py-0.5">{studentTotals.leftGirls || ''}</td>
                    <td className="border border-black py-0.5">{studentTotals.closingBoys || ''}</td>
                    <td className="border border-black py-0.5">{studentTotals.closingGirls || ''}</td>
                    <td className="border border-black py-0.5">
                      {studentTotals.avgAttendanceBoys || ''}
                    </td>
                    <td className="border border-black py-0.5">
                      {studentTotals.avgAttendanceGirls || ''}
                    </td>
                    {(['sc', 'sca', 'st', 'bcBcm', 'mbc', 'dncOc'] as const).map((comm) => (
                      <React.Fragment key={`print-tot-${comm}`}>
                        <td className="border border-black py-0.5">
                          {studentTotals[comm].regBoys || ''}
                        </td>
                        <td className="border border-black py-0.5">
                          {studentTotals[comm].regGirls || ''}
                        </td>
                        <td className="border border-black py-0.5">
                          {studentTotals[comm].attBoys || ''}
                        </td>
                        <td className="border border-black py-0.5">
                          {studentTotals[comm].attGirls || ''}
                        </td>
                      </React.Fragment>
                    ))}
                    <td className="border border-black py-0.5" />
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Footer with 30px top/bottom margin, 20px between Place & Date, and right signature shifted down 10px */}
            <div className="mt-[30px] mb-[30px] flex items-end justify-between px-4 pb-[15px] text-[11px]">
              <div className="space-y-[20px]">
                <p>
                  இடம் : <span className="px-1.5">{data.declarationPlace}</span>
                </p>
                <p>
                  தேதி : <span className="px-1.5">{formatDateDDMMYYYY(data.declarationDate)}</span>
                </p>
              </div>

              <div className="translate-y-[10px] pr-8 text-right font-semibold">
                தலைமை ஆசிரியர் கையொப்பம்
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
