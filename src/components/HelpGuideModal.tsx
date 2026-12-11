import React, { useEffect, useState } from 'react';
import {
  X,
  BookOpen,
  CheckCircle2,
  Languages,
  CloudUpload,
  Printer,
  FolderOpen,
} from 'lucide-react';

interface HelpGuideModalProps {
  open: boolean;
  onClose: () => void;
  initialLang?: 'ta' | 'en';
}

export const HelpGuideModal: React.FC<HelpGuideModalProps> = ({
  open,
  onClose,
  initialLang = 'ta',
}) => {
  const [lang, setLang] = useState<'ta' | 'en'>(initialLang);

  useEffect(() => {
    if (open) {
      setLang(initialLang);
    }
  }, [open, initialLang]);

  if (!open) return null;

  const isTa = lang === 'ta';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal/10 text-teal">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 font-tamil dark:text-white">
                {isTa ? 'பயன்பாட்டு வழிமுறைகள்' : 'Instructions on How to Use'}
              </h2>
              <p className="text-xs text-slate-600 font-tamil dark:text-slate-400">
                {isTa
                  ? 'படிவம் நிரப்புதல், சேமிப்பு மற்றும் அச்சிடுவதற்கான எளிய வழிகாட்டி'
                  : 'Simple guide for teachers on filling, saving, and printing MR forms'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* English / Tamil Switch */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setLang('ta')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition font-tamil ${
                  isTa
                    ? 'bg-teal text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                <Languages className="h-3.5 w-3.5" />
                தமிழ்
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  !isTa
                    ? 'bg-teal text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                English
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Concise Teacher-Focused Manual */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-slate-700 font-tamil dark:text-slate-200">
          {/* 1. Basic Use & Where Data Is Saved */}
          <section className="rounded-xl border border-teal/20 bg-softblue/50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isTa ? '1. அடிப்படை பயன்பாடு & சேமிப்பு இடம்' : '1. Basic Overview & Where Your Files Are Saved'}
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />
                <span>
                  {isTa
                    ? 'நீங்கள் படிவத்தை நிரப்பும்போது எல்லா தகவல்களும் உங்கள் கணினி/மொபைலிலேயே (Local Draft) தானாகச் சேமிக்கப்படும். பாதியில் நிறுத்தினாலும் முகப்புப் பக்கத்தில் "நிலுவையில்" எனத் தெரியும் — அங்கிருந்து தொடரலாம்.'
                    : 'As you type, your form is auto-saved locally on your device. If you pause midway, it appears under your Dashboard list as "In Progress" so you can resume anytime.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <FolderOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />
                <span>
                  {isTa
                    ? 'இறுதியில் "Google Drive-ல் சேமி" என்பதை அழுத்தினால், உங்கள் Google Drive-ல் "Lumetaro - MR forms" என்ற கோப்புறையில் இறுதி PDF மற்றும் திருத்தக்கூடிய கோப்பு (JSON) சேமிக்கப்படும்.'
                    : 'When finished, clicking "Save to Google Drive" saves both your final PDF and editable data file inside the "Lumetaro - MR forms" folder in your Google Drive.'}
                </span>
              </li>
            </ul>
          </section>

          {/* 2. How to Fill Each Section */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isTa ? '2. ஒவ்வொரு பிரிவையும் நிரப்பும் முறை' : '2. How to Fill Each Section'}
            </h3>
            <ol className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
              {(isTa
                ? [
                    'முதல் முறை "ஆசிரியர் விவரங்களை நிர்வகிக்க" பகுதியில் பள்ளி விவரங்கள் மற்றும் ஆசிரியர்களின் பட்டியலைச் சேமித்தால், இனி எல்லா மாத அறிக்கைகளிலும் அவை தானாக நிரப்பப்படும்.',
                    'பிரிவு 1 (பொது விபரங்கள்): மாதம், ஆண்டு, பள்ளித் தகவல், கட்டிடம், சுகாதார வசதி, பள்ளி வேலை நாட்கள் ஆகியவற்றை நிரப்பவும்.',
                    'பிரிவு 2 (குடிக்கணக்கு விபரம்): கிராம ஜனத்தொகை மற்றும் 6–11, 11–14 வயது வாரியான எண்ணிக்கைகளைப் பதிவிடவும் (மொத்தம் தானாகக் கணக்கிடப்படும்).',
                    'பிரிவு 3 (ஆசிரியர் விபரம்): முன்னரே சேமித்த ஆசிரியர்கள் தானாக வருவார்கள்; தேவைப்பட்டால் அந்த மாதத்திற்கு மட்டும் திருத்தவோ அல்லது புதிய ஆசிரியரைச் சேர்க்கவோ செய்யலாம்.',
                    'பிரிவு 4 (மாணவர் வருகை): முதலில் "+ வகுப்பு சேர்" மூலம் வகுப்புகள் மற்றும் பிரிவுகளின் (A, B...) பெயர்களை அமைத்து, பின்னர் கீழே உள்ள அட்டவணையில் ஆண்/பெண் எண்ணிக்கைகளை நிரப்பவும்.',
                  ]
                : [
                    'First, open "Manage Teachers Details" on the Dashboard to save your school info and teacher roster once—it auto-fills every future Monthly Return.',
                    'Section 1 (General Details): Fill in the Month, Year, school details, building/sanitary counts, and working days.',
                    'Section 2 (Census / Kudikanakku): Enter village population and 6–11 / 11–14 age-group counts (totals calculate automatically).',
                    'Section 3 (Teachers Details): Saved teachers appear automatically; update any monthly changes like leave or salary if needed.',
                    'Section 4 (Student Attendance): First click "+ Add Class" to set up classes and section names (A, B...), then fill in boys/girls counts in the table below.',
                  ]
              ).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal/15 text-[10px] font-bold text-teal">
                    {idx + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* 3. Visual Tips for Confusing Features */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isTa ? '3. முக்கிய வசதிகளுக்கான குறிப்புகள்' : '3. Quick Visual Tips'}
            </h3>

            {/* Tip A: Class & Section Setup */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <p className="mb-2 text-xs font-bold text-slate-900 dark:text-white">
                {isTa ? 'மாணவர் வருகையில் வகுப்பு சேர்க்கும் முறை:' : 'Adding Classes & Sections (Section 4):'}
              </p>
              <div className="flex flex-col items-center gap-2 text-center text-[11px] sm:flex-row">
                <div className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900 sm:w-1/3">
                  <div className="font-bold text-teal">{isTa ? '1. + வகுப்பு சேர்' : '1. + Add Class'}</div>
                  <div className="text-slate-600 dark:text-slate-300">
                    {isTa ? 'வகுப்பு & பிரிவு எண்ணிக்கை' : 'Pick class & section count'}
                  </div>
                </div>
                <span className="font-bold text-teal">➔</span>
                <div className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900 sm:w-1/3">
                  <div className="font-bold text-teal">{isTa ? '2. பிரிவு பெயர்கள்' : '2. Name Sections'}</div>
                  <div className="text-slate-600 dark:text-slate-300">
                    {isTa ? 'பிரிவு 1: A, பிரிவு 2: B' : 'Sec 1: A, Sec 2: B'}
                  </div>
                </div>
                <span className="font-bold text-teal">➔</span>
                <div className="w-full rounded-lg border border-teal/30 bg-teal/5 px-2.5 py-2 dark:bg-teal/10 sm:w-1/3">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isTa ? '3. அட்டவணையில் நிரப்பவும்' : '3. Fill Counts'}
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    {isTa ? 'வகுப்பு வரிசை தயாராகும்' : 'Rows appear automatically'}
                  </div>
                </div>
              </div>
            </div>

            {/* Tip B: Tamil Typing & On-Screen Keyboard */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-teal px-2 py-0.5 font-bold text-white">தமிழ்</span>
                <span>
                  {isTa
                    ? 'கீழே உள்ள பட்டையில் தமிழ்/ஆங்கிலம் மாற்றலாம்.'
                    : 'Switch Tamil / English typing anytime from the bottom bar.'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-semibold dark:border-slate-600 dark:bg-slate-800">
                  ⌨️ {isTa ? 'விசைப்பலகை' : 'Keyboard'}
                </span>
                <span>
                  {isTa ? 'Settings-ல் இயக்கலாம்.' : 'Enable in Profile/Settings.'}
                </span>
              </div>
            </div>
          </section>

          {/* 4. How to Save & Print */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-800/30">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <CloudUpload className="h-4 w-4 text-teal" />
              <Printer className="h-4 w-4 text-teal" />
              {isTa ? '4. சேமித்தல் & அச்சிடுதல்' : '4. Saving & Printing'}
            </h3>
            <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">
              {isTa
                ? 'கடைசிப் பிரிவில் "முன்னோட்டம்" அழுத்தி 4 பக்கங்களையும் சரிபார்க்கவும். பின்னர் "Google Drive-ல் சேமி" என்பதை அழுத்தி சேமித்தவுடன், அச்சிட வேண்டுமா எனக் கேட்கும் — "Yes" அழுத்தினால் Google Drive-ல் உள்ள PDF திறக்கும்; அங்கிருந்து Legal (8.5" × 14") தாளில் அச்சிடலாம்.'
                : 'Click "Preview" on the final section to verify all 4 pages, then click "Save to Google Drive". After saving, choose "Yes" when prompted to open the PDF from Google Drive and print it on Legal (8.5" × 14") paper.'}
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-slate-100 px-6 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-teal px-5 py-2 text-xs font-semibold text-white hover:bg-teal/90"
          >
            {isTa ? 'சரி, புரிந்தது' : 'Got it'}
          </button>
        </div>
      </div>
    </div>
  );
};
