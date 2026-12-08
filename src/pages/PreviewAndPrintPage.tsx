import React, { useRef, useState } from 'react';
import html2pdf from 'html2pdf.js';
import { Pencil, CloudUpload, Printer, CheckCircle2, ArrowLeft } from 'lucide-react';
import type { MonthlyReturnData } from '../types/mr';
import { saveMRToDrive } from '../lib/googleDrive';
import { clearLocalDraft } from '../lib/db';
import { sumClassRow } from '../data/mrDefaults';

interface PreviewAndPrintPageProps {
  data: MonthlyReturnData;
  onBackToEdit: () => void;
  onSavedToDrive: (updated: MonthlyReturnData) => void;
}

export const PreviewAndPrintPage: React.FC<PreviewAndPrintPageProps> = ({
  data,
  onBackToEdit,
  onSavedToDrive,
}) => {
  const printRootRef = useRef<HTMLDivElement>(null);
  const [savingDrive, setSavingDrive] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState<string | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);

  const handlePrint = () => {
    window.print();
  };

  const handleSaveToDrive = async () => {
    if (!printRootRef.current) return;
    setSavingDrive(true);
    setDriveError(null);
    setSavedSuccess(null);

    try {
      const opt = {
        margin: [0.35, 0.35, 0.35, 0.35],
        filename: `MR_${data.month}_${data.year}.pdf`,
        image: { type: 'jpeg', quality: 0.96 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'in', format: 'legal', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'] },
      };

      const pdfBlob: Blob = await html2pdf()
        .set(opt)
        .from(printRootRef.current)
        .outputPdf('blob');

      const result = await saveMRToDrive(pdfBlob, data);
      if (!data.isSample) {
        await clearLocalDraft();
      }
      const updatedData: MonthlyReturnData = {
        ...data,
        drivePdfFileId: result.pdfFileId,
        driveJsonFileId: result.jsonFileId,
      };
      onSavedToDrive(updatedData);
      setSavedSuccess(
        `Saved ${result.pdfFileName} & ${result.jsonFileName} to "Lumetaro - MR forms" in Google Drive!`
      );
    } catch (err: unknown) {
      setDriveError(
        err instanceof Error ? err.message : 'Failed to save files to Google Drive.'
      );
    } finally {
      setSavingDrive(false);
    }
  };

  const grandTotals = data.classEnrolment.reduce(
    (acc, r) => {
      const s = sumClassRow(r);
      acc.boys += s.boys;
      acc.girls += s.girls;
      acc.total += s.total;
      acc.attB += r.totalAttendanceBoys;
      acc.attG += r.totalAttendanceGirls;
      return acc;
    },
    { boys: 0, girls: 0, total: 0, attB: 0, attG: 0 }
  );

  const riceClosing =
    data.midDayMeal.riceOpeningKg +
    data.midDayMeal.riceReceivedKg -
    data.midDayMeal.riceConsumedKg;

  return (
    <div className="min-h-screen bg-softblue">
      {/* Top Action Bar (hidden during print) */}
      <div className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-6 py-3.5 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToEdit}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <Pencil className="h-3.5 w-3.5" />
              Back to Edit
            </button>
            <div>
              <h1 className="text-sm font-bold text-navy">
                4-Page Legal Print Preview — {data.month} {data.year}
              </h1>
              <p className="text-[11px] text-mutedgrey">
                Paper size: Legal Portrait (8.5in × 14in) • 4 Pages
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSaveToDrive}
              disabled={savingDrive}
              className="inline-flex items-center gap-2 rounded-xl bg-teal px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal/90 disabled:opacity-60"
            >
              <CloudUpload className="h-4 w-4" />
              {savingDrive ? 'Uploading PDF & JSON...' : 'Save to Google Drive'}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-navy/90"
            >
              <Printer className="h-4 w-4" />
              Print (4 Legal Pages)
            </button>
          </div>
        </div>

        {savedSuccess && (
          <div className="mx-auto mt-2.5 flex max-w-6xl items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            {savedSuccess}
          </div>
        )}
        {driveError && (
          <div className="mx-auto mt-2.5 max-w-6xl rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
            {driveError}
          </div>
        )}
      </div>

      {/* 4-Page Legal Sheets */}
      <div className="print-container flex flex-col items-center gap-8 py-8">
        <div ref={printRootRef} className="flex flex-col items-center gap-8 print:gap-0">
          {/* LEGAL PAGE 1: Front Left */}
          <section className="legal-page-sheet font-tamil text-[11px] leading-snug">
            <div className="border-2 border-black p-3 h-full flex flex-col justify-between">
              <div>
                <div className="border-b-2 border-black pb-2 text-center">
                  <h2 className="text-sm font-bold">
                    தமிழ்நாடு பள்ளிக் கல்வித் துறை — மாதாந்திர அறிக்கை (MONTHLY RETURN)
                  </h2>
                  <p className="text-[11px] font-semibold">
                    பக்கம் 1 / 4 (Front Left) — {data.month} {data.year}
                  </p>
                </div>

                <table className="mt-3 w-full border-collapse border border-black text-[11px]">
                  <tbody>
                    <tr>
                      <td className="border border-black p-1.5 font-bold w-1/3">
                        பள்ளியின் பெயர் / School Name
                      </td>
                      <td className="border border-black p-1.5" colSpan={3}>
                        {data.schoolName || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-1.5 font-bold">UDISE குறியீடு</td>
                      <td className="border border-black p-1.5">{data.udiseCode || '-'}</td>
                      <td className="border border-black p-1.5 font-bold">வேலை நாட்கள்</td>
                      <td className="border border-black p-1.5">{data.totalWorkingDays}</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-1.5 font-bold">ஒன்றியம் / Block</td>
                      <td className="border border-black p-1.5">{data.block || '-'}</td>
                      <td className="border border-black p-1.5 font-bold">மாவட்டம் / District</td>
                      <td className="border border-black p-1.5">{data.district || '-'}</td>
                    </tr>
                  </tbody>
                </table>

                <h3 className="mt-4 mb-1.5 font-bold text-xs">
                  1. வகுப்பு வாரியான மாணவர் சேர்க்கை மற்றும் வருகை விவரம்
                </h3>
                <table className="w-full border-collapse border border-black text-center text-[10px]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-black p-1" rowSpan={2}>
                        வகுப்பு
                      </th>
                      <th className="border border-black p-1" colSpan={2}>
                        OC
                      </th>
                      <th className="border border-black p-1" colSpan={2}>
                        BC
                      </th>
                      <th className="border border-black p-1" colSpan={2}>
                        MBC
                      </th>
                      <th className="border border-black p-1" colSpan={2}>
                        SC
                      </th>
                      <th className="border border-black p-1" colSpan={2}>
                        ST
                      </th>
                      <th className="border border-black p-1" colSpan={3}>
                        மொத்தம்
                      </th>
                      <th className="border border-black p-1" colSpan={2}>
                        மொத்த வருகை
                      </th>
                    </tr>
                    <tr className="bg-slate-100">
                      <th className="border border-black p-0.5">ஆ</th>
                      <th className="border border-black p-0.5">பெ</th>
                      <th className="border border-black p-0.5">ஆ</th>
                      <th className="border border-black p-0.5">பெ</th>
                      <th className="border border-black p-0.5">ஆ</th>
                      <th className="border border-black p-0.5">பெ</th>
                      <th className="border border-black p-0.5">ஆ</th>
                      <th className="border border-black p-0.5">பெ</th>
                      <th className="border border-black p-0.5">ஆ</th>
                      <th className="border border-black p-0.5">பெ</th>
                      <th className="border border-black p-0.5">ஆ</th>
                      <th className="border border-black p-0.5">பெ</th>
                      <th className="border border-black p-0.5">கூ</th>
                      <th className="border border-black p-0.5">ஆ</th>
                      <th className="border border-black p-0.5">பெ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.classEnrolment.map((row) => {
                      const s = sumClassRow(row);
                      return (
                        <tr key={row.className}>
                          <td className="border border-black p-1 font-bold">{row.className}</td>
                          <td className="border border-black p-1">{row.boysOC}</td>
                          <td className="border border-black p-1">{row.girlsOC}</td>
                          <td className="border border-black p-1">{row.boysBC}</td>
                          <td className="border border-black p-1">{row.girlsBC}</td>
                          <td className="border border-black p-1">{row.boysMBC}</td>
                          <td className="border border-black p-1">{row.girlsMBC}</td>
                          <td className="border border-black p-1">{row.boysSC}</td>
                          <td className="border border-black p-1">{row.girlsSC}</td>
                          <td className="border border-black p-1">{row.boysST}</td>
                          <td className="border border-black p-1">{row.girlsST}</td>
                          <td className="border border-black p-1 font-bold">{s.boys}</td>
                          <td className="border border-black p-1 font-bold">{s.girls}</td>
                          <td className="border border-black p-1 font-bold">{s.total}</td>
                          <td className="border border-black p-1">{row.totalAttendanceBoys}</td>
                          <td className="border border-black p-1">{row.totalAttendanceGirls}</td>
                        </tr>
                      );
                    })}
                    <tr className="bg-slate-100 font-bold">
                      <td className="border border-black p-1" colSpan={11}>
                        மொத்த கூடுதல் (Grand Total)
                      </td>
                      <td className="border border-black p-1">{grandTotals.boys}</td>
                      <td className="border border-black p-1">{grandTotals.girls}</td>
                      <td className="border border-black p-1">{grandTotals.total}</td>
                      <td className="border border-black p-1">{grandTotals.attB}</td>
                      <td className="border border-black p-1">{grandTotals.attG}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex justify-between border-t border-black pt-2 text-[10px]">
                <span>Lumetaro Digital MR</span>
                <span>Page 1 of 4 (Front Left)</span>
              </div>
            </div>
          </section>

          {/* LEGAL PAGE 2: Front Right */}
          <section className="legal-page-sheet font-tamil text-[11px] leading-snug">
            <div className="border-2 border-black p-3 h-full flex flex-col justify-between">
              <div>
                <div className="border-b-2 border-black pb-2 text-center">
                  <h2 className="text-sm font-bold">
                    2. ஆசிரியர் வருகை மற்றும் ஊதிய விவரம் (STAFF &amp; PAY PARTICULARS)
                  </h2>
                  <p className="text-[11px] font-semibold">
                    பக்கம் 2 / 4 (Front Right) — {data.month} {data.year}
                  </p>
                </div>

                <table className="mt-3 w-full border-collapse border border-black text-center text-[11px]">
                  <tbody>
                    <tr>
                      <td className="border border-black p-1.5 font-bold">
                        அனுமதிக்கப்பட்ட பணியிடங்கள்: {data.sanctionedPosts}
                      </td>
                      <td className="border border-black p-1.5 font-bold">
                        பணிபுரிவோர்: {data.workingPosts}
                      </td>
                      <td className="border border-black p-1.5 font-bold">
                        காலியிடங்கள்: {data.vacantPosts}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <table className="mt-3 w-full border-collapse border border-black text-[10px]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-black p-1">வ.எண்</th>
                      <th className="border border-black p-1 text-left">ஆசிரியர் பெயர் &amp; பதவி</th>
                      <th className="border border-black p-1">IFHRMS எண்</th>
                      <th className="border border-black p-1">வருகை</th>
                      <th className="border border-black p-1">CL</th>
                      <th className="border border-black p-1">EL/ML</th>
                      <th className="border border-black p-1">மொத்த ஊதியம்</th>
                      <th className="border border-black p-1">பிடித்தம்</th>
                      <th className="border border-black p-1">நிகர ஊதியம்</th>
                      <th className="border border-black p-1">குறிப்பு</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.teacherAttendance.map((t, i) => (
                      <tr key={t.id}>
                        <td className="border border-black p-1 text-center">{i + 1}</td>
                        <td className="border border-black p-1">
                          <div className="font-bold">{t.name || '-'}</div>
                          <div className="text-[9px]">{t.designation}</div>
                        </td>
                        <td className="border border-black p-1 text-center">{t.ifhrmsId || '-'}</td>
                        <td className="border border-black p-1 text-center">{t.daysPresent}</td>
                        <td className="border border-black p-1 text-center">{t.casualLeave}</td>
                        <td className="border border-black p-1 text-center">
                          {t.earnedLeave + t.medicalLeave}
                        </td>
                        <td className="border border-black p-1 text-right">{t.grossPay}</td>
                        <td className="border border-black p-1 text-right">{t.deductions}</td>
                        <td className="border border-black p-1 text-right font-bold">{t.netPay}</td>
                        <td className="border border-black p-1">{t.remarks || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex justify-between border-t border-black pt-2 text-[10px]">
                <span>{data.schoolName}</span>
                <span>Page 2 of 4 (Front Right)</span>
              </div>
            </div>
          </section>

          {/* LEGAL PAGE 3: Back Top Half */}
          <section className="legal-page-sheet font-tamil text-[11px] leading-snug">
            <div className="border-2 border-black p-3 h-full flex flex-col justify-between">
              <div>
                <div className="border-b-2 border-black pb-2 text-center">
                  <h2 className="text-sm font-bold">
                    3. புரட்சித் தலைவர் எம்.ஜி.ஆர் சத்துணவுத் திட்ட அறிக்கை (MID-DAY MEAL)
                  </h2>
                  <p className="text-[11px] font-semibold">
                    பக்கம் 3 / 4 (Back Top Half) — {data.month} {data.year}
                  </p>
                </div>

                <table className="mt-4 w-full border-collapse border border-black text-[11px]">
                  <tbody>
                    <tr>
                      <td className="border border-black p-2 font-bold w-1/2">
                        சத்துணவு அமைப்பாளர் பெயர்
                      </td>
                      <td className="border border-black p-2">
                        {data.midDayMeal.organizerName || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">
                        சத்துணவு உண்ணும் மாணவர்கள் எண்ணிக்கை
                      </td>
                      <td className="border border-black p-2">
                        {data.midDayMeal.beneficiariesEnrolled}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">
                        மாதத்தில் வழங்கப்பட்ட மொத்த உணவுகள்
                      </td>
                      <td className="border border-black p-2">
                        {data.midDayMeal.mealsServedTotal}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">
                        அரிசி ஆரம்ப இருப்பு (கிலோ)
                      </td>
                      <td className="border border-black p-2">{data.midDayMeal.riceOpeningKg} Kg</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">
                        மாதத்தில் வரவு (கிலோ)
                      </td>
                      <td className="border border-black p-2">{data.midDayMeal.riceReceivedKg} Kg</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">
                        செலவு செய்யப்பட்ட அரிசி (கிலோ)
                      </td>
                      <td className="border border-black p-2">{data.midDayMeal.riceConsumedKg} Kg</td>
                    </tr>
                    <tr className="bg-slate-100 font-bold">
                      <td className="border border-black p-2">அரிசி இறுதி இருப்பு (கிலோ)</td>
                      <td className="border border-black p-2">{riceClosing} Kg</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">பருப்பு செலவு (கிலோ)</td>
                      <td className="border border-black p-2">{data.midDayMeal.dalConsumedKg} Kg</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">சமையல் எண்ணெய் (லிட்டர்)</td>
                      <td className="border border-black p-2">
                        {data.midDayMeal.oilConsumedLitres} L
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">
                        வழங்கப்பட்ட முட்டைகள் எண்ணிக்கை
                      </td>
                      <td className="border border-black p-2">{data.midDayMeal.eggsDistributed}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex justify-between border-t border-black pt-2 text-[10px]">
                <span>{data.schoolName}</span>
                <span>Page 3 of 4 (Back Top Half)</span>
              </div>
            </div>
          </section>

          {/* LEGAL PAGE 4: Back Bottom Half */}
          <section className="legal-page-sheet font-tamil text-[11px] leading-snug">
            <div className="border-2 border-black p-3 h-full flex flex-col justify-between">
              <div>
                <div className="border-b-2 border-black pb-2 text-center">
                  <h2 className="text-sm font-bold">
                    4. நலத்திட்டங்கள், SMC கூட்டம் &amp; தலைமை ஆசிரியர் உறுதிமொழி
                  </h2>
                  <p className="text-[11px] font-semibold">
                    பக்கம் 4 / 4 (Back Bottom Half) — {data.month} {data.year}
                  </p>
                </div>

                <table className="mt-4 w-full border-collapse border border-black text-[11px]">
                  <tbody>
                    <tr>
                      <td className="border border-black p-2 font-bold w-1/2">
                        விலையில்லாப் பாடநூல்கள்
                      </td>
                      <td className="border border-black p-2">{data.schemes.textbooksDistributed}</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">நோட்டுப் புத்தகங்கள்</td>
                      <td className="border border-black p-2">{data.schemes.notebooksDistributed}</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">விலையில்லாச் சீருடைகள்</td>
                      <td className="border border-black p-2">{data.schemes.uniformsDistributed}</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">
                        புத்தகப் பை / மிதிவண்டி
                      </td>
                      <td className="border border-black p-2">{data.schemes.bicyclesOrBags}</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">
                        SMC கூட்டம் நடைபெற்ற நாள் &amp; வருகை
                      </td>
                      <td className="border border-black p-2">
                        {data.schemes.smcMeetingDate || '-'} ({data.schemes.smcMembersPresent} பேர்)
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 font-bold">
                        ஆய்வு மற்றும் பொதுக் குறிப்புகள்
                      </td>
                      <td className="border border-black p-2">{data.schemes.inspectionRemarks}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="mt-6 border border-black p-3">
                  <h4 className="font-bold underline">உறுதிமொழி (DECLARATION)</h4>
                  <p className="mt-2">
                    மேற்கண்ட {data.month} {data.year} மாதத்திற்கான மாதாந்திர அறிக்கை விவரங்கள்
                    அனைத்தும் பள்ளிப் பதிவேடுகளின்படி உண்மையானவை என சான்றளிக்கப்படுகிறது.
                  </p>

                  <div className="mt-10 flex items-end justify-between">
                    <div>
                      <p>இடம்: {data.declarationPlace || '-'}</p>
                      <p>நாள்: {data.declarationDate || '-'}</p>
                    </div>
                    <div className="text-center">
                      <p className="font-bold">தலைமை ஆசிரியர் கையொப்பம் &amp; முத்திரை</p>
                      <p className="mt-1 text-[10px]">({data.headmasterName || 'Headmaster'})</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex justify-between border-t border-black pt-2 text-[10px]">
                <span>{data.schoolName}</span>
                <span>Page 4 of 4 (Back Bottom Half)</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
