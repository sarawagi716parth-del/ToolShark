import { useMemo, useState } from 'react';
import type { Tool } from '../../data/tools';

interface ToolSearchProps {
  tools: Tool[];
}

export default function ToolSearch({ tools }: ToolSearchProps) {
  const [query, setQuery] = useState('');

  const trimmed = query.trim();

  const matches = useMemo(() => {
    if (!trimmed) {
      return [];
    }
    const tokens = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
    return tools.filter((tool) => {
      const searchable = `${tool.name} ${tool.keywords.join(' ')}`.toLowerCase();
      return tokens.every((token) => searchable.includes(token));
    });
  }, [tools, trimmed]);

  return (
    <section aria-label="Search tools" className="mt-6">
      <div className="max-w-xl">
        <label
          htmlFor="tool-search"
          className="block text-sm font-medium text-slate-700 mb-1.5"
        >
          Search all {tools.length} tools
        </label>
        <div className="relative flex items-center">
          <input
            id="tool-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try “pdf”, “emi”, “bmi”, or “json”..."
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 pr-16 text-base text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-sky-600 focus:outline-2 focus:outline-offset-0 focus:outline-sky-600"
          />
          {trimmed && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {trimmed && (
        <div className="mt-5">
          {matches.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
              No tools found matching &ldquo;{trimmed}&rdquo;.
            </p>
          ) : (
            <div>
              <p className="mb-3 text-sm font-medium text-slate-600">
                {matches.length} {matches.length === 1 ? 'tool' : 'tools'} found
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {matches.map((tool) => (
                  <a
                    key={`${tool.category}/${tool.slug}`}
                    href={`/${tool.category}/${tool.slug}/`}
                    className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-sky-400 hover:bg-sky-50/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold text-slate-900 group-hover:text-sky-700">
                          {tool.name}
                        </h3>
                        {tool.status !== 'live' && (
                          <span className="shrink-0 rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">
                            Coming soon
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {tool.description}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center text-xs font-medium text-sky-700 group-hover:underline">
                      Open tool &rarr;
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
