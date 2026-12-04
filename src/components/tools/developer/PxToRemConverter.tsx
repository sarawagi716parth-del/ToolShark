import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  buildCommonCssScale,
  formatCssUnit,
  pxToRem,
  pxToVw,
  remToPx,
  vwToPx,
} from '../../../lib/developer/px-to-rem-converter';
import { downloadText } from '../../../lib/shared/download';
import { parseNumber, roundTo } from '../../../lib/shared/number';
import CopyButton from '../../ui/CopyButton';
import NumberField from '../../ui/NumberField';

function PxToRemConverter() {
  const [baseInput, setBaseInput] = useState('16');
  const [viewportInput, setViewportInput] = useState('1440');
  const [pxInput, setPxInput] = useState('24');
  const [remInput, setRemInput] = useState('1.5');
  const [vwInput, setVwInput] = useState('1.6667');

  const baseVal = parseNumber(baseInput);
  const viewportVal = parseNumber(viewportInput);

  const baseError =
    baseVal === null || baseVal <= 0
      ? 'Base font size must be greater than 0'
      : null;
  const viewportError =
    viewportVal === null || viewportVal <= 0
      ? 'Viewport width must be greater than 0'
      : null;

  const pxVal = parseNumber(pxInput);
  const validConfig = baseVal !== null && baseVal > 0 && viewportVal !== null && viewportVal > 0;

  const handlePxChange = (raw: string, parsed: number | null) => {
    setPxInput(raw);
    if (parsed !== null && validConfig && baseVal && viewportVal) {
      setRemInput(String(roundTo(parsed / baseVal, 4)));
      setVwInput(String(roundTo((parsed / viewportVal) * 100, 4)));
    }
  };

  const handleRemChange = (raw: string, parsed: number | null) => {
    setRemInput(raw);
    if (parsed !== null && validConfig && baseVal && viewportVal) {
      const px = parsed * baseVal;
      setPxInput(String(roundTo(px, 4)));
      setVwInput(String(roundTo((px / viewportVal) * 100, 4)));
    }
  };

  const handleVwChange = (raw: string, parsed: number | null) => {
    setVwInput(raw);
    if (parsed !== null && validConfig && baseVal && viewportVal) {
      const px = (parsed / 100) * viewportVal;
      setPxInput(String(roundTo(px, 4)));
      setRemInput(String(roundTo(px / baseVal, 4)));
    }
  };

  const handleBaseChange = (raw: string, parsed: number | null) => {
    setBaseInput(raw);
    if (parsed !== null && parsed > 0 && pxVal !== null) {
      setRemInput(String(roundTo(pxVal / parsed, 4)));
    }
  };

  const handleViewportChange = (raw: string, parsed: number | null) => {
    setViewportInput(raw);
    if (parsed !== null && parsed > 0 && pxVal !== null) {
      setVwInput(String(roundTo((pxVal / parsed) * 100, 4)));
    }
  };

  const currentOutputs = useMemo(() => {
    if (!validConfig || !baseVal || !viewportVal || pxVal === null) {
      return null;
    }
    const remNum = parseNumber(remInput);
    const vwNum = parseNumber(vwInput);
    return {
      px: formatCssUnit(pxVal, 'px'),
      rem: remNum !== null ? formatCssUnit(remNum, 'rem') : pxToRem(pxVal, baseVal),
      vw: vwNum !== null ? formatCssUnit(vwNum, 'vw') : pxToVw(pxVal, viewportVal),
      fromRemPx: remNum !== null ? remToPx(remNum, baseVal) : formatCssUnit(pxVal, 'px'),
      fromVwPx: vwNum !== null ? vwToPx(vwNum, viewportVal) : formatCssUnit(pxVal, 'px'),
    };
  }, [validConfig, baseVal, viewportVal, pxVal, remInput, vwInput]);

  const commonScale = useMemo(() => {
    if (!validConfig || !baseVal || !viewportVal) return [];
    return buildCommonCssScale(baseVal, viewportVal);
  }, [validConfig, baseVal, viewportVal]);

  const cssVariables = useMemo(() => {
    if (commonScale.length === 0) return '';
    return [
      `/* Base font-size: ${baseVal}px | Viewport: ${viewportVal}px */`,
      ':root {',
      ...commonScale.map((row) => `  --space-${row.px}: ${row.rem}; /* ${row.vw} */`),
      '}',
    ].join('\n');
  }, [commonScale, baseVal, viewportVal]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <NumberField
            label="Base font size"
            value={baseInput}
            onChange={handleBaseChange}
            suffix="px"
            error={baseError}
          />
          <NumberField
            label="Viewport width"
            value={viewportInput}
            onChange={handleViewportChange}
            suffix="px"
            error={viewportError}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <NumberField
            label="Pixels (px)"
            value={pxInput}
            onChange={handlePxChange}
            suffix="px"
          />
          <NumberField
            label="REM (rem)"
            value={remInput}
            onChange={handleRemChange}
            suffix="rem"
          />
          <NumberField
            label="Viewport (vw)"
            value={vwInput}
            onChange={handleVwChange}
            suffix="vw"
          />
        </div>

        {currentOutputs && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {[
              { label: 'PX', value: currentOutputs.px },
              { label: 'REM', value: currentOutputs.rem },
              { label: 'VW', value: currentOutputs.vw },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/70 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-[11px] font-semibold text-sky-800">{item.label}</p>
                  <p className="font-mono text-base font-bold text-slate-900">
                    {item.value}
                  </p>
                </div>
                <CopyButton text={item.value} label={`${item.label} value`} />
              </div>
            ))}
          </div>
        )}
      </div>

      {commonScale.length > 0 && (
        <section aria-label="Common CSS sizes" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              Common sizes table
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton
                text={cssVariables}
                label="CSS variables"
                buttonText="Copy CSS"
              />
              <button
                type="button"
                onClick={() =>
                  downloadText(cssVariables, 'toolshark-type-scale.css', 'text/css')
                }
                className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800"
              >
                Download CSS
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">px</th>
                  <th className="py-2 pr-4">rem</th>
                  <th className="py-2">vw</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-xs sm:text-sm">
                {commonScale.map((row) => (
                  <tr key={row.px}>
                    <td className="py-2 pr-4 text-slate-700">{row.px}px</td>
                    <td className="py-2 pr-4">
                      <span className="inline-flex items-center gap-2">
                        <span className="text-slate-900 font-medium">{row.rem}</span>
                        <CopyButton text={row.rem} label={`${row.px}px in rem`} />
                      </span>
                    </td>
                    <td className="py-2">
                      <span className="inline-flex items-center gap-2">
                        <span className="text-slate-900 font-medium">{row.vw}</span>
                        <CopyButton text={row.vw} label={`${row.px}px in vw`} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default withToolErrorBoundary(PxToRemConverter);
