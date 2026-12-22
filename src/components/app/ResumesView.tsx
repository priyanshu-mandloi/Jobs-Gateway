import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, FileText, Trash2, Upload } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { ResumeRecord } from '../../types/app.ts';
import { formatDateTime } from '../../utils/format.ts';

interface ResumesViewProps {
  resumes: ResumeRecord[];
  onRefresh: () => Promise<void>;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function ResumesView({ resumes, onRefresh }: ResumesViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [rawText, setRawText] = useState('');
  const [makePrimary, setMakePrimary] = useState(true);
  const [parsing, setParsing] = useState(false);
  const [activeId, setActiveId] = useState<number | null>(resumes[0]?.id ?? null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const activeResume = resumes.find((item) => item.id === activeId) ?? resumes[0] ?? null;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      return;
    }
    if (file.size > 9 * 1024 * 1024) {
      setError('File must be smaller than 9 MB.');
      return;
    }
    setError('');
    setSelectedFile(file);
    setFileName(file.name);
  };

  const handleParseSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedFile && !rawText.trim()) {
      setError('Upload a PDF/text resume or paste your resume text.');
      return;
    }
    setParsing(true);
    setError('');
    setMessage('');
    try {
      let body: Record<string, unknown>;
      if (selectedFile && selectedFile.type === 'application/pdf') {
        const base64Data = await readFileAsBase64(selectedFile);
        body = {
          fileName: fileName.trim() || selectedFile.name,
          mimeType: 'application/pdf',
          base64Data,
          makePrimary,
        };
      } else if (selectedFile) {
        const text = await selectedFile.text();
        body = {
          fileName: fileName.trim() || selectedFile.name,
          mimeType: 'text/plain',
          rawText: text,
          makePrimary,
        };
      } else {
        body = {
          fileName: fileName.trim() || 'Pasted Resume.txt',
          mimeType: 'text/plain',
          rawText: rawText.trim(),
          makePrimary,
        };
      }

      const response = await authFetch('/api/resumes/parse', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to parse resume.');
      }
      setSelectedFile(null);
      setFileName('');
      setRawText('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await onRefresh();
      setActiveId(data.resume?.id ?? null);
      setMessage('Resume parsed strictly from provided content and saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resume parsing failed.');
    } finally {
      setParsing(false);
    }
  };

  const handleSetPrimary = async (id: number) => {
    setError('');
    try {
      const response = await authFetch(`/api/resumes/${id}/primary`, { method: 'PATCH' });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update primary resume.');
      }
      await onRefresh();
      setMessage('Primary resume updated and jobs re-scored.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update primary resume.');
    }
  };

  const handleDelete = async (id: number) => {
    setError('');
    try {
      const response = await authFetch(`/api/resumes/${id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete resume.');
      }
      await onRefresh();
      if (activeId === id) {
        setActiveId(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete resume.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Resume Management</h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a PDF or paste plain resume text. Extraction strictly reflects written content without inventing skills or experience.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <form
        onSubmit={handleParseSubmit}
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Upload PDF or TXT file</label>
            <div className="mt-1.5 flex items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,text/plain"
                onChange={handleFileChange}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-slate-800"
              />
            </div>
            {selectedFile && (
              <p className="mt-1.5 text-xs text-slate-500">
                Selected: {selectedFile.name} · {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Display Label</label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="Backend Engineer Resume 2026"
              className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Or paste resume text</label>
          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste resume text here if you are not uploading a PDF file..."
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={makePrimary}
              onChange={(e) => setMakePrimary(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
            />
            Set as primary resume for job matching
          </label>
          <button
            type="submit"
            disabled={parsing}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            {parsing ? 'Parsing with AI...' : 'Parse & Save Resume'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-4">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
            Saved Resumes ({resumes.length})
          </div>
          {resumes.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-slate-500">
              No resumes uploaded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {resumes.map((resume) => {
                const isSelected = activeResume?.id === resume.id;
                return (
                  <button
                    key={resume.id}
                    type="button"
                    onClick={() => setActiveId(resume.id)}
                    className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors ${
                      isSelected ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50'
                    }`}
                  >
                    <FileText
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isSelected ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-900">
                        {resume.fileName}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {resume.isPrimary ? 'Primary · ' : ''}
                        {resume.parsedData?.skills.length ?? 0} skills ·{' '}
                        {formatDateTime(resume.uploadedAt)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-8">
          {!activeResume ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Select a resume to inspect its extracted structured profile.
            </p>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{activeResume.fileName}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {activeResume.isPrimary ? 'Primary resume' : 'Secondary resume'} ·{' '}
                    {activeResume.mimeType} · Uploaded {formatDateTime(activeResume.uploadedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!activeResume.isPrimary && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(activeResume.id)}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Set Primary
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(activeResume.id)}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              {activeResume.parsedData ? (
                <div className="space-y-5 text-sm">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <span className="text-xs text-slate-500">Name</span>
                      <p className="font-medium text-slate-900">
                        {activeResume.parsedData.fullName || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Title</span>
                      <p className="font-medium text-slate-900">
                        {activeResume.parsedData.currentTitle || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Experience</span>
                      <p className="font-medium text-slate-900 tabular-nums">
                        {activeResume.parsedData.totalExperienceYears} years
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Location</span>
                      <p className="font-medium text-slate-900">
                        {activeResume.parsedData.location || 'Not specified'}
                      </p>
                    </div>
                  </div>

                  {activeResume.parsedData.summary && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-700">Summary</h4>
                      <p className="mt-1 text-slate-600">{activeResume.parsedData.summary}</p>
                    </div>
                  )}

                  <div>
                    <h4 className="text-xs font-semibold text-slate-700">
                      Extracted Skills ({activeResume.parsedData.skills.length})
                    </h4>
                    <p className="mt-1 text-sm text-slate-700">
                      {activeResume.parsedData.skills.length > 0
                        ? activeResume.parsedData.skills.join(' · ')
                        : 'No skills extracted.'}
                    </p>
                  </div>

                  {activeResume.parsedData.experiences.length > 0 && (
                    <div className="space-y-3 border-t border-slate-200 pt-4">
                      <h4 className="text-xs font-semibold text-slate-700">Experience</h4>
                      {activeResume.parsedData.experiences.map((exp, idx) => (
                        <div key={`${exp.companyName}-${idx}`} className="text-sm">
                          <div className="font-medium text-slate-900">
                            {exp.jobTitle} · {exp.companyName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {exp.startDate || '—'} to {exp.isCurrent ? 'Present' : exp.endDate || '—'}
                            {exp.location ? ` · ${exp.location}` : ''}
                          </div>
                          {exp.description && (
                            <p className="mt-1 text-xs leading-relaxed text-slate-600">
                              {exp.description}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {activeResume.parsedData.educations.length > 0 && (
                    <div className="space-y-2 border-t border-slate-200 pt-4">
                      <h4 className="text-xs font-semibold text-slate-700">Education</h4>
                      {activeResume.parsedData.educations.map((edu, idx) => (
                        <div key={`${edu.institution}-${idx}`} className="text-sm">
                          <span className="font-medium text-slate-900">{edu.institution}</span>
                          <span className="text-xs text-slate-500">
                            {' '}
                            · {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(', ')}
                            {edu.endYear ? ` · ${edu.endYear}` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeResume.parsedData.projects.length > 0 && (
                    <div className="space-y-2 border-t border-slate-200 pt-4">
                      <h4 className="text-xs font-semibold text-slate-700">Projects</h4>
                      {activeResume.parsedData.projects.map((proj, idx) => (
                        <div key={`${proj.title}-${idx}`} className="text-sm">
                          <div className="font-medium text-slate-900">{proj.title}</div>
                          {proj.techStack.length > 0 && (
                            <div className="font-mono text-xs text-slate-500">
                              {proj.techStack.join(' · ')}
                            </div>
                          )}
                          {proj.description && (
                            <p className="mt-0.5 text-xs text-slate-600">{proj.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No structured fields extracted yet.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
