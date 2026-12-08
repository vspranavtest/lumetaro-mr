import React, { useState } from 'react';
import { isFirebaseConfigured, signInWithGoogle } from '../lib/firebase';

interface LoginPageProps {
  onSuccess: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    if (!isFirebaseConfigured) {
      setError(
        'Firebase is not configured yet. Please add your Firebase Web App keys to .env.local.'
      );
      return;
    }
    setLoading(true);
    try {
      await signInWithGoogle();
      onSuccess();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#EAF3F7] via-[#CFE5EC] to-[#287B83] px-4">
      {/* Subtle layered translucent abstract paper-cut wave SVG shapes */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        preserveAspectRatio="none"
        viewBox="0 0 1440 900"
        fill="none"
      >
        <path
          d="M0 540C240 460 480 620 760 560C1040 500 1240 380 1440 430V900H0V540Z"
          fill="#FFFFFF"
          fillOpacity="0.16"
        />
        <path
          d="M0 660C300 590 540 740 860 670C1140 610 1300 520 1440 560V900H0V660Z"
          fill="#183D50"
          fillOpacity="0.10"
        />
        <path
          d="M0 180C260 120 520 260 820 190C1100 125 1280 70 1440 120V0H0V180Z"
          fill="#FFFFFF"
          fillOpacity="0.14"
        />
      </svg>

      {/* Centered Single Frosted-Glass Card */}
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/60 bg-white/80 p-10 text-center shadow-2xl backdrop-blur-xl">
        {/* 1. Minimalist teal open-book SVG icon */}
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF3F7] shadow-sm">
          <svg
            className="h-8 w-8"
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M8 12C8 10.3431 9.34315 9 11 9H21C22.6569 9 24 10.3431 24 12V37C24 35.3431 22.6569 34 21 34H11C9.34315 34 8 35.3431 8 37V12Z"
              stroke="#287B83"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M40 12C40 10.3431 38.6569 9 37 9H27C25.3431 9 24 10.3431 24 12V37C24 35.3431 25.3431 34 27 34H37C38.6569 34 40 35.3431 40 37V12Z"
              stroke="#287B83"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* 2. Application Title */}
        <p className="text-lg font-semibold tracking-tight text-[#183D50]">Lumetaro</p>

        {/* 3. Main Heading */}
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#183D50]">
          Welcome Back
        </h1>

        {/* 4. Supporting Text */}
        <p className="mt-1.5 text-sm text-[#71828C]">Sign in to continue</p>

        {/* 5. Subtle Pill Badge */}
        <div className="mt-5 inline-flex items-center rounded-full border border-[#287B83]/30 bg-[#EAF3F7] px-3.5 py-1.5 text-xs font-medium text-[#183D50]">
          Easily digitize &amp; print your Monthly Return (MR) form
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-left text-xs text-red-700">
            {error}
          </div>
        )}

        {/* 6. Primary Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-[#183D50] shadow-sm transition hover:bg-slate-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {/* Official multicolored Google 'G' logo */}
          <svg className="h-5 w-5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
        </button>

        {/* 7. Bottom Caption */}
        <p className="mt-6 text-xs text-[#71828C]">
          Your account keeps your records private.
        </p>
      </div>
    </div>
  );
};
