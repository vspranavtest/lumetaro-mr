// Offline English-to-Tamil phonetic transliteration engine (word-level, syllable-aware)

const VOWELS: Record<string, string> = {
  a: 'அ',
  aa: 'ஆ',
  A: 'ஆ',
  i: 'இ',
  ee: 'ஈ',
  ii: 'ஈ',
  I: 'ஈ',
  u: 'உ',
  oo: 'ஊ',
  uu: 'ஊ',
  U: 'ஊ',
  e: 'எ',
  ae: 'ஏ',
  E: 'ஏ',
  ai: 'ஐ',
  o: 'ஒ',
  oa: 'ஓ',
  O: 'ஓ',
  au: 'ஔ',
  ou: 'ஔ',
};

const VOWEL_SIGNS: Record<string, string> = {
  a: '',
  aa: 'ா',
  A: 'ா',
  i: 'ி',
  ee: 'ீ',
  ii: 'ீ',
  I: 'ீ',
  u: 'ு',
  oo: 'ூ',
  uu: 'ூ',
  U: 'ூ',
  e: 'ெ',
  ae: 'ே',
  E: 'ே',
  ai: 'ை',
  o: 'ொ',
  oa: 'ோ',
  O: 'ோ',
  au: 'ௌ',
  ou: 'ௌ',
};

// Multi-consonant phonetic clusters (prefix + final consonant base)
const CLUSTERS: Record<string, { prefix: string; finalBase: string }> = {
  ndr: { prefix: 'ன்', finalBase: 'ற' },
  ntr: { prefix: 'ன்', finalBase: 'ற' },
  ndh: { prefix: 'ந்', finalBase: 'த' },
  nth: { prefix: 'ந்', finalBase: 'த' },
  ng: { prefix: 'ங்', finalBase: 'க' },
  nk: { prefix: 'ங்', finalBase: 'க' },
  nj: { prefix: 'ஞ்', finalBase: 'ச' },
  mb: { prefix: 'ம்', finalBase: 'ப' },
  mp: { prefix: 'ம்', finalBase: 'ப' },
  tr: { prefix: 'ற்', finalBase: 'ற' },
  rr: { prefix: 'ற்', finalBase: 'ற' },
};

const CONSONANTS: Record<string, string> = {
  ksh: 'க்ஷ',
  k: 'க',
  g: 'க',
  kh: 'க',
  gh: 'க',
  ch: 'ச',
  c: 'ச',
  s: 'ச',
  j: 'ஜ',
  ny: 'ஞ',
  t: 'ட',
  d: 'ட',
  T: 'ட',
  D: 'ட',
  N: 'ண',
  th: 'த',
  dh: 'த',
  nh: 'ந',
  n: 'ன',
  p: 'ப',
  b: 'ப',
  ph: 'ப',
  bh: 'ப',
  m: 'ம',
  y: 'ய',
  r: 'ர',
  R: 'ற',
  l: 'ல',
  L: 'ள',
  zh: 'ழ',
  z: 'ழ',
  v: 'வ',
  w: 'வ',
  sh: 'ஷ',
  S: 'ஸ',
  h: 'ஹ',
};

const PULLI = '்';

const CLUSTER_KEYS = Object.keys(CLUSTERS).sort((a, b) => b.length - a.length);
const CONSONANT_KEYS = Object.keys(CONSONANTS).sort((a, b) => b.length - a.length);
const VOWEL_KEYS = Object.keys(VOWELS).sort((a, b) => b.length - a.length);

export function transliterateWordToTamil(input: string): string {
  if (!input) return '';
  let result = '';
  let i = 0;

  while (i < input.length) {
    const remainingLower = input.slice(i).toLowerCase();

    // Special Sri
    if (remainingLower.startsWith('shri') || remainingLower.startsWith('sri')) {
      result += 'ஸ்ரீ';
      i += remainingLower.startsWith('shri') ? 4 : 3;
      continue;
    }

    // Check consonant clusters first (only when followed by a vowel or end)
    let matchedCluster = '';
    for (const cKey of CLUSTER_KEYS) {
      if (input.startsWith(cKey, i)) {
        // Exception: "ng" at end of word like "vanakkam" doesn't apply, "ng" before vowel -> ங்க
        matchedCluster = cKey;
        break;
      }
    }

    if (matchedCluster) {
      const cluster = CLUSTERS[matchedCluster];
      i += matchedCluster.length;

      let matchedVowel = '';
      for (const vKey of VOWEL_KEYS) {
        if (input.startsWith(vKey, i)) {
          matchedVowel = vKey;
          break;
        }
      }

      if (matchedVowel) {
        result += cluster.prefix + cluster.finalBase + VOWEL_SIGNS[matchedVowel];
        i += matchedVowel.length;
      } else {
        // e.g. 'ng' alone -> ங்
        if (matchedCluster === 'ng' || matchedCluster === 'nj') {
          result += cluster.prefix;
        } else {
          result += cluster.prefix + cluster.finalBase + PULLI;
        }
      }
      continue;
    }

    // Check single consonant match
    let matchedConsonant = '';
    for (const key of CONSONANT_KEYS) {
      if (input.startsWith(key, i)) {
        matchedConsonant = key;
        break;
      }
    }

    if (matchedConsonant) {
      // Word-initial 'n' -> 'ந', medial/final 'n' -> 'ன'
      let base = CONSONANTS[matchedConsonant];
      if (matchedConsonant === 'n' && i === 0) {
        base = 'ந';
      }
      i += matchedConsonant.length;

      // Check if a vowel follows the consonant
      let matchedVowel = '';
      for (const vKey of VOWEL_KEYS) {
        if (input.startsWith(vKey, i)) {
          matchedVowel = vKey;
          break;
        }
      }

      if (matchedVowel) {
        result += base + VOWEL_SIGNS[matchedVowel];
        i += matchedVowel.length;
      } else {
        result += base + PULLI;
      }
      continue;
    }

    // Check standalone vowel match
    let matchedVowel = '';
    for (const vKey of VOWEL_KEYS) {
      if (input.startsWith(vKey, i)) {
        matchedVowel = vKey;
        break;
      }
    }

    if (matchedVowel) {
      result += VOWELS[matchedVowel];
      i += matchedVowel.length;
      continue;
    }

    // Fallback: keep original character
    result += input[i];
    i += 1;
  }

  return result;
}

/**
 * Generates up to 3 common Tamil phonetic variations for ambiguous letters
 * (l/L -> ல/ள, n/N -> ன/ண, r/R -> ர/ற) so teachers don't have to memorize case rules.
 */
export function getTamilCandidates(word: string): string[] {
  if (!word || !/^[A-Za-z]+$/.test(word)) return [];
  const primary = transliterateWordToTamil(word);
  const variants = new Set<string>([primary]);

  if (word.includes('l')) {
    variants.add(transliterateWordToTamil(word.replace(/l/g, 'L')));
  }
  if (word.includes('n')) {
    variants.add(transliterateWordToTamil(word.replace(/(?!^)n/g, 'N')));
    variants.add(transliterateWordToTamil(word.replace(/n/g, 'N')));
  }
  if (word.includes('r')) {
    variants.add(transliterateWordToTamil(word.replace(/r/g, 'R')));
  }
  if (word.includes('s')) {
    variants.add(transliterateWordToTamil(word.replace(/s/g, 'S')));
  }

  return Array.from(variants).filter(Boolean).slice(0, 4);
}

const googleCache = new Map<string, string[]>();

export function getCachedGoogleCandidates(word: string): string[] | null {
  return googleCache.get(word) || null;
}

/**
 * Fetches dictionary-ranked Tamil phonetic suggestions from Google Input Tools
 * when online, falling back seamlessly to the offline engine when offline or on error.
 */
export async function fetchGoogleTamilCandidates(
  word: string,
  signal?: AbortSignal
): Promise<string[]> {
  if (!word || !/^[A-Za-z]+$/.test(word)) return [];

  const cached = googleCache.get(word);
  if (cached) return cached;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return getTamilCandidates(word);
  }

  try {
    const url =
      `https://inputtools.google.com/request?text=${encodeURIComponent(word)}` +
      `&itc=ta-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8&app=lumetaro`;
    const res = await fetch(url, { signal });
    if (!res.ok) {
      return getTamilCandidates(word);
    }
    const json = (await res.json()) as [string, Array<[string, string[]]>];
    if (json[0] === 'SUCCESS' && json[1]?.[0]?.[1]?.length) {
      const suggestions = json[1][0][1].slice(0, 5);
      googleCache.set(word, suggestions);
      return suggestions;
    }
  } catch {
    // Aborted or offline -> fall back cleanly
  }

  return getTamilCandidates(word);
}
