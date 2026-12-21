"use client";

import React, { useRef, useState } from "react";
import {
  Upload,
  FileText,
  X,
  AlertCircle,
  Eye,
  CheckCircle2,
  Image as ImageIcon,
} from "lucide-react";

export interface SelectedUploadFile {
  file: File;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  previewUrl?: string; // Data URL for PNG/JPG/WebP live thumbnails
  isImage: boolean;
}

interface EvidenceDropzoneProps {
  value: SelectedUploadFile | null;
  onChange: (file: SelectedUploadFile | null) => void;
  allowedTypes?: Array<"pdf" | "png" | "jpg" | "webp">;
  maxSizeMb?: number;
  disabled?: boolean;
  disabledMessage?: string;
  helperText?: string;
  compact?: boolean;
}

const MIME_MAP: Record<string, string[]> = {
  pdf: ["application/pdf"],
  png: ["image/png"],
  jpg: ["image/jpeg"],
  webp: ["image/webp"],
};

const EXT_MAP: Record<string, string[]> = {
  pdf: [".pdf"],
  png: [".png"],
  jpg: [".jpg", ".jpeg"],
  webp: [".webp"],
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function EvidenceDropzone({
  value,
  onChange,
  allowedTypes = ["pdf", "png", "jpg", "webp"],
  maxSizeMb = 10,
  disabled = false,
  disabledMessage,
  helperText,
  compact = false,
}: EvidenceDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const allowedMimes = allowedTypes.flatMap((t) => MIME_MAP[t] || []);
  const allowedExts = allowedTypes.flatMap((t) => EXT_MAP[t] || []);
  const acceptAttr = allowedExts.join(",");
  const allowedLabel = allowedTypes.map((t) => t.toUpperCase()).join(", ");
  const maxBytes = maxSizeMb * 1024 * 1024;

  const validateAndProcess = (file: File) => {
    setError(null);

    const ext = `.${file.name.split(".").pop()?.toLowerCase() || ""}`;
    const mimeValid = file.type ? allowedMimes.includes(file.type) : false;
    const extValid = allowedExts.includes(ext);

    if (!mimeValid || !extValid) {
      setError(
        `Unsupported file format (${ext || file.type || "unknown"}). Only ${allowedLabel} files are accepted.`
      );
      return;
    }

    if (file.size === 0) {
      setError("Selected file appears to be empty (0 bytes).");
      return;
    }

    if (file.size > maxBytes) {
      setError(
        `"${file.name}" is ${formatBytes(file.size)} — exceeds the strict ${maxSizeMb} MB per-file limit.`
      );
      return;
    }

    const isImage = file.type.startsWith("image/");

    if (isImage) {
      const reader = new FileReader();
      reader.onload = () => {
        onChange({
          file,
          fileName: file.name,
          mimeType: file.type,
          fileSizeBytes: file.size,
          previewUrl: typeof reader.result === "string" ? reader.result : undefined,
          isImage: true,
        });
      };
      reader.onerror = () => {
        setError("Could not read image preview. Please try selecting the file again.");
      };
      reader.readAsDataURL(file);
    } else {
      onChange({
        file,
        fileName: file.name,
        mimeType: file.type || "application/pdf",
        fileSizeBytes: file.size,
        isImage: false,
      });
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;

    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;
    if (files.length > 1) {
      setError("Please drop one file at a time so each citation has its own title.");
      return;
    }
    validateAndProcess(files[0]);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndProcess(file);
    // Reset input so re-selecting the same file triggers onChange cleanly
    e.target.value = "";
  };

  return (
    <div className="space-y-2.5">
      {/* Selected File Card with Live Thumbnail */}
      {value ? (
        <div className="p-4 rounded-[10px] bg-[#ffffff] border border-black/[0.11] flex items-center justify-between gap-4 animate-page-enter">
          <div className="flex items-center gap-3.5 min-w-0">
            {value.isImage && value.previewUrl ? (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="group relative w-14 h-14 rounded-[8px] overflow-hidden border border-black/[0.1] bg-[#f6f5f4] shrink-0 cursor-pointer"
                title="Click to inspect full image preview"
              >
                <img
                  src={value.previewUrl}
                  alt={value.fileName}
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
                <span className="absolute inset-0 bg-[#191918]/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                  <Eye className="w-4 h-4" />
                </span>
              </button>
            ) : (
              <div className="w-14 h-14 rounded-[8px] bg-[#faf9f8] border border-black/[0.09] flex flex-col items-center justify-center shrink-0 text-[#42403d]">
                <FileText className="w-5 h-5 text-[#615d59]" />
                <span className="font-mono text-[9.5px] font-semibold uppercase mt-0.5 text-[#8a857f]">
                  PDF
                </span>
              </div>
            )}

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0075de] shrink-0" />
                <p className="text-[13.5px] font-medium text-[#191918] truncate">
                  {value.fileName}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#8a857f] font-mono">
                <span>{formatBytes(value.fileSizeBytes)}</span>
                <span>·</span>
                <span className="uppercase">
                  {value.isImage ? (
                    <span className="inline-flex items-center gap-1">
                      <ImageIcon className="w-3 h-3" />
                      {value.mimeType.replace("image/", "")}
                    </span>
                  ) : (
                    "PDF Document"
                  )}
                </span>
                <span>·</span>
                <span className="font-sans text-[#615d59]">Ready to attach</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {value.isImage && value.previewUrl && (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="px-2.5 py-1.5 rounded-[7px] text-[12px] font-medium bg-[#f4f3f1] text-[#191918] hover:bg-[#e9e7e3] transition-colors cursor-pointer"
              >
                Preview
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setError(null);
              }}
              className="p-1.5 rounded-[7px] text-[#8a857f] hover:text-[#c43624] hover:bg-[#faf5f4] transition-colors cursor-pointer"
              aria-label="Remove selected file"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Interactive Drag-and-Drop Zone */
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (!disabled && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!disabled) setIsDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!disabled && !isDragging) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.currentTarget === e.target) setIsDragging(false);
          }}
          onDrop={handleDrop}
          className={`rounded-[10px] border border-dashed text-center transition-all duration-200 select-none ${
            compact ? "px-5 py-5" : "px-6 py-7"
          } ${
            disabled
              ? "opacity-55 cursor-not-allowed bg-[#faf9f8] border-black/[0.1]"
              : isDragging
                ? "border-[#0075de] bg-[#eef5fc]/65 scale-[1.005] cursor-copy"
                : "border-black/[0.18] bg-[#ffffff] hover:border-black/[0.34] hover:bg-[#faf9f8] cursor-pointer"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept={acceptAttr}
            disabled={disabled}
            onChange={handleFileInput}
            className="hidden"
          />

          <div className="flex flex-col items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-[9px] flex items-center justify-center transition-colors duration-200 ${
                isDragging
                  ? "bg-[#0075de] text-white"
                  : "bg-[#f4f3f1] text-[#615d59]"
              }`}
            >
              <Upload className="w-4 h-4" />
            </div>

            {disabled && disabledMessage ? (
              <p className="text-[13.5px] text-[#706c67]">{disabledMessage}</p>
            ) : (
              <>
                <div className="space-y-0.5">
                  <p className="text-[14px] font-medium text-[#191918]">
                    {isDragging
                      ? "Release to attach file"
                      : "Drag & drop a document or image here, or browse"}
                  </p>
                  <p className="text-[12.5px] text-[#8a857f]">
                    {helperText ||
                      `Strict validation: ${allowedLabel} only · Maximum ${maxSizeMb} MB per file`}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Calm Inline Validation Error */}
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-[9px] bg-[#faf9f8] border border-black/[0.09] border-l-2 border-l-[#c84b31] flex items-start gap-2.5 text-[13px] text-[#42403d] animate-page-enter"
        >
          <AlertCircle className="w-4 h-4 text-[#c84b31] shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Full Image Preview Lightbox Modal */}
      {lightboxOpen && value?.previewUrl && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#191918]/45 backdrop-blur-[2px] animate-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[720px] bg-[#ffffff] rounded-[12px] border border-black/[0.12] popover-elevation overflow-hidden animate-modal-in"
          >
            <div className="px-5 py-3.5 border-b border-black/[0.07] bg-[#faf9f8] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold text-[#191918] truncate">
                  {value.fileName}
                </p>
                <p className="font-mono text-[11.5px] text-[#8a857f]">
                  {formatBytes(value.fileSizeBytes)} · Live Local Thumbnail Preview
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-1.5 rounded-[6px] hover:bg-black/[0.06] cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 bg-[#f6f5f4] flex items-center justify-center max-h-[72vh] overflow-auto">
              <img
                src={value.previewUrl}
                alt={value.fileName}
                className="max-w-full max-h-[64vh] rounded-[8px] border border-black/[0.08] bg-white object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

