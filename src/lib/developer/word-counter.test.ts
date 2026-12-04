import { describe, expect, it } from 'vitest';
import { analyzeWordCount } from './word-counter';

describe('word-counter', () => {
  it('counts words, sentences, characters, and characters without spaces accurately', () => {
    const res = analyzeWordCount('Hello world. How are you?');
    expect(res.words).toBe(5);
    expect(res.sentences).toBe(2);
    expect(res.characters).toBe(25);
    expect(res.charactersWithoutSpaces).toBe(21);
  });

  it('counts grapheme clusters for multi-codepoint emojis and multi-script words', () => {
    const emoji = analyzeWordCount('a👍🏽b');
    expect(emoji.characters).toBe(3);

    const hindi = analyzeWordCount('नमस्ते दुनिया');
    expect(hindi.words).toBe(2);
  });

  it('counts paragraphs separated by blank lines and computes reading/speaking time', () => {
    const twoParas = analyzeWordCount('First block.\nSecond line.\n\nSecond paragraph.');
    expect(twoParas.paragraphs).toBe(2);

    const empty = analyzeWordCount('   ');
    expect(empty.words).toBe(0);
    expect(empty.paragraphs).toBe(0);
    expect(empty.readingTimeFormatted).toBe('0 sec');
  });
});
