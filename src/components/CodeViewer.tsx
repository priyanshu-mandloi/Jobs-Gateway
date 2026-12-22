import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { ProjectFile } from '../types/phase1';
import { downloadSingleFile } from '../utils/exportBundle';

interface CodeViewerProps {
  file: ProjectFile;
}

export function CodeViewer({ file }: CodeViewerProps) {
  const [copied, setCopied] = useState(false);
  const lines = file.content.replace(/\n$/, '').split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
        <div className="min-w-0">
          <div className="truncate font-mono text-sm font-medium text-slate-900">{file.path}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{file.language}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{lines.length} lines</span>
            <span aria-hidden="true">·</span>
            <span>{file.purpose}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => downloadSingleFile(file)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </button>
        </div>
      </div>

      <div className="code-scroll max-h-[600px] overflow-auto bg-slate-950 p-4">
        <table className="w-full border-collapse font-mono text-xs leading-6 text-slate-100">
          <tbody>
            {lines.map((line, index) => (
              <tr key={`${file.id}-${index}`} className="hover:bg-slate-900/70">
                <td className="select-none pr-4 text-right align-top text-slate-500 tabular-nums">
                  {index + 1}
                </td>
                <td className="whitespace-pre align-top">{line || ' '}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
