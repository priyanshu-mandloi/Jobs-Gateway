import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FileCode2, Folder, FolderOpen, Search } from 'lucide-react';
import { FOLDER_TREE } from '../data/architectureData';
import { FolderNode } from '../types/phase1';

interface FolderStructureViewProps {
  onOpenFile: (fileId: string) => void;
}

function collectDefaultExpanded(nodes: FolderNode[]): Set<string> {
  const result = new Set<string>();
  const walk = (items: FolderNode[], depth: number) => {
    for (const item of items) {
      if (item.kind === 'dir' && depth <= 2) {
        result.add(item.path);
        if (item.children) {
          walk(item.children, depth + 1);
        }
      }
    }
  };
  walk(nodes, 0);
  return result;
}

function filterTree(nodes: FolderNode[], query: string): FolderNode[] {
  if (!query.trim()) {
    return nodes;
  }
  const normalized = query.toLowerCase();
  const output: FolderNode[] = [];
  for (const node of nodes) {
    const matchesSelf =
      node.name.toLowerCase().includes(normalized) ||
      node.path.toLowerCase().includes(normalized) ||
      node.purpose.toLowerCase().includes(normalized);
    const filteredChildren = node.children ? filterTree(node.children, query) : [];
    if (matchesSelf || filteredChildren.length > 0) {
      output.push({
        ...node,
        children: filteredChildren.length > 0 ? filteredChildren : node.children,
      });
    }
  }
  return output;
}

export function FolderStructureView({ onOpenFile }: FolderStructureViewProps) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(() => collectDefaultExpanded(FOLDER_TREE));
  const [selectedNode, setSelectedNode] = useState<FolderNode>(FOLDER_TREE[0]);

  const visibleTree = useMemo(() => filterTree(FOLDER_TREE, search), [search]);

  const toggleExpand = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const renderNodes = (nodes: FolderNode[], depth: number) => {
    return nodes.map((node) => {
      const isDir = node.kind === 'dir';
      const isExpanded = search.trim().length > 0 || expanded.has(node.path);
      const isSelected = selectedNode.path === node.path;

      return (
        <div key={node.path}>
          <button
            type="button"
            onClick={() => {
              setSelectedNode(node);
              if (isDir) {
                toggleExpand(node.path);
              }
            }}
            style={{ paddingLeft: `${depth * 18 + 12}px` }}
            className={`flex w-full items-center gap-2 py-2 pr-3 text-left text-sm transition-colors ${
              isSelected
                ? 'bg-blue-50 text-blue-900 font-medium'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isDir ? (
              <>
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                )}
                {isExpanded ? (
                  <FolderOpen className="h-4 w-4 shrink-0 text-blue-700" />
                ) : (
                  <Folder className="h-4 w-4 shrink-0 text-slate-500" />
                )}
              </>
            ) : (
              <>
                <span className="w-3.5 shrink-0" />
                <FileCode2 className="h-4 w-4 shrink-0 text-slate-500" />
              </>
            )}
            <span className="truncate font-mono text-xs">{node.name}</span>
          </button>
          {isDir && isExpanded && node.children && node.children.length > 0 && (
            <div>{renderNodes(node.children, depth + 1)}</div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Complete Folder Structure</h2>
          <p className="mt-1 text-sm text-slate-600">
            Explore every directory and generated Phase 1 file, inspect module purpose, and jump straight to source code.
          </p>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Filter path or module..."
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-7">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-600">
            Repository Layout
          </div>
          <div className="max-h-[580px] overflow-auto py-1">
            {visibleTree.length > 0 ? (
              renderNodes(visibleTree, 0)
            ) : (
              <div className="px-4 py-8 text-center text-sm text-slate-500">
                No directories or files match &ldquo;{search}&rdquo;.
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <p className="text-xs font-medium text-slate-500">
            {selectedNode.kind === 'dir' ? 'Directory' : 'File'}
          </p>
          <h3 className="mt-1 break-all font-mono text-sm font-semibold text-slate-900">
            {selectedNode.path}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{selectedNode.purpose}</p>

          {selectedNode.fileId ? (
            <button
              type="button"
              onClick={() => onOpenFile(selectedNode.fileId!)}
              className="mt-6 inline-flex w-fit items-center gap-2 whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800"
            >
              Open Full File Source
            </button>
          ) : (
            <p className="mt-6 border-t border-slate-200 pt-4 text-xs text-slate-500">
              {selectedNode.children && selectedNode.children.length > 0
                ? 'Contains nested modules and configuration files.'
                : 'Reserved package scaffold ready for subsequent implementation phases.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
