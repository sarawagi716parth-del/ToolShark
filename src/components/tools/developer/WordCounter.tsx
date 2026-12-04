import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { analyzeWordCount } from '../../../lib/developer/word-counter';
import { checkSizeLimit, downloadText } from '../../../lib/shared/download';
import CopyButton from '../../ui/CopyButton';
import TextAreaField from '../../ui/TextAreaField';

function WordCounter() {
  const [text, setText] = useState('Hello world. How are you?');
  const sizeError = useMemo(() => checkSizeLimit(text), [text]);
  const stats = useMemo(
    () => (sizeError ? null : analyzeWordCount(text)),
    [text, sizeError]
  );

  const summaryReport = stats
    ? [
        `Words: ${stats.words}`,
        `Characters: ${stats.characters}`,
        `Characters without spaces: ${stats.charactersWithoutSpaces}`,
        `Sentences: ${stats.sentences}`,
        `Paragraphs: ${stats.paragraphs}`,
        `Reading time (238 wpm): ${stats.readingTimeFormatted}`,
        `Speaking time (130 wpm): ${stats.speakingTimeFormatted}`,
      ].join('\n')
    : '';

  return (
    <div className="space-y-6">
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5">
            <p className="text-xs font-medium text-sky-800">Words</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {stats.words} {stats.words === 1 ? 'word' : 'words'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-xs font-medium text-slate-600">Characters</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {stats.characters}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-xs font-medium text-slate-600">No spaces</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {stats.charactersWithoutSpaces}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-xs font-medium text-slate-600">Sentences</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {stats.sentences} {stats.sentences === 1 ? 'sentence' : 'sentences'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-xs font-medium text-slate-600">Paragraphs</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {stats.paragraphs}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-xs font-medium text-slate-600">Reading time</p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {stats.readingTimeFormatted}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-xs font-medium text-slate-600">Speaking time</p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {stats.speakingTimeFormatted}
            </p>
          </div>
        </div>
      )}

      <TextAreaField
        label="Text to count"
        value={text}
        onChange={setText}
        rows={10}
        monospace={false}
        placeholder="Paste or type your text here..."
        error={sizeError}
      />

      <div className="flex flex-wrap items-center gap-2">
        <CopyButton
          text={summaryReport}
          label="word count summary"
          buttonText="Copy summary"
          disabled={!summaryReport}
        />
        <button
          type="button"
          disabled={!summaryReport}
          onClick={() =>
            downloadText(summaryReport, 'toolshark-word-count.txt')
          }
          className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          Download summary
        </button>
        <button
          type="button"
          onClick={() => setText('')}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Clear
        </button>
      </div>
    </div>
  );
}

export default withToolErrorBoundary(WordCounter);
