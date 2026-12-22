import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ARCHITECTURE_NODES, BACKEND_MODULE_PURPOSES } from '../data/architectureData';
import { NavSection } from '../types/phase1';

interface ArchitectureViewProps {
  onNavigate: (section: NavSection) => void;
  totalFiles: number;
  passedChecks: number;
  totalChecks: number;
}

const PORTALS = [
  { name: 'Naukri', code: 'NAUKRI', mode: 'User-authorized browser', status: 'Adapter contract ready' },
  { name: 'Instahyre', code: 'INSTAHYRE', mode: 'User-authorized browser', status: 'Adapter contract ready' },
  { name: 'Wellfound', code: 'WELLFOUND', mode: 'User-authorized browser', status: 'Adapter contract ready' },
  { name: 'Indeed', code: 'INDEED', mode: 'User-authorized browser', status: 'Adapter contract ready' },
  { name: 'Apna Jobs', code: 'APNA', mode: 'User-authorized browser', status: 'Adapter contract ready' },
];

export function ArchitectureView({
  onNavigate,
  totalFiles,
  passedChecks,
  totalChecks,
}: ArchitectureViewProps) {
  const [selectedId, setSelectedId] = useState<string>('backend');
  const activeNode = ARCHITECTURE_NODES.find((node) => node.id === selectedId) ?? ARCHITECTURE_NODES[0];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 border-b border-slate-200 pb-6 lg:grid-cols-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Phase 1 Files</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{totalFiles}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Database Tables</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">17</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Target Portals</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">5</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Checklist Verified</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {passedChecks} / {totalChecks}
          </p>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">High-Level System Architecture</h2>
            <p className="mt-1 text-sm text-slate-600">
              Select any component below to inspect its responsibilities, interfaces, and compliance boundaries.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('structure')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Inspect Folder Structure
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ARCHITECTURE_NODES.map((node) => {
                const isSelected = node.id === activeNode.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    className={`flex flex-col rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                      isSelected
                        ? 'border-blue-700 bg-blue-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2 text-xs text-slate-500">
                      <span>{node.layer}</span>
                      {node.port && <span className="font-mono tabular-nums">:{node.port}</span>}
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900">{node.title}</h3>
                    <p className="mt-1 font-mono text-xs text-slate-600">{node.runtime}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
            <div className="text-xs font-medium text-blue-700">{activeNode.layer}</div>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">{activeNode.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{activeNode.summary}</p>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <h4 className="text-xs font-semibold text-slate-900">Responsibilities</h4>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
                {activeNode.responsibilities.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <h4 className="text-xs font-semibold text-slate-900">Interfaces</h4>
              <ul className="mt-2 space-y-1 text-xs font-mono text-slate-700">
                {activeNode.interfaces.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <h4 className="text-xs font-semibold text-slate-900">Compliance & Boundaries</h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                {activeNode.guardrails.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Backend Clean Package Separation</h2>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Package</th>
                <th className="px-4 py-3">Layer</th>
                <th className="px-4 py-3">Responsibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {BACKEND_MODULE_PURPOSES.map((mod) => (
                <tr key={mod.path} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs font-medium text-slate-900">
                    ai.jobpilot.{mod.path}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-600">{mod.owner}</td>
                  <td className="px-4 py-2.5 text-sm text-slate-700">{mod.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Supported Portal Adapters (Phase 1 Registry)</h2>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Portal</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Integration Mode</th>
                <th className="px-4 py-3">Phase 1 State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {PORTALS.map((portal) => (
                <tr key={portal.code} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-medium text-slate-900">{portal.name}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-700">{portal.code}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-600">{portal.mode}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-700">{portal.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
