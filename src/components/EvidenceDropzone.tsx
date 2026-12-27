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
  Film,
  Play,
  Minimize2,
  Loader2,
} from "lucide-react";
import {
  compressImageFile,
  compressVideoFile,
  supportsBrowserVideoCompression,
} from "@/lib/mediaCompression";
import { CalmModal } from "@/components/CalmModal";

export interface SelectedUploadFile {
  file: File;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  originalSizeBytes?: number;
  wasCompressed?: boolean;
  savedPercent?: number;
  previewUrl?: string; // Data URL for PNG/JPG/WebP or Object URL for MP4/WebM
  isImage: boolean;
  isVideo: boolean;
}

export type DropzoneFileKind = "pdf" | "png" | "jpg" | "webp" | "mp4" | "webm";

interface EvidenceDropzoneProps {
  value: SelectedUploadFile | null;
  onChange: (file: SelectedUploadFile | null) => void;
  allowedTypes?: DropzoneFileKind[];
  maxSizeMb?: number;
  maxVideoSizeMb?: number;
  autoCompress?: boolean;
  disabled?: boolean;
  disabledMessage?: string;
  helperText?: string;
  compact?: boolean;
}

const MIME_MAP: Record<DropzoneFileKind, string[]> = {
  pdf: ["application/pdf"],
  png: ["image/png"],
  jpg: ["image/jpeg"],
  webp: ["image/webp"],
  mp4: ["video/mp4"],
  webm: ["video/webm"],
};

const EXT_MAP: Record<DropzoneFileKind, string[]> = {
  pdf: [".pdf"],
  png: [".png"],
  jpg: [".jpg", ".jpeg"],
  webp: [".webp"],
  mp4: [".mp4"],
  webm: [".webm"],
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
  maxVideoSizeMb = 25,
  autoCompress = true,
  disabled = false,
  disabledMessage,
  helperText,
  compact = false,
}: EvidenceDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Compression states
  const [compressingKind, setCompressingKind] = useState<"image" | "video" | null>(null);
  const [compressProgress, setCompressProgress] = useState<number>(0);
  const [oversizedVideo, setOversizedVideo] = useState<File | null>(null);

  const allowedMimes = allowedTypes.flatMap((t) => MIME_MAP[t] || []);
  const allowedExts = allowedTypes.flatMap((t) => EXT_MAP[t] || []);
  const acceptAttr = allowedExts.join(",");
  const allowedLabel = allowedTypes.map((t) => t.toUpperCase()).join(", ");
  const acceptsVideo = allowedTypes.includes("mp4") || allowedTypes.includes("webm");

  const readImageAsUpload = (
    file: File,
    meta?: { originalSizeBytes?: number; wasCompressed?: boolean; savedPercent?: number }
  ) => {
    const reader = new FileReader();
    reader.onload = () => {
      onChange({
        file,
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
        originalSizeBytes: meta?.originalSizeBytes,
        wasCompressed: meta?.wasCompressed,
        savedPercent: meta?.savedPercent,
        previewUrl: typeof reader.result === "string" ? reader.result : undefined,
        isImage: true,
        isVideo: false,
      });
    };
    reader.onerror = () => {
      setError("Could not read image preview. Please try selecting the file again.");
    };
    reader.readAsDataURL(file);
  };

  const handleCompressOversizedVideo = async () => {
    if (!oversizedVideo) return;
    setError(null);
    setCompressingKind("video");
    setCompressProgress(0);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await compressVideoFile(
        oversizedVideo,
        maxVideoSizeMb * 1024 * 1024,
        {
          onProgress: (pct) => setCompressProgress(pct),
          signal: controller.signal,
        }
      );
      const objectUrl = URL.createObjectURL(result.file);
      setOversizedVideo(null);
      setCompressingKind(null);
      setCompressProgress(0);
      onChange({
        file: result.file,
        fileName: result.file.name,
        mimeType: result.mimeType,
        fileSizeBytes: result.compressedSizeBytes,
        originalSizeBytes: result.originalSizeBytes,
        wasCompressed: true,
        savedPercent: result.savedPercent,
        previewUrl: objectUrl,
        isImage: false,
        isVideo: true,
      });
    } catch (err) {
      setCompressingKind(null);
      setCompressProgress(0);
      const msg = err instanceof Error ? err.message : "Video compression failed.";
      if (!msg.toLowerCase().includes("cancelled")) {
        setError(msg);
      }
    } finally {
      abortRef.current = null;
    }
  };

  const handleCancelVideoCompression = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setCompressingKind(null);
    setCompressProgress(0);
  };

  const validateAndProcess = async (file: File) => {
    setError(null);
    setOversizedVideo(null);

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

    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    const limitMb = isVideo ? maxVideoSizeMb : maxSizeMb;
    const maxBytes = limitMb * 1024 * 1024;

    // Handle oversized files with built-in client-side compression
    if (file.size > maxBytes) {
      if (isImage && autoCompress) {
        setCompressingKind("image");
        try {
          const result = await compressImageFile(file, maxBytes);
          setCompressingKind(null);
          readImageAsUpload(result.file, {
            originalSizeBytes: result.originalSizeBytes,
            wasCompressed: true,
            savedPercent: result.savedPercent,
          });
        } catch (err) {
          setCompressingKind(null);
          setError(
            err instanceof Error
              ? err.message
              : `"${file.name}" (${formatBytes(file.size)}) could not be compressed under ${limitMb} MB.`
          );
        }
        return;
      }

      if (isVideo && autoCompress && supportsBrowserVideoCompression()) {
        if (file.size > 150 * 1024 * 1024) {
          setError(
            `"${file.name}" is ${formatBytes(file.size)} — too large for browser compression (max 150 MB input). Please trim or export a shorter 720p clip.`
          );
          return;
        }
        setOversizedVideo(file);
        return;
      }

      if (!isImage && !isVideo) {
        setError(
          `"${file.name}" is ${formatBytes(file.size)} (limit: ${limitMb} MB). PDFs are not auto-compressed so court seals and digital signatures remain intact — please export a Reduced Size PDF or split into separate evidence items.`
        );
        return;
      }

      setError(
        `"${file.name}" is ${formatBytes(file.size)} — exceeds the strict ${limitMb} MB per-file limit${isVideo ? " for short video clips" : ""}.`
      );
      return;
    }

    if (isImage) {
      readImageAsUpload(file);
    } else if (isVideo) {
      const objectUrl = URL.createObjectURL(file);
      onChange({
        file,
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
        previewUrl: objectUrl,
        isImage: false,
        isVideo: true,
      });
    } else {
      onChange({
        file,
        fileName: file.name,
        mimeType: file.type || "application/pdf",
        fileSizeBytes: file.size,
        isImage: false,
        isVideo: false,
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
      <input
        ref={inputRef}
        type="file"
        accept={acceptAttr}
        disabled={disabled}
        onChange={handleFileInput}
        className="hidden"
      />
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
            ) : value.isVideo && value.previewUrl ? (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="group relative w-14 h-14 rounded-[8px] overflow-hidden border border-black/[0.1] bg-[#191918] shrink-0 flex flex-col items-center justify-center text-white cursor-pointer"
                title="Click to preview short video clip"
              >
                <Play className="w-4 h-4 fill-white/90" />
                <span className="font-mono text-[9px] uppercase mt-0.5 text-white/75">
                  {value.mimeType.replace("video/", "")}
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
                  ) : value.isVideo ? (
                    <span className="inline-flex items-center gap-1">
                      <Film className="w-3 h-3" />
                      {value.mimeType.replace("video/", "")} video
                    </span>
                  ) : (
                    "PDF Document"
                  )}
                </span>
                <span>·</span>
                <span className="font-sans text-[#615d59]">
                  {value.wasCompressed && value.originalSizeBytes ? (
                    <span className="inline-flex items-center gap-1 text-[#0075de] font-medium">
                      <Minimize2 className="w-3 h-3" />
                      Compressed from {formatBytes(value.originalSizeBytes)} (-
                      {value.savedPercent}%)
                    </span>
                  ) : (
                    "Ready to attach"
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(value.isImage || value.isVideo) && value.previewUrl && (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="px-2.5 py-1.5 rounded-[7px] text-[12px] font-medium bg-[#f4f3f1] text-[#191918] hover:bg-[#e9e7e3] transition-colors cursor-pointer"
              >
                {value.isVideo ? "Play" : "Preview"}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setError(null);
                setOversizedVideo(null);
              }}
              className="p-1.5 rounded-[7px] text-[#8a857f] hover:text-[#c43624] hover:bg-[#faf5f4] transition-colors cursor-pointer"
              aria-label="Remove selected file"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : compressingKind ? (
        /* Active Compression Progress Card */
        <div className="p-5 rounded-[10px] bg-[#ffffff] border border-black/[0.11] space-y-3 animate-page-enter">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Loader2 className="w-4 h-4 text-[#0075de] animate-spin shrink-0" />
              <div className="min-w-0">
                <p className="text-[13.5px] font-medium text-[#191918]">
                  {compressingKind === "image"
                    ? `Optimizing image to fit under ${maxSizeMb} MB…`
                    : `Compressing short video to ≤ ${maxVideoSizeMb} MB (${compressProgress}%)`}
                </p>
                <p className="text-[12px] text-[#706c67]">
                  {compressingKind === "image"
                    ? "Preserving document & text clarity while reducing file size."
                    : "Scaling to 720p in your browser while preserving audio sync."}
                </p>
              </div>
            </div>
            {compressingKind === "video" && (
              <button
                type="button"
                onClick={handleCancelVideoCompression}
                className="px-3 py-1.5 rounded-[7px] border border-black/[0.12] text-[12px] font-medium text-[#615d59] hover:text-[#191918] cursor-pointer shrink-0"
              >
                Cancel
              </button>
            )}
          </div>
          {compressingKind === "video" && (
            <div className="h-1.5 rounded-full bg-[#f1f0ee] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0075de] transition-all duration-200"
                style={{ width: `${Math.max(4, compressProgress)}%` }}
              />
            </div>
          )}
        </div>
      ) : oversizedVideo ? (
        /* Oversized Video One-Click Browser Compression Prompt */
        <div className="p-5 rounded-[10px] bg-[#ffffff] border border-black/[0.11] border-l-2 border-l-[#0075de] space-y-3.5 animate-page-enter">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-[13.5px] font-semibold text-[#191918] truncate">
                {oversizedVideo.name} ({formatBytes(oversizedVideo.size)})
              </p>
              <p className="text-[12.5px] text-[#615d59] leading-relaxed">
                This video exceeds the {maxVideoSizeMb} MB limit. ClearRecord can compress it to 720p directly in your browser before attaching.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOversizedVideo(null)}
              className="p-1 text-[#8a857f] hover:text-[#191918] cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCompressOversizedVideo}
              className="calm-press inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#0075de] text-white text-[13px] font-medium hover:bg-[#0063bd] cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Compress Video to ≤ {maxVideoSizeMb} MB
            </button>
            <button
              type="button"
              onClick={() => {
                setOversizedVideo(null);
                inputRef.current?.click();
              }}
              className="px-3.5 py-2 rounded-[8px] border border-black/[0.12] text-[13px] font-medium text-[#615d59] hover:text-[#191918] cursor-pointer"
            >
              Choose Another File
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
                      : acceptsVideo
                        ? "Drag & drop a document, image, or short video here, or browse"
                        : "Drag & drop a document or image here, or browse"}
                  </p>
                  <p className="text-[12.5px] text-[#8a857f]">
                    {helperText ||
                      (acceptsVideo
                        ? `Strict validation: ${allowedLabel} · Docs/Images ≤ ${maxSizeMb} MB · Short Video ≤ ${maxVideoSizeMb} MB`
                        : `Strict validation: ${allowedLabel} only · Maximum ${maxSizeMb} MB per file`)}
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

      {/* Full Image / Video Preview Lightbox Modal */}
      <CalmModal
        open={Boolean(lightboxOpen && value?.previewUrl)}
        onClose={() => setLightboxOpen(false)}
        size="lg"
        zIndexClass="z-[75]"
        eyebrow={value?.isVideo ? "Video Clip Preview" : "Image Preview"}
        title={value?.fileName || "Media Preview"}
        subtitle={
          value ? (
            <span className="font-mono text-[11.5px]">
              {formatBytes(value.fileSizeBytes)} ·{" "}
              {value.isVideo ? "Short Video Clip" : "Local Thumbnail Preview"}
            </span>
          ) : undefined
        }
        icon={
          value?.isVideo ? (
            <Film className="w-4 h-4" />
          ) : (
            <ImageIcon className="w-4 h-4" />
          )
        }
        flushBody
      >
        {value?.previewUrl && (
          <div className="p-5 sm:p-7 bg-[#f3f2ef] flex items-center justify-center min-h-[260px]">
            {value.isVideo ? (
              <video
                src={value.previewUrl}
                controls
                playsInline
                className="max-w-full max-h-[64vh] rounded-[12px] border border-black/[0.1] bg-[#191918] shadow-sm"
              />
            ) : (
              <img
                src={value.previewUrl}
                alt={value.fileName}
                className="max-w-full max-h-[64vh] rounded-[12px] border border-black/[0.08] bg-white object-contain shadow-sm"
              />
            )}
          </div>
        )}
      </CalmModal>
    </div>
  );
}

