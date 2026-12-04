import { useId, useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { convertColor } from '../../../lib/developer/color';
import { downloadText } from '../../../lib/shared/download';
import CopyButton from '../../ui/CopyButton';

function PassBadge({ label, pass }: { label: string; pass: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${
        pass
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-red-200 bg-red-50 text-red-700'
      }`}
    >
      {label}: {pass ? 'Pass' : 'Fail'}
    </span>
  );
}

function ColorConverter() {
  const inputId = useId();
  const pickerId = useId();
  const [colorInput, setColorInput] = useState('#3366cc');

  const { converted, error } = useMemo(() => {
    try {
      return { converted: convertColor(colorInput), error: null };
    } catch (err) {
      return {
        converted: null,
        error: err instanceof Error ? err.message : 'Invalid colour.',
      };
    }
  }, [colorInput]);

  const pickerHex = converted ? converted.hex.slice(0, 7) : '#3366cc';
  const swatchCss = converted?.rgbCss ?? 'transparent';

  const cssSnippet = converted
    ? `:root {\n  --color-hex: ${converted.hex};\n  --color-rgb: ${converted.rgbCss};\n  --color-hsl: ${converted.hslCss};\n  --color-oklch: ${converted.oklchCss};\n}\n`
    : '';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1 min-w-0">
            <label
              htmlFor={inputId}
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Colour input
            </label>
            <input
              id={inputId}
              type="text"
              value={colorInput}
              onChange={(e) => setColorInput(e.target.value)}
              placeholder="#3366cc, rgb(51, 102, 204), hsl(220, 60%, 50%), or oklch(53.25% 0.1679 262.29)"
              aria-invalid={Boolean(error)}
              className={`w-full rounded-lg border px-3 py-2 font-mono text-sm text-slate-900 shadow-xs focus:outline-2 focus:outline-offset-0 ${
                error
                  ? 'border-red-400 focus:border-red-500 focus:outline-red-500'
                  : 'border-slate-300 focus:border-sky-600 focus:outline-sky-600'
              }`}
            />
          </div>
          <div>
            <label
              htmlFor={pickerId}
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Colour picker
            </label>
            <input
              id={pickerId}
              type="color"
              value={pickerHex}
              onChange={(e) => setColorInput(e.target.value)}
              className="h-10 w-20 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        {converted?.clipped && (
          <p
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
          >
            Outside the sRGB range, shown clipped
          </p>
        )}
      </div>

      {converted && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div
              role="img"
              aria-label="Colour swatch preview"
              style={{ backgroundColor: swatchCss }}
              className="h-40 w-full rounded-lg border border-slate-200 shadow-inner"
            />

            <div className="space-y-3 pt-1">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Contrast vs White (#ffffff)
                  </span>
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {converted.onWhite.ratio.toFixed(2)}:1
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <PassBadge label="AA" pass={converted.onWhite.aa} />
                  <PassBadge label="AA Large" pass={converted.onWhite.aaLarge} />
                  <PassBadge label="AAA" pass={converted.onWhite.aaa} />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Contrast vs Black (#000000)
                  </span>
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {converted.onBlack.ratio.toFixed(2)}:1
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <PassBadge label="AA" pass={converted.onBlack.aa} />
                  <PassBadge label="AA Large" pass={converted.onBlack.aaLarge} />
                  <PassBadge label="AAA" pass={converted.onBlack.aaa} />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {[
              { label: 'HEX', value: converted.hex },
              { label: 'RGB', value: converted.rgbCss },
              { label: 'HSL', value: converted.hslCss },
              { label: 'OKLCH', value: converted.oklchCss },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {item.label}
                  </p>
                  <p className="font-mono text-sm sm:text-base font-medium text-slate-900 break-all">
                    {item.value}
                  </p>
                </div>
                <CopyButton text={item.value} label={item.label} />
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <CopyButton
                text={cssSnippet}
                label="CSS variables"
                buttonText="Copy CSS"
              />
              <button
                type="button"
                onClick={() =>
                  downloadText(cssSnippet, 'toolshark-color.css', 'text/css')
                }
                className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                Download CSS
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default withToolErrorBoundary(ColorConverter);
