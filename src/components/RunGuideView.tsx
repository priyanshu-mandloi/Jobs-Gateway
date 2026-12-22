import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { RUN_STEPS } from '../data/schemaAndOpsData';

interface RunGuideViewProps {
  completedSteps: string[];
  onToggleStep: (stepId: string) => void;
}

export function RunGuideView({ completedSteps, onToggleStep }: RunGuideViewProps) {
  const [platform, setPlatform] = useState<'unix' | 'powershell'>('unix');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Local Setup Instructions</h2>
          <p className="mt-1 text-sm text-slate-600">
            Run these steps inside the extracted jobpilot-ai directory to boot PostgreSQL, Spring Boot, Next.js, and the Chrome extension.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setPlatform('unix')}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              platform === 'unix'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            macOS / Linux
          </button>
          <button
            type="button"
            onClick={() => setPlatform('powershell')}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              platform === 'powershell'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Windows PowerShell
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {RUN_STEPS.map((step) => {
          const command = platform === 'unix' ? step.unixCommand : step.powershellCommand;
          const isDone = completedSteps.includes(step.id);
          const isCopied = copiedId === step.id;

          return (
            <div
              key={step.id}
              className={`rounded-lg border p-5 transition-colors ${
                isDone ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-medium tabular-nums">
                      Step {step.stepNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{isDone ? 'Completed' : 'Pending'}</span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{step.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{step.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleStep(step.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    isDone
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {isDone && <Check className="h-3.5 w-3.5" />}
                  {isDone ? 'Done' : 'Mark Done'}
                </button>
              </div>

              <div className="mt-4 overflow-hidden rounded-md border border-slate-800 bg-slate-950">
                <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
                  <span className="font-mono text-[11px] text-slate-400">
                    {platform === 'unix' ? 'bash' : 'powershell'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(step.id, command)}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                  >
                    {isCopied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {isCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="code-scroll overflow-x-auto p-3 font-mono text-xs leading-6 text-slate-100">
                  {command}
                </pre>
              </div>

              <p className="mt-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Expected:</span> {step.expectedResult}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
