import { useMemo, useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import { INITIAL_CHECKLIST_ITEMS } from '../data/schemaAndOpsData';
import { ChecklistState, ChecklistStatus } from '../types/phase1';
import { downloadVerificationReport } from '../utils/exportBundle';

interface ChecklistViewProps {
  stateMap: Record<string, ChecklistState>;
  onUpdateItem: (id: string, next: ChecklistState) => void;
  onReset: () => void;
}

const STATUS_OPTIONS: Array<{ value: ChecklistStatus; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'passed', label: 'Passed' },
  { value: 'blocked', label: 'Blocked' },
];

export function ChecklistView({ stateMap, onUpdateItem, onReset }: ChecklistViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(INITIAL_CHECKLIST_ITEMS.map((item) => item.category)));
    return ['ALL', ...unique];
  }, []);

  const visibleItems = useMemo(() => {
    if (categoryFilter === 'ALL') {
      return INITIAL_CHECKLIST_ITEMS;
    }
    return INITIAL_CHECKLIST_ITEMS.filter((item) => item.category === categoryFilter);
  }, [categoryFilter]);

  const counts = useMemo(() => {
    let passed = 0;
    let blocked = 0;
    for (const item of INITIAL_CHECKLIST_ITEMS) {
      const status = stateMap[item.id]?.status ?? 'pending';
      if (status === 'passed') {
        passed += 1;
      } else if (status === 'blocked') {
        blocked += 1;
      }
    }
    return {
      passed,
      blocked,
      pending: INITIAL_CHECKLIST_ITEMS.length - passed - blocked,
      total: INITIAL_CHECKLIST_ITEMS.length,
    };
  }, [stateMap]);

  const progressPercent = Math.round((counts.passed / counts.total) * 100);
  const allPassed = counts.passed === counts.total;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Phase 1 Verification Checklist</h2>
          <p className="mt-1 text-sm text-slate-600">
            Verify each foundation requirement locally before starting Phase 2 (authentication, user profile, and resume management). Progress is saved in your browser.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => downloadVerificationReport(INITIAL_CHECKLIST_ITEMS, stateMap)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export Report
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <div>
              <span className="text-slate-500">Passed </span>
              <span className="font-semibold text-emerald-700 tabular-nums">{counts.passed}</span>
            </div>
            <div>
              <span className="text-slate-500">Pending </span>
              <span className="font-semibold text-slate-800 tabular-nums">{counts.pending}</span>
            </div>
            <div>
              <span className="text-slate-500">Blocked </span>
              <span className="font-semibold text-red-700 tabular-nums">{counts.blocked}</span>
            </div>
          </div>
          <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
            {progressPercent}% verified
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full transition-transform duration-200 ${
              allPassed ? 'bg-emerald-600' : 'bg-blue-700'
            }`}
            style={{
              width: '100%',
              transform: `scaleX(${progressPercent / 100})`,
              transformOrigin: 'left',
            }}
          />
        </div>
        <p className="mt-3 text-xs text-slate-600">
          {allPassed
            ? 'All Phase 1 verification checks passed. Export the report and confirm to proceed to Phase 2.'
            : 'Phase 2 remains paused until Phase 1 verification is confirmed.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setCategoryFilter(category)}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              categoryFilter === category
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {category === 'ALL' ? 'All Categories' : category}
          </button>
        ))}
      </div>

      <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white">
        {visibleItems.map((item) => {
          const entry = stateMap[item.id] ?? { status: 'pending', note: '' };
          return (
            <div key={item.id} className="space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700">
                      {entry.status === 'passed'
                        ? 'Verified'
                        : entry.status === 'blocked'
                        ? 'Blocked'
                        : 'Not verified'}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    <span className="font-medium text-slate-700">How to check:</span>{' '}
                    {item.verificationMethod}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    <span className="font-medium text-slate-700">Expected:</span>{' '}
                    {item.expectedOutcome}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {STATUS_OPTIONS.map((option) => {
                    const active = entry.status === option.value;
                    const activeClass =
                      option.value === 'passed'
                        ? 'bg-emerald-700 text-white'
                        : option.value === 'blocked'
                        ? 'bg-red-700 text-white'
                        : 'bg-white text-slate-900 shadow-xs';
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => onUpdateItem(item.id, { ...entry, status: option.value })}
                        className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          active ? activeClass : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <input
                type="text"
                value={entry.note}
                onChange={(event) => onUpdateItem(item.id, { ...entry, note: event.target.value })}
                placeholder="Add local verification note (optional)..."
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
