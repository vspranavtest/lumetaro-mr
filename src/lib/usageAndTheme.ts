import { useEffect, useState } from 'react';
import type { UsageStats } from '../types/mr';

const THEME_KEY = 'lumetaro_theme';
const ACCENT_KEY = 'lumetaro_accent_color';
const TAMIL_OSK_KEY = 'lumetaro_tamil_osk';
const UI_LANG_KEY = 'lumetaro_ui_lang';
const TYPING_LANG_KEY = 'lumetaro_typing_lang';

export const TAMIL_OSK_EVENT = 'lumetaro-osk-change';
export const UI_LANG_EVENT = 'lumetaro-ui-lang-change';
export const TYPING_LANG_EVENT = 'lumetaro-typing-lang-change';

export type ThemeMode = 'light' | 'dark';
export type UiLang = 'ta' | 'en';
export type TypingLang = 'ta' | 'en';
export type AccentColorId = 'teal' | 'blue' | 'emerald' | 'indigo' | 'rose';

export const ACCENT_THEMES: Array<{
  id: AccentColorId;
  label: string;
  hex: string;
  rgb: string;
  softRgb: string;
}> = [
  { id: 'teal', label: 'Teal', hex: '#287B83', rgb: '40 123 131', softRgb: '234 243 247' },
  { id: 'blue', label: 'Ocean Blue', hex: '#2563EB', rgb: '37 99 235', softRgb: '239 246 255' },
  { id: 'emerald', label: 'Emerald', hex: '#059669', rgb: '5 150 105', softRgb: '236 253 245' },
  { id: 'indigo', label: 'Indigo', hex: '#4F46E5', rgb: '79 70 229', softRgb: '238 242 255' },
  { id: 'rose', label: 'Crimson', hex: '#BE123C', rgb: '190 18 60', softRgb: '255 241 242' },
];

export function getInitialTheme(): ThemeMode {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return 'light';
}

export function applyTheme(mode: ThemeMode): void {
  localStorage.setItem(THEME_KEY, mode);
  document.documentElement.classList.toggle('dark', mode === 'dark');
}

export function getInitialAccentColor(): AccentColorId {
  const saved = localStorage.getItem(ACCENT_KEY) as AccentColorId | null;
  if (saved && ACCENT_THEMES.some((t) => t.id === saved)) return saved;
  return 'teal';
}

export function applyAccentColor(id: AccentColorId): void {
  const found = ACCENT_THEMES.find((t) => t.id === id) || ACCENT_THEMES[0];
  localStorage.setItem(ACCENT_KEY, found.id);
  document.documentElement.style.setProperty('--accent-rgb', found.rgb);
  document.documentElement.style.setProperty('--softbg-rgb', found.softRgb);
}

export function getTamilOskEnabled(): boolean {
  return localStorage.getItem(TAMIL_OSK_KEY) === 'true';
}

export function setTamilOskEnabled(enabled: boolean): void {
  localStorage.setItem(TAMIL_OSK_KEY, String(enabled));
  window.dispatchEvent(new CustomEvent(TAMIL_OSK_EVENT, { detail: enabled }));
}

export function getUiLang(): UiLang {
  const saved = localStorage.getItem(UI_LANG_KEY);
  return saved === 'en' ? 'en' : 'ta';
}

export function setUiLang(lang: UiLang): void {
  localStorage.setItem(UI_LANG_KEY, lang);
  window.dispatchEvent(new CustomEvent(UI_LANG_EVENT, { detail: lang }));
}

export function useUiLang(): [UiLang, (lang: UiLang) => void] {
  const [lang, setLangState] = useState<UiLang>(() => getUiLang());
  useEffect(() => {
    const handler = (e: Event) => {
      setLangState((e as CustomEvent<UiLang>).detail);
    };
    window.addEventListener(UI_LANG_EVENT, handler);
    return () => window.removeEventListener(UI_LANG_EVENT, handler);
  }, []);
  return [lang, setUiLang];
}

export function getTypingLang(): TypingLang {
  const saved = localStorage.getItem(TYPING_LANG_KEY);
  return saved === 'en' ? 'en' : 'ta';
}

export function setTypingLang(lang: TypingLang): void {
  localStorage.setItem(TYPING_LANG_KEY, lang);
  window.dispatchEvent(new CustomEvent(TYPING_LANG_EVENT, { detail: lang }));
}

export function useTypingLang(): [TypingLang, (lang: TypingLang) => void] {
  const [lang, setLangState] = useState<TypingLang>(() => getTypingLang());
  useEffect(() => {
    const handler = (e: Event) => {
      setLangState((e as CustomEvent<TypingLang>).detail);
    };
    window.addEventListener(TYPING_LANG_EVENT, handler);
    return () => window.removeEventListener(TYPING_LANG_EVENT, handler);
  }, []);
  return [lang, setTypingLang];
}

function usageKey(uid: string): string {
  return `lumetaro_usage_${uid}`;
}

export function getOrInitFirstUsedAt(uid: string): UsageStats {
  try {
    const raw = localStorage.getItem(usageKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UsageStats>;
      if (parsed.firstUsedAt) {
        return { firstUsedAt: parsed.firstUsedAt };
      }
    }
  } catch {
    // ignore
  }
  const initial: UsageStats = {
    firstUsedAt: new Date().toISOString(),
  };
  localStorage.setItem(usageKey(uid), JSON.stringify(initial));
  return initial;
}

export function compressProfileImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
