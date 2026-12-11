import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  fetchGoogleTamilCandidates,
  getCachedGoogleCandidates,
  getTamilCandidates,
  transliterateWordToTamil,
} from '../lib/tamilPhonetic';
import { useTypingLang } from '../lib/usageAndTheme';
import { setActiveOskTarget } from './TamilVirtualKeyboard';

interface TamilPhoneticInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  multiline?: boolean;
  rows?: number;
  defaultTamil?: boolean;
}

const COMMIT_BOUNDARY_RE = /([\s.,;:!?/()\-]+)$/;

export const TamilPhoneticInput: React.FC<TamilPhoneticInputProps> = ({
  value,
  onChange,
  placeholder,
  className = '',
  multiline = false,
  rows = 2,
  defaultTamil = true,
}) => {
  const [globalTypingLang] = useTypingLang();
  const isTamilMode = defaultTamil ? globalTypingLang === 'ta' : false;

  const [focused, setFocused] = useState(false);
  const [anchorRect, setAnchorRect] = useState<{
    top: number;
    bottom: number;
    left: number;
    width: number;
  } | null>(null);
  const [remoteCandidates, setRemoteCandidates] = useState<string[] | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputElRef = useRef<HTMLInputElement>(null);
  const textareaElRef = useRef<HTMLTextAreaElement>(null);
  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  const getActiveElement = useCallback((): HTMLInputElement | HTMLTextAreaElement | null => {
    return multiline ? textareaElRef.current : inputElRef.current;
  }, [multiline]);

  const updateAnchorRect = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setAnchorRect({ top: r.top, bottom: r.bottom, left: r.left, width: r.width });
  }, []);

  const registerAsOskTarget = useCallback(() => {
    setActiveOskTarget({
      insertChar: (char: string) => {
        const el = getActiveElement();
        const currentVal = latestValueRef.current;
        const start = el?.selectionStart ?? currentVal.length;
        const end = el?.selectionEnd ?? currentVal.length;
        const next = currentVal.slice(0, start) + char + currentVal.slice(end);
        onChange(next);
        requestAnimationFrame(() => {
          const target = getActiveElement();
          if (target) {
            target.focus();
            const pos = start + char.length;
            target.setSelectionRange(pos, pos);
          }
        });
      },
      backspace: () => {
        const el = getActiveElement();
        const currentVal = latestValueRef.current;
        const start = el?.selectionStart ?? currentVal.length;
        const end = el?.selectionEnd ?? currentVal.length;
        if (start === 0 && end === 0) return;
        let next: string;
        let nextPos: number;
        if (start !== end) {
          next = currentVal.slice(0, start) + currentVal.slice(end);
          nextPos = start;
        } else {
          next = currentVal.slice(0, start - 1) + currentVal.slice(end);
          nextPos = start - 1;
        }
        onChange(next);
        requestAnimationFrame(() => {
          const target = getActiveElement();
          if (target) {
            target.focus();
            target.setSelectionRange(nextPos, nextPos);
          }
        });
      },
    });
  }, [getActiveElement, onChange]);

  const trailingWordMatch = useMemo(() => {
    if (!isTamilMode) return null;
    return /([A-Za-z]+)$/.exec(value);
  }, [value, isTamilMode]);

  const activeLatinWord = trailingWordMatch ? trailingWordMatch[1] : '';

  const offlineCandidates = useMemo(
    () => (activeLatinWord ? getTamilCandidates(activeLatinWord) : []),
    [activeLatinWord]
  );

  const needsFloatingPopup = focused && isTamilMode && offlineCandidates.length > 0;
  useEffect(() => {
    if (!needsFloatingPopup) return;
    updateAnchorRect();
    window.addEventListener('scroll', updateAnchorRect, true);
    window.addEventListener('resize', updateAnchorRect);
    return () => {
      window.removeEventListener('scroll', updateAnchorRect, true);
      window.removeEventListener('resize', updateAnchorRect);
    };
  }, [needsFloatingPopup, updateAnchorRect]);

  useEffect(() => {
    if (!isTamilMode || !activeLatinWord) {
      setRemoteCandidates(null);
      return;
    }

    const cached = getCachedGoogleCandidates(activeLatinWord);
    if (cached) {
      setRemoteCandidates(cached);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchGoogleTamilCandidates(activeLatinWord, controller.signal).then((res) => {
        if (!controller.signal.aborted && res.length > 0) {
          setRemoteCandidates(res);
        }
      });
    }, 60);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeLatinWord, isTamilMode]);

  const candidates =
    remoteCandidates && remoteCandidates.length > 0 ? remoteCandidates : offlineCandidates;

  const syncConvertWord = (word: string): string => {
    const cached = getCachedGoogleCandidates(word);
    if (cached && cached.length > 0) return cached[0];
    return transliterateWordToTamil(word);
  };

  const commitAllLatinSync = (text: string): string => {
    return text.replace(/[A-Za-z]+/g, (word) => syncConvertWord(word));
  };

  const handleTextChange = (raw: string) => {
    if (!isTamilMode) {
      onChange(raw);
      return;
    }

    const boundaryMatch = COMMIT_BOUNDARY_RE.exec(raw);
    if (boundaryMatch) {
      const delimiter = boundaryMatch[1];
      const beforeDelimiter = raw.slice(0, raw.length - delimiter.length);

      const lastWordMatch = /([A-Za-z]+)$/.exec(beforeDelimiter);
      const lastWord = lastWordMatch ? lastWordMatch[1] : '';
      const alreadyCached = lastWord ? getCachedGoogleCandidates(lastWord) : null;

      const convertedPrefix = commitAllLatinSync(beforeDelimiter);
      const nextValue = convertedPrefix + delimiter;
      onChange(nextValue);

      if (lastWord && !alreadyCached && lastWordMatch) {
        const offlineWord = transliterateWordToTamil(lastWord);
        const startOffset = commitAllLatinSync(
          beforeDelimiter.slice(0, lastWordMatch.index)
        ).length;
        fetchGoogleTamilCandidates(lastWord).then((suggestions) => {
          if (suggestions.length > 0 && suggestions[0] !== offlineWord) {
            const current = latestValueRef.current;
            const before = current.slice(0, startOffset);
            const after = current.slice(startOffset);
            if (after.startsWith(offlineWord)) {
              onChange(before + suggestions[0] + after.slice(offlineWord.length));
            }
          }
        });
      }
      return;
    }

    onChange(raw);
  };

  const applyCandidate = (tamilWord: string) => {
    if (!trailingWordMatch) return;
    const prefix = value.slice(0, trailingWordMatch.index);
    onChange(prefix + tamilWord + ' ');
    getActiveElement()?.focus();
  };

  const commitCurrentOrAll = () => {
    if (!/[A-Za-z]+/.test(value)) return;
    const lastWordMatch = /([A-Za-z]+)$/.exec(value);
    const lastWord = lastWordMatch ? lastWordMatch[1] : '';
    const alreadyCached = lastWord ? getCachedGoogleCandidates(lastWord) : null;
    const converted = commitAllLatinSync(value);
    onChange(converted);

    if (lastWord && !alreadyCached && lastWordMatch) {
      const offlineWord = transliterateWordToTamil(lastWord);
      const startOffset = commitAllLatinSync(value.slice(0, lastWordMatch.index)).length;
      fetchGoogleTamilCandidates(lastWord).then((suggestions) => {
        if (suggestions.length > 0 && suggestions[0] !== offlineWord) {
          const current = latestValueRef.current;
          const before = current.slice(0, startOffset);
          const after = current.slice(startOffset);
          if (after.startsWith(offlineWord)) {
            onChange(before + suggestions[0] + after.slice(offlineWord.length));
          }
        }
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!isTamilMode || !activeLatinWord) return;

    if (e.key === 'Tab' && candidates.length > 0) {
      e.preventDefault();
      applyCandidate(candidates[0]);
    } else if (e.key === 'Enter' && !multiline) {
      e.preventDefault();
      commitCurrentOrAll();
    }
  };

  const handleBlur = () => {
    setTimeout(() => {
      setFocused(false);
      if (isTamilMode) {
        commitCurrentOrAll();
      }
    }, 150);
  };

  const baseInputClass = `w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20 font-tamil dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 ${className}`;

  return (
    <div ref={containerRef} className="relative w-full">
      {multiline ? (
        <textarea
          ref={textareaElRef}
          rows={rows}
          value={value}
          onFocus={() => {
            setFocused(true);
            updateAnchorRect();
            registerAsOskTarget();
          }}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={placeholder}
          className={baseInputClass}
        />
      ) : (
        <input
          ref={inputElRef}
          type="text"
          value={value}
          onFocus={() => {
            setFocused(true);
            updateAnchorRect();
            registerAsOskTarget();
          }}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={placeholder}
          className={baseInputClass}
        />
      )}

      {/* Live Google / Offline Tamil Suggestion Chips (portaled above all layers) */}
      {focused &&
        isTamilMode &&
        candidates.length > 0 &&
        anchorRect &&
        createPortal(
          <div
            style={{
              top: anchorRect.bottom + 4,
              left: Math.max(12, Math.min(anchorRect.left, window.innerWidth - 320)),
            }}
            className="fixed z-[9999] flex flex-wrap items-center gap-1.5 rounded-xl border border-teal/30 bg-white px-2.5 py-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400">
              Space / Tab:
            </span>
            {candidates.map((cand, idx) => (
              <button
                key={cand}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyCandidate(cand);
                }}
                className={`rounded-md px-2 py-0.5 text-xs font-tamil font-semibold transition ${
                  idx === 0
                    ? 'bg-teal text-white hover:bg-teal/90'
                    : 'bg-softblue text-navy hover:bg-teal/20 dark:bg-slate-800 dark:text-slate-100'
                }`}
              >
                {cand}
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
};
