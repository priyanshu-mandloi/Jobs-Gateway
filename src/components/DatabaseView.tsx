import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { SCHEMA_TABLES } from '../data/schemaAndOpsData';
import { ProjectFile } from '../types/phase1';
import { CodeViewer } from './CodeViewer';

interface DatabaseViewProps {
  migrationFile: ProjectFile;
}

export function DatabaseView({ migrationFile }: DatabaseViewProps) {
  const [mode, setMode] = useState<'explorer' | 'sql'>('explorer');
  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('ALL');

  const modules = useMemo(() => {
    const unique = Array.from(new Set(SCHEMA_TABLES.map((table) => table.module)));
    return ['ALL', ...unique];
  }, []);

  const filteredTables = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return SCHEMA_TABLES.filter((table) => {
      const matchesModule = moduleFilter === 'ALL' || table.module === moduleFilter;
      if (!matchesModule) {
        return false;
      }
      if (!normalized) {
        return true;
      }
      return (
        table.name.toLowerCase().includes(normalized) ||
        table.purpose.toLowerCase().includes(normalized) ||
        table.columns.some((col) => col.name.toLowerCase().includes(normalized))
      );
    });
  }, [moduleFilter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Initial Flyway Migration (V1)</h2>
          <p className="mt-1 text-sm text-slate-600">
            Normalized PostgreSQL 16 schema with 17 tables, check constraints, indexes, and reference rows for the 5 job portals.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setMode('explorer')}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === 'explorer'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Schema Explorer
          </button>
          <button
            type="button"
            onClick={() => setMode('sql')}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === 'sql'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            V1__init_schema.sql
          </button>
        </div>
      </div>

      {mode === 'sql' ? (
        <CodeViewer file={migrationFile} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {modules.map((mod) => (
                <button
                  key={mod}
                  type="button"
                  onClick={() => setModuleFilter(mod)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    moduleFilter === mod
                      ? 'bg-blue-700 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {mod === 'ALL' ? 'All Modules' : mod}
                </button>
              ))}
            </div>
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search table or column..."
                className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>
          </div>

          <div className="space-y-4">
            {filteredTables.map((table) => (
              <div
                key={table.name}
                className="overflow-hidden rounded-lg border border-slate-200 bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
                  <div>
                    <h3 className="font-mono text-sm font-semibold text-slate-900">{table.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-600">{table.purpose}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{table.module}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{table.indexes.length} indexes/keys</span>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-500">
                        <th className="px-4 py-2 font-medium">Column</th>
                        <th className="px-4 py-2 font-medium">Type</th>
                        <th className="px-4 py-2 font-medium">Constraints</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {table.columns.map((col) => (
                        <tr key={`${table.name}-${col.name}`}>
                          <td className="px-4 py-2 font-mono font-medium text-slate-800">{col.name}</td>
                          <td className="px-4 py-2 font-mono text-slate-600">{col.type}</td>
                          <td className="px-4 py-2 text-slate-600">{col.constraints}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
            {filteredTables.length === 0 && (
              <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No tables match your current search and module filter.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
