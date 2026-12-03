import type { ReactNode } from 'react';

export interface CalculatorShellProps {
  inputs: ReactNode;
  results: ReactNode;
  below?: ReactNode;
}

export default function CalculatorShell({
  inputs,
  results,
  below,
}: CalculatorShellProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          {inputs}
        </div>
        <div className="lg:col-span-7 space-y-4">
          {results}
        </div>
      </div>
      {below}
    </div>
  );
}
