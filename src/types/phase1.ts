export type NavSection =
  | 'architecture'
  | 'structure'
  | 'backend'
  | 'frontend'
  | 'extension'
  | 'docker-env'
  | 'database'
  | 'run-guide'
  | 'checklist';

export type FileCategory =
  | 'backend'
  | 'frontend'
  | 'extension'
  | 'docker'
  | 'env'
  | 'database';

export interface ProjectFile {
  id: string;
  path: string;
  name: string;
  category: FileCategory;
  language: string;
  purpose: string;
  content: string;
}

export interface ArchitectureNode {
  id: string;
  title: string;
  layer: string;
  runtime: string;
  port?: string;
  summary: string;
  responsibilities: string[];
  interfaces: string[];
  guardrails: string[];
}

export interface ModulePurpose {
  path: string;
  owner: string;
  purpose: string;
}

export interface FolderNode {
  name: string;
  path: string;
  kind: 'dir' | 'file';
  purpose: string;
  fileId?: string;
  children?: FolderNode[];
}

export interface SchemaColumn {
  name: string;
  type: string;
  constraints: string;
}

export interface SchemaTable {
  name: string;
  module: string;
  purpose: string;
  columns: SchemaColumn[];
  indexes: string[];
}

export interface RunCommandStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  unixCommand: string;
  powershellCommand: string;
  expectedResult: string;
}

export type ChecklistStatus = 'pending' | 'passed' | 'blocked';

export interface ChecklistItem {
  id: string;
  category: string;
  title: string;
  verificationMethod: string;
  expectedOutcome: string;
}

export interface ChecklistState {
  status: ChecklistStatus;
  note: string;
}
