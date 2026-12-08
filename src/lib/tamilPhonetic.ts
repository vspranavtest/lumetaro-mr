// Offline English-to-Tamil phonetic transliteration engine (no external API calls)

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

const CONSONANTS: Record<string, string> = {
  k: 'க',
  g: 'க',
  kh: 'க',
  gh: 'க',
  ng: 'ங',
  ch: 'ச',
  c: 'ச',
  s: 'ச',
  j: 'ஜ',
  ny: 'ஞ',
  nj: 'ஞ',
  t: 'ட',
  d: 'ட',
  T: 'ட',
  D: 'ட',
  N: 'ண',
  th: 'த',
  dh: 'த',
  n: 'ந',
  nh: 'ன',
  p: 'ப',
  b: 'ப',
  ph: 'ப',
  bh: 'ப',
  m: 'ம',
  y: 'ய',
  r: 'ர',
  R: 'ற',
  tr: 'ற்ற',
  l: 'ல',
  L: 'ள',
  zh: 'ழ',
  z: 'ழ',
  v: 'வ',
  w: 'வ',
  sh: 'ஷ',
  S: 'ஸ',
  h: 'ஹ',
  ksh: 'க்ஷ',
};

const PULLI = '்';

const CONSONANT_KEYS = Object.keys(CONSONANTS).sort((a, b) => b.length - a.length);
const VOWEL_KEYS = Object.keys(VOWELS).sort((a, b) => b.length - a.length);

export function transliterateToTamil(input: string): string {
  let result = '';
  let i = 0;

  while (i < input.length) {
    // Handle special Sri
    if (input.slice(i, i + 4).toLowerCase() === 'shri' || input.slice(i, i + 3).toLowerCase() === 'sri') {
      const len = input.slice(i, i + 4).toLowerCase() === 'shri' ? 4 : 3;
      result += 'ஸ்ரீ';
      i += len;
      continue;
    }

    // Check consonant match
    let matchedConsonant = '';
    for (const key of CONSONANT_KEYS) {
      if (input.startsWith(key, i)) {
        matchedConsonant = key;
        break;
      }
    }

    if (matchedConsonant) {
      const base = CONSONANTS[matchedConsonant];
      i += matchedConsonant.length;

      // Special case: 'n' followed by 'd' or 't' at word middle/end -> ன் / ந்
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

    // Fallback: keep original character (space, punctuation, digits, existing Tamil)
    result += input[i];
    i += 1;
  }

  return result;
}
