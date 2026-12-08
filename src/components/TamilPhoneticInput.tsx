import React, { useState } from 'react';
import { transliterateToTamil } from '../lib/tamilPhonetic';

interface TamilPhoneticInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  multiline?: boolean;
  rows?: number;
  defaultTamil?: boolean;
}

export const TamilPhoneticInput: React.FC<TamilPhoneticInputProps> = ({
  value,
  onChange,
  placeholder,
  className = '',
  multiline = false,
  rows = 2,
  defaultTamil = true,
}) => {
  const [isTamilMode, setIsTamilMode] = useState(defaultTamil);
  const [buffer, setBuffer] = useState('');

  const handleTextChange = (raw: string) => {
    if (!isTamilMode) {
      setBuffer('');
      onChange(raw);
      return;
    }

    // Transliterate only newly typed ASCII word segments at the end or when space/punctuation is entered
    // Simple reliable approach: split by whitespace, transliterate any trailing ASCII token if user just typed a space,
    // or live-convert ASCII tokens while preserving already-converted Tamil characters.
    const converted = raw.replace(/[A-Za-z]+/g, (word) => transliterateToTamil(word));
    setBuffer(raw);
    onChange(converted);
  };

  const baseInputClass = `w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-20 text-sm text-navy placeholder:text-slate-400 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20 font-tamil ${className}`;

  return (
    <div className="relative w-full" data-buffer-len={buffer.length}>
      {multiline ? (
        <textarea
          rows={rows}
          value={value}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={placeholder}
          className={baseInputClass}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={placeholder}
          className={baseInputClass}
        />
      )}
      <button
        type="button"
        onClick={() => setIsTamilMode((prev) => !prev)}
        title={isTamilMode ? 'Switch to English (ABC)' : 'Switch to Tamil Phonetic (தமிழ்)'}
        className={`absolute right-2 top-1.5 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
          isTamilMode
            ? 'bg-teal text-white hover:bg-teal/90'
            : 'bg-slate-100 text-navy hover:bg-slate-200'
        }`}
      >
        {isTamilMode ? 'தமிழ்' : 'ABC'}
      </button>
    </div>
  );
};
