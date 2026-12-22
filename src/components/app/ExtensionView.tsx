import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { PHASE1_FILES } from '../../data/phase1Files.ts';
import type { PortalRecord } from '../../types/app.ts';
import { downloadPhase1Zip } from '../../utils/exportBundle.ts';
import { CodeViewer } from '../CodeViewer.tsx';

interface ExtensionViewProps {
  portals: PortalRecord[];
}

export function ExtensionView({ portals }: ExtensionViewProps) {
  const extensionFiles = useMemo(
    () => PHASE1_FILES.filter((file) => file.category === 'extension'),
    [],
  );
  const [selectedId, setSelectedId] = useState<string>(extensionFiles[0]?.id ?? '');
  const activeFile =
    extensionFiles.find((file) => file.id === selectedId) ?? extensionFiles[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Portals & Chrome Extension (MV3)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Isolated portal adapters with least-privilege permissions. Download the ready-to-build extension or the full Phase 1 Spring Boot & Next.js reference bundle.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadPhase1Zip(extensionFiles)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download Extension ZIP
          </button>
          <button
            type="button"
            onClick={() => downloadPhase1Zip(PHASE1_FILES)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
          >
            <Download className="h-3.5 w-3.5" />
            Full Blueprint ZIP
          </button>
        </div>
      </div>

      <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[600px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="px-4 py-3">Portal</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Adapter Key</th>
              <th className="px-4 py-3">Integration Policy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {portals.map((portal) => (
              <tr key={portal.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">{portal.displayName}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700">{portal.portalCode}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600">{portal.adapterKey}</td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  User-authorized import · No CAPTCHA bypass or auto-submit
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white xl:col-span-4">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
            Extension MV3 Files ({extensionFiles.length})
          </div>
          <div className="max-h-[540px] divide-y divide-slate-100 overflow-auto">
            {extensionFiles.map((file) => (
              <button
                key={file.id}
                type="button"
                onClick={() => setSelectedId(file.id)}
                className={`w-full px-4 py-3 text-left transition-colors ${
                  activeFile?.id === file.id ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50'
                }`}
              >
                <div className="truncate font-mono text-xs font-medium">{file.path}</div>
                <div className="mt-0.5 line-clamp-2 text-xs text-slate-500">{file.purpose}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="xl:col-span-8">
          {activeFile && <CodeViewer file={activeFile} />}
        </div>
      </div>
    </div>
  );
}
