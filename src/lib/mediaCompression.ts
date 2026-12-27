/**
 * Client-side media compression engine for ClearRecord Nigeria.
 * - Images (PNG, JPG, WebP): iterative Canvas downscaling & quality tuning
 *   preserving legibility for scanned documents, logos, and portraits.
 * - Short Videos (MP4, WebM): browser MediaRecorder + Canvas 720p re-encoder
 *   with dynamic bitrate calculation targeting the configured MB ceiling.
 */

export interface CompressionResult {
  file: File;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  savedPercent: number;
  mimeType: string;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image for compression."));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function replaceExtension(fileName: string, newExt: string): string {
  const base = fileName.replace(/\.[^.]+$/, "");
  return `${base}${newExt}`;
}

/**
 * Iteratively compresses PNG/JPG/WebP images to fit comfortably under `maxBytes`.
 * Uses WebP when supported (preserves alpha for PNG logos while shrinking dramatically),
 * falling back to JPEG.
 */
export async function compressImageFile(
  file: File,
  maxBytes: number,
  options?: { maxInitialDimension?: number }
): Promise<CompressionResult> {
  const img = await loadImageElement(file);
  const targetBytes = Math.floor(maxBytes * 0.94);

  // Pick output format: prefer WebP (supports transparency & high compression), fallback to JPEG
  const testCanvas = document.createElement("canvas");
  testCanvas.width = 2;
  testCanvas.height = 2;
  const supportsWebp = testCanvas
    .toDataURL("image/webp")
    .startsWith("data:image/webp");

  const outputMime =
    file.type === "image/jpeg"
      ? "image/jpeg"
      : supportsWebp
        ? "image/webp"
        : "image/jpeg";
  const outputExt = outputMime === "image/webp" ? ".webp" : ".jpg";

  const initialCap =
    options?.maxInitialDimension || (maxBytes <= 2.5 * 1024 * 1024 ? 1200 : 2400);

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  const largestSide = Math.max(width, height);
  if (largestSide > initialCap) {
    const ratio = initialCap / largestSide;
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser canvas context unavailable for image compression.");
  }

  let bestBlob: Blob | null = null;
  const qualities = [0.86, 0.76, 0.65, 0.54, 0.44];

  // Up to 4 gentle dimension-reduction passes if quality reduction alone isn't enough
  for (let pass = 0; pass < 4; pass++) {
    canvas.width = width;
    canvas.height = height;

    if (outputMime === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.clearRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);

    for (const q of qualities) {
      const blob = await canvasToBlob(canvas, outputMime, q);
      if (!blob) continue;

      if (!bestBlob || blob.size < bestBlob.size) {
        bestBlob = blob;
      }

      if (blob.size <= targetBytes) {
        const compressedFile = new File(
          [blob],
          replaceExtension(file.name, outputExt),
          { type: outputMime, lastModified: Date.now() }
        );
        const savedPercent = Math.max(
          1,
          Math.round((1 - compressedFile.size / file.size) * 100)
        );
        return {
          file: compressedFile,
          originalSizeBytes: file.size,
          compressedSizeBytes: compressedFile.size,
          savedPercent,
          mimeType: outputMime,
        };
      }
    }

    // Reduce dimensions by 22% for next pass
    width = Math.max(320, Math.round(width * 0.78));
    height = Math.max(320, Math.round(height * 0.78));
  }

  if (bestBlob && bestBlob.size <= maxBytes) {
    const compressedFile = new File(
      [bestBlob],
      replaceExtension(file.name, outputExt),
      { type: outputMime, lastModified: Date.now() }
    );
    return {
      file: compressedFile,
      originalSizeBytes: file.size,
      compressedSizeBytes: compressedFile.size,
      savedPercent: Math.max(
        1,
        Math.round((1 - compressedFile.size / file.size) * 100)
      ),
      mimeType: outputMime,
    };
  }

  throw new Error(
    "Image is still above the size limit even after compression. Try cropping or exporting at lower resolution."
  );
}

/**
 * Picks the best MediaRecorder video MIME type supported by the current browser.
 */
function pickSupportedVideoMime(): { mimeType: string; ext: string } | null {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return null;
  }
  const candidates = [
    { mimeType: "video/webm;codecs=vp9,opus", ext: ".webm" },
    { mimeType: "video/webm;codecs=vp8,opus", ext: ".webm" },
    { mimeType: "video/webm", ext: ".webm" },
    { mimeType: "video/mp4", ext: ".mp4" },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return null;
}

export function supportsBrowserVideoCompression(): boolean {
  return pickSupportedVideoMime() !== null;
}

/**
 * Re-encodes an oversized short video clip (MP4/WebM) in-browser using a 720p canvas
 * and MediaRecorder with dynamic bitrate calculated from `maxBytes / duration`.
 */
export function compressVideoFile(
  file: File,
  maxBytes: number,
  options?: {
    onProgress?: (percent: number) => void;
    signal?: AbortSignal;
  }
): Promise<CompressionResult> {
  return new Promise((resolve, reject) => {
    const codec = pickSupportedVideoMime();
    if (!codec) {
      reject(
        new Error(
          "Your browser does not support in-browser video compression. Please export the clip at 720p MP4/WebM under the size limit."
        )
      );
      return;
    }

    const sourceUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.src = sourceUrl;
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";

    let rafId = 0;
    let recorder: MediaRecorder | null = null;
    let finished = false;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      try {
        video.pause();
      } catch {
        // ignore
      }
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(sourceUrl);
    };

    const handleAbort = () => {
      if (finished) return;
      finished = true;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      cleanup();
      reject(new Error("Video compression cancelled."));
    };

    if (options?.signal) {
      if (options.signal.aborted) {
        handleAbort();
        return;
      }
      options.signal.addEventListener("abort", handleAbort, { once: true });
    }

    video.onerror = () => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(
        new Error(
          "Could not decode this video format in the browser. Try exporting as standard H.264 MP4 or WebM."
        )
      );
    };

    video.onloadedmetadata = () => {
      if (finished) return;

      const duration =
        Number.isFinite(video.duration) && video.duration > 0
          ? video.duration
          : 30;

      // Scale down to max 720p while keeping aspect ratio & even dimensions
      const maxDim = 1280;
      const maxHeight = 720;
      let targetW = video.videoWidth || 1280;
      let targetH = video.videoHeight || 720;

      const scale = Math.min(1, maxDim / targetW, maxHeight / targetH);
      targetW = Math.max(2, Math.floor((targetW * scale) / 2) * 2);
      targetH = Math.max(2, Math.floor((targetH * scale) / 2) * 2);

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        finished = true;
        cleanup();
        reject(new Error("Canvas context unavailable for video compression."));
        return;
      }

      // Dynamic bitrate: reserve ~15% overhead + audio bitrate
      const targetBytes = maxBytes * 0.86;
      const audioBps = 96_000;
      const totalBps = (targetBytes * 8) / duration;
      const videoBps = Math.max(
        300_000,
        Math.min(2_400_000, Math.floor(totalBps - audioBps))
      );

      const canvasStream = canvas.captureStream(24);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

      // Attempt to preserve original audio track when captureStream is available
      const vidWithCapture = video as HTMLVideoElement & {
        captureStream?: () => MediaStream;
        mozCaptureStream?: () => MediaStream;
      };
      try {
        const srcStream =
          vidWithCapture.captureStream?.() ||
          vidWithCapture.mozCaptureStream?.();
        if (srcStream) {
          srcStream.getAudioTracks().forEach((t) => tracks.push(t));
        }
      } catch {
        // Proceed with video-only track if audio capture is restricted
      }

      const combinedStream = new MediaStream(tracks);
      const chunks: BlobPart[] = [];

      try {
        recorder = new MediaRecorder(combinedStream, {
          mimeType: codec.mimeType,
          videoBitsPerSecond: videoBps,
          audioBitsPerSecond: audioBps,
        });
      } catch {
        recorder = new MediaRecorder(combinedStream, {
          videoBitsPerSecond: videoBps,
        });
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (finished) return;
        finished = true;
        cleanup();

        const baseMime = codec.mimeType.split(";")[0];
        const blob = new Blob(chunks, { type: baseMime });

        if (blob.size === 0) {
          reject(new Error("Compressed video produced an empty file."));
          return;
        }
        if (blob.size > maxBytes) {
          reject(
            new Error(
              `Compressed clip is still ${(blob.size / (1024 * 1024)).toFixed(1)} MB (above the ${(maxBytes / (1024 * 1024)).toFixed(0)} MB limit). Try trimming the clip to a shorter highlight.`
            )
          );
          return;
        }

        const outFile = new File(
          [blob],
          replaceExtension(file.name, codec.ext),
          { type: baseMime, lastModified: Date.now() }
        );
        const savedPercent = Math.max(
          1,
          Math.round((1 - outFile.size / file.size) * 100)
        );
        options?.onProgress?.(100);
        resolve({
          file: outFile,
          originalSizeBytes: file.size,
          compressedSizeBytes: outFile.size,
          savedPercent,
          mimeType: baseMime,
        });
      };

      const drawFrame = () => {
        if (finished || video.ended) return;
        ctx.drawImage(video, 0, 0, targetW, targetH);
        if (duration > 0) {
          const pct = Math.min(99, Math.round((video.currentTime / duration) * 100));
          options?.onProgress?.(pct);
        }
        rafId = requestAnimationFrame(drawFrame);
      };

      video.onended = () => {
        if (recorder && recorder.state !== "inactive") {
          recorder.stop();
        }
      };

      // Keep natural 1.0x playback so captured audio stays in sync and undistorted
      video.playbackRate = 1.0;
      recorder.start(250);
      video
        .play()
        .then(() => {
          drawFrame();
        })
        .catch(() => {
          if (!finished) {
            finished = true;
            if (recorder && recorder.state !== "inactive") recorder.stop();
            cleanup();
            reject(
              new Error(
                "Browser blocked video playback needed for compression. Please try again."
              )
            );
          }
        });
    };
  });
}
