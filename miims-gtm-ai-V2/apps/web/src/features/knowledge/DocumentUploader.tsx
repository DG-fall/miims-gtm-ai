"use client";

import React, { useRef, useState } from "react";
import { CloudUpload, FileText, X } from "lucide-react";
import { useT } from "@/contexts/LocaleContext";

interface DocumentUploaderProps {
  projectId: string;
  upload?: (files: File[]) => Promise<void>;
  uploading?: boolean;
}

export function DocumentUploader({ projectId, upload, uploading = false }: DocumentUploaderProps) {
  const t = useT();
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const allowedExtensions = /\.(pdf|docx|pptx|txt)$/i;
    const invalidFile = Array.from(files).find(
      (file) => !allowedExtensions.test(file.name) || file.size > 50 * 1024 * 1024
    );
    if (invalidFile) {
      setError(t.documentUploader.formatError);
      return;
    }
    setError("");
    setSelectedFiles((current) => {
      const next = [...current];
      for (const file of Array.from(files)) {
        if (!next.some((selected) => selected.name === file.name && selected.size === file.size)) {
          next.push(file);
        }
      }
      return next;
    });
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    addFiles(e.dataTransfer.files);
  };

  const handleUpload = async () => {
    if (!upload || selectedFiles.length === 0) return;
    try {
      await upload(selectedFiles);
      setSelectedFiles([]);
    } catch {
      // La sélection est conservée pour permettre un nouvel essai
    }
  };

  return (
    <div
      data-project-id={projectId}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      className={`flex min-h-[212px] flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
        dragActive ? "border-sky-500 bg-sky-50" : "border-sky-200 bg-sky-50/40"
      }`}
    >
      <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-white text-sky-700 shadow-sm">
        <CloudUpload size={26} strokeWidth={1.8} />
      </div>
      <h2 className="text-sm font-semibold text-slate-800">{t.knowledge.dragDrop}</h2>
      <p className="mt-1 text-[11px] text-slate-500">{t.knowledge.dragDropHint}</p>
      <label className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-md bg-sky-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-800">
        {t.knowledge.selectFiles}
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.pptx,.txt"
          multiple
          className="sr-only"
          onChange={(event) => addFiles(event.target.files)}
        />
      </label>
      {error && <p role="alert" className="mt-3 text-xs text-red-600">{error}</p>}
      {selectedFiles.length > 0 && (
        <ul className="mt-4 w-full space-y-1 text-left">
          {selectedFiles.map((file) => (
            <li key={`${file.name}-${file.size}`} className="flex items-center gap-2 rounded-md bg-white px-2.5 py-2 text-[11px] text-slate-600">
              <FileText size={14} className="shrink-0 text-sky-700" />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="shrink-0 text-slate-400">{(file.size / 1024 / 1024).toFixed(1)} Mo</span>
              <button
                type="button"
                onClick={() => setSelectedFiles((current) => current.filter((item) => item !== file))}
                aria-label={`Remove ${file.name}`}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {upload && selectedFiles.length > 0 ? (
        <button
          type="button"
          disabled={uploading}
          onClick={handleUpload}
          className="mt-3 inline-flex items-center justify-center rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {uploading ? t.knowledge.uploading : t.knowledge.sendFiles.replace("{count}", String(selectedFiles.length))}
        </button>
      ) : (
        <p className="mt-3 text-[10px] leading-4 text-slate-400">
          {upload ? t.knowledge.selectToUpload : t.knowledge.selectedReady}
        </p>
      )}
    </div>
  );
}