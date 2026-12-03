import { FileSpreadsheet, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { formatFileSize, validatePptFile } from '../../utils/validation';

interface FileDropzoneProps {
  file: File | null;
  onFileSelect: (file: File | null) => void;
  maxSizeMb: number;
  error?: string | null;
  uploadProgress?: number | null;
  disabled?: boolean;
  label?: string;
}

export function FileDropzone({
  file,
  onFileSelect,
  maxSizeMb,
  error,
  uploadProgress,
  disabled = false,
  label = 'Presentation File (.ppt or .pptx)',
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleCandidate = (candidate: File | null) => {
    if (!candidate) return;
    const validationError = validatePptFile(candidate, maxSizeMb);
    if (validationError) {
      setLocalError(validationError);
      return;
    }
    setLocalError(null);
    onFileSelect(candidate);
  };

  const displayError = error || localError;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-[#301052]">{label}</span>

      <input
        ref={inputRef}
        type="file"
        accept=".ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          const picked = e.target.files?.[0] || null;
          handleCandidate(picked);
          e.target.value = '';
        }}
      />

      {!file ? (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (disabled) return;
            const dropped = e.dataTransfer.files?.[0] || null;
            handleCandidate(dropped);
          }}
          className={`rounded-3xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors cursor-pointer ${
            isDragging
              ? 'border-[#58259A] bg-[#F0E8FA]'
              : displayError
              ? 'border-red-400 bg-red-50/40'
              : 'border-[#BDA9D4] bg-[#F0E8FA]/50 hover:bg-[#F0E8FA]'
          } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          <div className="w-12 h-12 rounded-2xl bg-[#421C70] text-[#E3EF70] flex items-center justify-center mx-auto mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-[#301052]">
            Tap to choose your presentation file, or drag and drop here
          </p>
          <p className="text-xs text-[#421C70]/75 mt-1">
            Accepted formats: .ppt, .pptx · Maximum size: {maxSizeMb} MB
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-[#BDA9D4]/60 bg-[#F0E8FA]/60 p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#421C70] text-[#E3EF70] flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#301052] truncate">{file.name}</p>
                <p className="text-xs text-[#421C70]/75 tabular-nums">
                  {formatFileSize(file.size)} · Ready for upload
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[#BDA9D4]/60 text-xs font-semibold text-[#421C70] hover:bg-[#F0E8FA] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  setLocalError(null);
                  onFileSelect(null);
                }}
                className="min-h-[40px] px-3 rounded-xl bg-white border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                aria-label="Remove file"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </div>

          {typeof uploadProgress === 'number' && uploadProgress > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[#421C70] mb-1.5">
                <span>Uploading presentation...</span>
                <span className="tabular-nums">{uploadProgress}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white overflow-hidden border border-[#BDA9D4]/40">
                <div
                  className="h-full bg-[#58259A] transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {displayError && <p className="text-xs font-semibold text-red-600">{displayError}</p>}
    </div>
  );
}
