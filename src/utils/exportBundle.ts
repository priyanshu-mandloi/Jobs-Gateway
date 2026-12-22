import { ChecklistItem, ChecklistState, ProjectFile } from '../types/phase1';

function buildCrc32Table(): Uint32Array {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
}

const CRC32_TABLE = buildCrc32Table();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSingleFile(file: ProjectFile): void {
  const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, file.name);
}

export function downloadPhase1Zip(files: ProjectFile[]): void {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const pathBytes = encoder.encode(`jobpilot-ai/${file.path}`);
    const dataBytes = encoder.encode(file.content);
    const checksum = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + pathBytes.length);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, 0, true);
    localView.setUint16(12, 0, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, dataBytes.length, true);
    localView.setUint32(22, dataBytes.length, true);
    localView.setUint16(26, pathBytes.length, true);
    localView.setUint16(28, 0, true);
    localHeader.set(pathBytes, 30);

    const centralHeader = new Uint8Array(46 + pathBytes.length);
    const centralView = new DataView(centralHeader.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, 0, true);
    centralView.setUint16(14, 0, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, dataBytes.length, true);
    centralView.setUint32(24, dataBytes.length, true);
    centralView.setUint16(28, pathBytes.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, offset, true);
    centralHeader.set(pathBytes, 46);

    localParts.push(localHeader, dataBytes);
    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const endRecord = new Uint8Array(22);
  const endView = new DataView(endRecord.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, offset, true);
  endView.setUint16(20, 0, true);

  const archive = concatUint8Arrays([...localParts, ...centralParts, endRecord]);
  const copy = new ArrayBuffer(archive.byteLength);
  new Uint8Array(copy).set(archive);
  const blob = new Blob([copy], { type: 'application/zip' });
  triggerBlobDownload(blob, 'jobpilot-ai-phase1.zip');
}

export function generateBootstrapScript(files: ProjectFile[]): string {
  const dirs = new Set<string>();
  for (const file of files) {
    const parts = file.path.split('/');
    parts.pop();
    if (parts.length > 0) {
      dirs.add(parts.join('/'));
    }
  }
  const sortedDirs = Array.from(dirs).sort();
  const lines: string[] = [
    'set -euo pipefail',
    'mkdir -p jobpilot-ai',
    'cd jobpilot-ai',
    ...sortedDirs.map((dir) => `mkdir -p "${dir}"`),
  ];

  for (const file of files) {
    const marker = 'JOBPILOT_EOF';
    lines.push(`cat <<'${marker}' > "${file.path}"`);
    lines.push(file.content.replace(/\n$/, ''));
    lines.push(marker);
  }

  lines.push('echo "JobPilot AI Phase 1 files created successfully."');
  return lines.join('\n');
}

export function downloadVerificationReport(
  items: ChecklistItem[],
  stateMap: Record<string, ChecklistState>
): void {
  const passedCount = items.filter((item) => stateMap[item.id]?.status === 'passed').length;
  const blockedCount = items.filter((item) => stateMap[item.id]?.status === 'blocked').length;
  const lines: string[] = [
    '# JobPilot AI — Phase 1 Verification Report',
    '',
    `Generated: ${new Date().toISOString()}`,
    `Passed: ${passedCount} / ${items.length}`,
    `Blocked: ${blockedCount}`,
    '',
  ];

  for (const item of items) {
    const entry = stateMap[item.id] ?? { status: 'pending', note: '' };
    lines.push(`- [${entry.status.toUpperCase()}] (${item.category}) ${item.title}`);
    lines.push(`  - Verify: ${item.verificationMethod}`);
    if (entry.note.trim().length > 0) {
      lines.push(`  - Note: ${entry.note.trim()}`);
    }
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  triggerBlobDownload(blob, 'jobpilot-phase1-verification.md');
}
