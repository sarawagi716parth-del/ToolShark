export interface TextStats {
  words: number;
  characters: number;
  charactersWithoutSpaces: number;
  sentences: number;
  paragraphs: number;
  readingTimeFormatted: string;
  speakingTimeFormatted: string;
}

const graphemeSegmenter = new Intl.Segmenter(undefined, {
  granularity: 'grapheme',
});
const wordSegmenter = new Intl.Segmenter(undefined, {
  granularity: 'word',
});
const sentenceSegmenter = new Intl.Segmenter(undefined, {
  granularity: 'sentence',
});

export function formatDurationFromWords(
  words: number,
  wordsPerMinute: number
): string {
  if (words <= 0 || wordsPerMinute <= 0) return '0 sec';
  const totalSeconds = Math.ceil((words / wordsPerMinute) * 60);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs} sec`;
  if (secs === 0) return `${mins} min`;
  return `${mins} min ${secs} sec`;
}

/**
 * Counts graphemes, word-like tokens, sentences, paragraphs, and reading/speaking
 * times using Intl.Segmenter for multi-script and emoji accuracy.
 */
export function analyzeWordCount(text: string): TextStats {
  let characters = 0;
  let charactersWithoutSpaces = 0;
  for (const seg of graphemeSegmenter.segment(text)) {
    characters += 1;
    if (!/^\s+$/.test(seg.segment)) {
      charactersWithoutSpaces += 1;
    }
  }

  let words = 0;
  for (const seg of wordSegmenter.segment(text)) {
    if (seg.isWordLike) {
      words += 1;
    }
  }

  let sentences = 0;
  for (const seg of sentenceSegmenter.segment(text)) {
    if (seg.segment.trim().length > 0) {
      sentences += 1;
    }
  }

  const paragraphs =
    text.trim() === ''
      ? 0
      : text
          .split(/\r?\n\s*\r?\n/)
          .filter((block) => block.trim().length > 0).length;

  return {
    words,
    characters,
    charactersWithoutSpaces,
    sentences,
    paragraphs,
    readingTimeFormatted: formatDurationFromWords(words, 238),
    speakingTimeFormatted: formatDurationFromWords(words, 130),
  };
}
