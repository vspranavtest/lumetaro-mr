import React from 'react';

export const BackgroundIllustrations: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
      {/* Subtle atmospheric glows + soft blur overlay */}
      <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal/15 blur-3xl dark:bg-teal/20" />
      <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-navy/10 blur-3xl dark:bg-sky-500/10" />
      <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-teal/10 blur-3xl dark:bg-teal/15" />
      <div className="absolute inset-0 backdrop-blur-[1.5px]" />

      {/* Subtle architectural block grid pattern (top-left) */}
      <svg
        className="absolute left-4 top-16 h-64 w-64 text-teal/15 dark:text-teal/15"
        viewBox="0 0 240 240"
        fill="none"
      >
        <rect x="12" y="16" width="56" height="56" rx="14" stroke="currentColor" strokeWidth="1.8" />
        <rect x="80" y="16" width="56" height="56" rx="14" className="fill-teal/10 dark:fill-teal/15" />
        <rect x="12" y="84" width="56" height="56" rx="14" className="fill-navy/5 dark:fill-slate-400/10" />
        <rect x="80" y="84" width="124" height="56" rx="14" stroke="currentColor" strokeWidth="1.8" strokeDasharray="5 5" />
        <rect x="148" y="16" width="56" height="56" rx="14" stroke="currentColor" strokeWidth="1.8" />
        <rect x="12" y="152" width="124" height="44" rx="12" stroke="currentColor" strokeWidth="1.5" />
      </svg>

      {/* Top-right decorative book & block tiles */}
      <svg
        className="absolute right-6 top-20 h-56 w-56 text-teal/15 dark:text-teal/20"
        viewBox="0 0 220 220"
        fill="none"
      >
        <rect x="22" y="22" width="176" height="176" rx="32" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 6" />
        <rect x="40" y="40" width="140" height="140" rx="24" className="fill-white/40 dark:fill-slate-800/30" />
        <path
          d="M68 84C68 80.6863 70.6863 78 74 78H102C106.418 78 110 81.5817 110 86V138C110 134.686 107.314 132 104 132H74C70.6863 132 68 134.686 68 138V84Z"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M152 84C152 80.6863 149.314 78 146 78H118C113.582 78 110 81.5817 110 86V138C110 134.686 112.686 132 116 132H146C149.314 132 152 134.686 152 138V84Z"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M80 94H98M80 106H98M122 94H140M122 106H140" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>

      {/* Mid-right stepped report / chart block illustration */}
      <svg
        className="absolute right-12 bottom-36 h-48 w-56 text-navy/10 dark:text-slate-400/10"
        viewBox="0 0 220 180"
        fill="none"
      >
        <rect x="16" y="20" width="188" height="140" rx="20" stroke="currentColor" strokeWidth="2" />
        <rect x="34" y="40" width="60" height="14" rx="7" className="fill-teal/20 dark:fill-teal/25" />
        <rect x="34" y="66" width="150" height="10" rx="5" className="fill-current" />
        <rect x="34" y="94" width="32" height="46" rx="8" className="fill-teal/20 dark:fill-teal/25" />
        <rect x="78" y="84" width="32" height="56" rx="8" className="fill-current" />
        <rect x="122" y="102" width="32" height="38" rx="8" className="fill-teal/20 dark:fill-teal/25" />
        <rect x="166" y="78" width="18" height="62" rx="6" className="fill-current" />
      </svg>

      {/* Bottom-left document & stacked blocks illustration */}
      <svg
        className="absolute left-8 bottom-24 h-52 w-52 text-navy/10 dark:text-slate-400/10"
        viewBox="0 0 200 200"
        fill="none"
      >
        <rect x="24" y="34" width="96" height="128" rx="16" className="fill-white/40 dark:fill-slate-800/30" stroke="currentColor" strokeWidth="2.2" />
        <path d="M44 62H100M44 82H100M44 102H86M44 122H76" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="108" y="96" width="66" height="66" rx="16" className="fill-teal/15 dark:fill-teal/20" stroke="currentColor" strokeWidth="1.8" />
        <path d="M126 129L137 140L158 119" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      {/* Subtle layered bottom wave */}
      <svg
        className="absolute bottom-0 left-0 h-52 w-full opacity-45 dark:opacity-20"
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M0 140C280 80 540 200 840 140C1120 84 1290 120 1440 90V240H0V140Z"
          className="fill-white/70 dark:fill-slate-800/60"
        />
        <path
          d="M0 185C340 135 660 225 990 175C1210 142 1350 165 1440 155V240H0V185Z"
          className="fill-teal/15 dark:fill-teal/20"
        />
      </svg>
    </div>
  );
};
