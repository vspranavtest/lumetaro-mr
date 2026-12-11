import React, { useEffect, useState } from 'react';
import { Keyboard, CheckCircle2, Globe } from 'lucide-react';
import {
  getTamilOskEnabled,
  TAMIL_OSK_EVENT,
  useTypingLang,
  useUiLang,
} from '../lib/usageAndTheme';
import { TamilVirtualKeyboard } from './TamilVirtualKeyboard';

interface CommonTypingBarProps {
  saveStatusText?: string;
}

export const CommonTypingBar: React.FC<CommonTypingBarProps> = ({ saveStatusText }) => {
  const [typingLang, setTypingLang] = useTypingLang();
  const [uiLang, setUiLang] = useUiLang();
  const [oskEnabled, setOskEnabled] = useState<boolean>(() => getTamilOskEnabled());
  const [showOsk, setShowOsk] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const enabled = (e as CustomEvent<boolean>).detail;
      setOskEnabled(enabled);
      if (!enabled) setShowOsk(false);
    };
    window.addEventListener(TAMIL_OSK_EVENT, handler);
    return () => window.removeEventListener(TAMIL_OSK_EVENT, handler);
  }, []);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Left: Save status */}
        <div className="flex items-center gap-2 text-teal font-medium">
          {saveStatusText ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{saveStatusText}</span>
            </>
          ) : (
            <span className="text-slate-600 dark:text-slate-400">
              {uiLang === 'ta' ? 'உள்ளூரில் சேமிக்கப்பட்டது' : 'Saved locally'}
            </span>
          )}
        </div>

        {/* Center/Right: Common Typing Toggle + Optional Common Tamil OSK + UI Language */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-softblue/70 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <span className="px-2 text-[11px] font-medium text-slate-700 dark:text-slate-300">
              {uiLang === 'ta' ? 'தட்டச்சு:' : 'Typing:'}
            </span>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setTypingLang('ta')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                typingLang === 'ta'
                  ? 'bg-teal text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              தமிழ்
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setTypingLang('en')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                typingLang === 'en'
                  ? 'bg-teal text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              ABC
            </button>
          </div>

          {oskEnabled && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setShowOsk((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                showOsk
                  ? 'border-teal bg-teal text-white'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" />
              {uiLang === 'ta' ? 'விசைப்பலகை' : 'Keyboard'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setUiLang(uiLang === 'ta' ? 'en' : 'ta')}
            title="Switch Interface Language"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Globe className="h-3.5 w-3.5 text-teal" />
            {uiLang === 'ta' ? 'English' : 'தமிழ்'}
          </button>
        </div>
      </div>

      {oskEnabled && showOsk && <TamilVirtualKeyboard onClose={() => setShowOsk(false)} />}
    </>
  );
};
