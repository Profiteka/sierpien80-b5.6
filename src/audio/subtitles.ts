/** Fragment napisów widoczny od `fromS` do `toS`, licząc od początku kwestii. */
export interface SubtitleCue {
  fromS: number;
  toS: number;
  text: string;
}

/** Tempo mowy przyjmowane, gdy brakuje nagrania (docs/pakiet/03_SCENY.md). */
const CHARACTERS_PER_SECOND = 15;
/** Dwa wiersze napisów po ok. 42 znaki. */
const MAX_CUE_LENGTH = 84;

export function estimateDuration(text: string): number {
  return text.length / CHARACTERS_PER_SECOND;
}

/**
 * Dzieli kwestię na napisy: najpierw po zdaniach, a zbyt długie zdania po przecinkach
 * i dwukropkach. Złączone spacjami napisy dają dokładnie tekst kwestii.
 */
export function splitSubtitles(text: string): string[] {
  return text
    .split(/(?<=[.!?]) (?=\p{Lu})/u)
    .flatMap((sentence) => (sentence.length <= MAX_CUE_LENGTH ? [sentence] : splitLongSentence(sentence)));
}

function splitLongSentence(sentence: string): string[] {
  const cues: string[] = [];
  let cue = '';
  for (const clause of sentence.split(/(?<=[,:;]) /u)) {
    const candidate = cue === '' ? clause : `${cue} ${clause}`;
    if (cue !== '' && candidate.length > MAX_CUE_LENGTH) {
      cues.push(cue);
      cue = clause;
    } else {
      cue = candidate;
    }
  }
  cues.push(cue);
  return cues;
}

/**
 * Rozkłada napisy w czasie. Początki podane w treści pasują do przerw w nagraniu. Bez nich czas dzieli się
 * według liczby znaków, a to zawodzi przy liczbach: „1980 roku” ma 9 znaków, ale mówi się je dwie sekundy.
 */
export function buildCues(text: string, durationS: number, startsS?: readonly number[]): SubtitleCue[] {
  const parts = splitSubtitles(text);
  if (startsS) {
    const bounds = [0, ...startsS, durationS];
    return parts.map((part, index) => ({ fromS: bounds[index], toS: bounds[index + 1], text: part }));
  }
  const characters = parts.reduce((sum, part) => sum + part.length, 0);
  let fromS = 0;
  return parts.map((part) => {
    const toS = fromS + (part.length / characters) * durationS;
    const cue = { fromS, toS, text: part };
    fromS = toS;
    return cue;
  });
}
