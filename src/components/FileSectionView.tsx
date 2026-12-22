import { useEffect, useMemo, useState } from 'react';
import { FileCode2, Search } from 'lucide-react';
import { ProjectFile } from '../types/phase1';
import { CodeViewer } from './CodeViewer';

interface FileSectionViewProps {
  title: string;
  subtitle: string;
  files: ProjectFile[];
  selectedFileId?: string | null;
  onSelectFile?: (fileId: string) => void;
}

export function FileSectionView({
  title,
  subtitle,
  files,
  selectedFileId,
  onSelectFile,
}: FileSectionViewProps) {
  const [query, setQuery] = useState('');
  const [internalId, setInternalId] = useState<string>(files[0]?.id ?? '');

  useEffect(() => {
    if (selectedFileId && files.some((file) => file.id === selectedFileId)) {
      setInternalId(selectedFileId);
    } else if (!files.some((file) => file.id === internalId)) {
      setInternalId(files[0]?.id ?? '');
    }
  }, [files, selectedFileId, internalId]);

  const filteredFiles = useMemo(() => {
    if (!query.trim()) {
      return files;
    }
    const normalized = query.toLowerCase();
    return files.filter(
      (file) =>
        file.path.toLowerCase().includes(normalized) ||
        file.name.toLowerCase().includes(normalized) ||
        file.purpose.toLowerCase().includes(normalized)
    );
  }, [files, query]);

  const activeFile =
    filteredFiles.find((file) => file.id === internalId) ??
    filteredFiles[0] ??
    files.find((file) => file.id === internalId) ??
    files[0];

  const handleChoose = (fileId: string) => {
    setInternalId(fileId);
    onSelectFile?.(fileId);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          {files.length} {files.length === 1 ? 'file' : 'files'}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white xl:col-span-4">
          <div className="border-b border-slate-200 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search files..."
                className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
            </div>
          </div>
          <div className="max-h-[580px] divide-y divide-slate-100 overflow-auto">
            {filteredFiles.map((file) => {
              const isActive = activeFile?.id === file.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => handleChoose(file.id)}
                  className={`flex w-full items-start gap-2.5 px-3.5 py-3 text-left transition-colors ${
                    isActive ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <FileCode2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isActive ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-mono text-xs font-medium">{file.path}</div>
                    <div className="mt-0.5 line-clamp-2 text-xs text-slate-500">{file.purpose}</div>
                  </div>
                </button>
              );
            })}
            {filteredFiles.length === 0 && (
              <div className="px-4 py-8 text-center text-xs text-slate-500">
                No files match &ldquo;{query}&rdquo;.
              </div>
            )}
          </div>
        </div>

        <div className="xl:col-span-8">
          {activeFile ? (
            <CodeViewer file={activeFile} />
          ) : (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Select a file to inspect its contents.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
