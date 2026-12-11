import React from 'react';
import { createPortal } from 'react-dom';
import { Delete, Space, X } from 'lucide-react';

export interface OskTargetHandler {
  insertChar: (char: string) => void;
  backspace: () => void;
}

let activeOskTarget: OskTargetHandler | null = null;

export function setActiveOskTarget(handler: OskTargetHandler | null): void {
  activeOskTarget = handler;
}

export function dispatchOskInsert(char: string): void {
  activeOskTarget?.insertChar(char);
}

export function dispatchOskBackspace(): void {
  activeOskTarget?.backspace();
}

interface TamilVirtualKeyboardProps {
  onInsert?: (char: string) => void;
  onBackspace?: () => void;
  onClose: () => void;
}

const VOWELS = ['அ', 'ஆ', 'இ', 'ஈ', 'உ', 'ஊ', 'எ', 'ஏ', 'ஐ', 'ஒ', 'ஓ', 'ஔ', 'ஃ'];
const CONSONANTS = [
  'க',
  'ங',
  'ச',
  'ஞ',
  'ட',
  'ண',
  'த',
  'ந',
  'ப',
  'ம',
  'ய',
  'ர',
  'ல',
  'வ',
  'ழ',
  'ள',
  'ற',
  'ன',
];
const GRANTHA = ['ஜ', 'ஷ', 'ஸ', 'ஹ', 'க்ஷ', 'ஸ்ரீ'];
const VOWEL_SIGNS = [
  { label: '்', char: '்', title: 'Pulli (மெய்)' },
  { label: 'ா', char: 'ா', title: 'ஆ' },
  { label: 'ி', char: 'ி', title: 'இ' },
  { label: 'ீ', char: 'ீ', title: 'ஈ' },
  { label: 'ு', char: 'ு', title: 'உ' },
  { label: 'ூ', char: 'ூ', title: 'ஊ' },
  { label: 'ெ', char: 'ெ', title: 'எ' },
  { label: 'ே', char: 'ே', title: 'ஏ' },
  { label: 'ை', char: 'ை', title: 'ஐ' },
  { label: 'ொ', char: 'ொ', title: 'ஒ' },
  { label: 'ோ', char: 'ோ', title: 'ஓ' },
  { label: 'ௌ', char: 'ௌ', title: 'ஔ' },
];

export const TamilVirtualKeyboard: React.FC<TamilVirtualKeyboardProps> = ({
  onInsert = dispatchOskInsert,
  onBackspace = dispatchOskBackspace,
  onClose,
}) => {
  const preventFocusLoss = (e: React.MouseEvent) => e.preventDefault();

  const keyBtnClass =
    'flex h-8 min-w-[2rem] items-center justify-center rounded-md border border-slate-200 bg-white px-2 text-sm font-tamil font-semibold text-navy shadow-sm transition hover:border-teal hover:bg-softblue active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-teal dark:hover:bg-slate-700';

  return createPortal(
    <div
      onMouseDown={preventFocusLoss}
      className="fixed bottom-16 right-4 z-[9999] w-[350px] sm:w-[440px] max-w-[calc(100vw-2rem)] rounded-2xl border border-teal/40 bg-white p-3.5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
        <span className="text-[11px] font-bold text-navy font-tamil dark:text-slate-200">
          தமிழ் விசைப்பலகை / Tamil On-Screen Keyboard
        </span>
        <button
          type="button"
          onMouseDown={preventFocusLoss}
          onClick={onClose}
          className="rounded p-0.5 text-mutedgrey hover:bg-slate-100 hover:text-navy dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-2">
        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-teal">
            குறியீடுகள் (Vowel Signs)
          </p>
          <div className="flex flex-wrap gap-1">
            {VOWEL_SIGNS.map((sign) => (
              <button
                key={sign.char}
                type="button"
                title={sign.title}
                onMouseDown={preventFocusLoss}
                onClick={() => onInsert(sign.char)}
                className="flex h-8 min-w-[2rem] items-center justify-center rounded-md border border-teal/30 bg-softblue px-2 text-sm font-tamil font-bold text-teal hover:bg-teal hover:text-white dark:bg-slate-800 dark:text-teal dark:hover:bg-teal dark:hover:text-white"
              >
                {sign.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            உயிரெழுத்துக்கள் (Vowels)
          </p>
          <div className="flex flex-wrap gap-1">
            {VOWELS.map((ch) => (
              <button
                key={ch}
                type="button"
                onMouseDown={preventFocusLoss}
                onClick={() => onInsert(ch)}
                className={keyBtnClass}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            மெய்யெழுத்துக்கள் (Consonants)
          </p>
          <div className="flex flex-wrap gap-1">
            {CONSONANTS.map((ch) => (
              <button
                key={ch}
                type="button"
                onMouseDown={preventFocusLoss}
                onClick={() => onInsert(ch)}
                className={keyBtnClass}
              >
                {ch}
              </button>
            ))}
            {GRANTHA.map((ch) => (
              <button
                key={ch}
                type="button"
                onMouseDown={preventFocusLoss}
                onClick={() => onInsert(ch)}
                className={keyBtnClass}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={() => onInsert(' ')}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs font-semibold text-navy hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Space className="h-3.5 w-3.5" />
            Space
          </button>
          <button
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={onBackspace}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300"
          >
            <Delete className="h-3.5 w-3.5" />
            Backspace
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
