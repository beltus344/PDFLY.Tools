"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Loader2,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";

interface TargetImageResizerWorkspaceProps {
  targetKB: number;
}

interface ImageResult {
  blob: Blob;
  width: number;
  height: number;
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_OUTPUT_DIMENSION = 10000;
const MIN_QUALITY = 0.08;
const MAX_QUALITY = 0.95;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function createJPEGBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Unable to compress this image."));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      quality
    );
  });
}

async function findBestQuality(
  canvas: HTMLCanvasElement,
  targetBytes: number
): Promise<Blob | null> {
  let low = MIN_QUALITY;
  let high = MAX_QUALITY;
  let bestBlob: Blob | null = null;

  const minimumBlob = await createJPEGBlob(canvas, MIN_QUALITY);
  if (minimumBlob.size > targetBytes) {
    return null;
  }

  bestBlob = minimumBlob;

  for (let attempt = 0; attempt < 9; attempt++) {
    const quality = (low + high) / 2;
    const blob = await createJPEGBlob(canvas, quality);

    if (blob.size <= targetBytes) {
      bestBlob = blob;
      low = quality;
    } else {
      high = quality;
    }
  }

  return bestBlob;
}

async function compressToTarget(
  file: File,
  targetKB: number
): Promise<ImageResult> {
  const bitmap = await createImageBitmap(file);

  try {
    const targetBytes = targetKB * 1024;
    let width = bitmap.width;
    let height = bitmap.height;

    if (width > MAX_OUTPUT_DIMENSION || height > MAX_OUTPUT_DIMENSION) {
      const scale = Math.min(
        MAX_OUTPUT_DIMENSION / width,
        MAX_OUTPUT_DIMENSION / height
      );
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    for (let attempt = 0; attempt < 30; attempt++) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Unable to process the image.");
      }

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, 0, 0, width, height);

      const blob = await findBestQuality(canvas, targetBytes);

      canvas.width = 0;
      canvas.height = 0;

      if (blob && blob.size <= targetBytes) {
        return { blob, width, height };
      }

      width = Math.max(1, Math.floor(width * 0.85));
      height = Math.max(1, Math.floor(height * 0.85));

      if (width === 1 && height === 1) break;
    }

    throw new Error(
      `Could not achieve the ${targetKB}KB target. Try another image.`
    );
  } finally {
    bitmap.close();
  }
}

export default function TargetImageResizerWorkspace({
  targetKB,
}: TargetImageResizerWorkspaceProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const originalUrlRef = useRef<string | null>(null);
  const outputUrlRef = useRef<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState("");
  const [originalDims, setOriginalDims] = useState("");
  const [outputUrl, setOutputUrl] = useState("");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputDimensions, setOutputDimensions] = useState("");
  const [activeTargetKB, setActiveTargetKB] = useState(String(targetKB));

  const [isDragging, setIsDragging] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    return () => {
      if (originalUrlRef.current) URL.revokeObjectURL(originalUrlRef.current);
      if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
    };
  }, []);

  const clearOutput = () => {
    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current);
      outputUrlRef.current = null;
    }
    setOutputUrl("");
    setOutputBlob(null);
    setOutputDimensions("");
    setSuccess("");
  };

  const loadFile = async (selectedFile: File) => {
    setError("");
    clearOutput();

    const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!supportedTypes.includes(selectedFile.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("Image size must be less than 20 MB.");
      return;
    }

    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(selectedFile);
      setOriginalDims(`${bitmap.width}×${bitmap.height}`);
    } catch {
      setOriginalDims("");
    } finally {
      bitmap?.close();
    }

    if (originalUrlRef.current) {
      URL.revokeObjectURL(originalUrlRef.current);
    }

    const preview = URL.createObjectURL(selectedFile);
    originalUrlRef.current = preview;
    setFile(selectedFile);
    setOriginalUrl(preview);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      await loadFile(selectedFile);
    }
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isCompressing) return;
    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadFile(selectedFile);
    }
  };

  const handleCompress = async () => {
    if (!file) {
      setError("Please upload an image first.");
      return;
    }

    const parsedTargetKB = Number(activeTargetKB);
    if (
      !Number.isFinite(parsedTargetKB) ||
      parsedTargetKB < 5 ||
      parsedTargetKB > 5000
    ) {
      setError("Target size must be between 5 KB and 5000 KB.");
      return;
    }

    setError("");
    clearOutput();
    setIsCompressing(true);

    try {
      const result = await compressToTarget(file, parsedTargetKB);
      const preview = URL.createObjectURL(result.blob);

      outputUrlRef.current = preview;
      setOutputUrl(preview);
      setOutputBlob(result.blob);
      setOutputDimensions(`${result.width}×${result.height}`);
      setSuccess(`Compressed to ${formatFileSize(result.blob.size)}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Image compression failed."
      );
    } finally {
      setIsCompressing(false);
    }
  };

  const handleDownload = () => {
    if (!outputBlob || !outputUrlRef.current || !file) return;

    const originalName = file.name.replace(/\.[^/.]+$/, "");
    const anchor = document.createElement("a");
    anchor.href = outputUrlRef.current;
    anchor.download = `${originalName}-${activeTargetKB}kb.jpg`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const handleReset = () => {
    if (originalUrlRef.current) {
      URL.revokeObjectURL(originalUrlRef.current);
      originalUrlRef.current = null;
    }
    clearOutput();
    setFile(null);
    setOriginalUrl("");
    setOriginalDims("");
    setActiveTargetKB(String(targetKB));
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Same 2-box grid as ImageResizerWorkspace */}
      <div className="grid grid-cols-1 gap-4 lg:min-h-[460px] lg:grid-cols-12">
        {/* LEFT BOX: Upload & Preview */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!isCompressing) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex min-h-[380px] flex-col overflow-hidden rounded-2xl border p-4 shadow-sm transition-colors lg:col-span-8 xl:col-span-9 ${
            isDragging
              ? "border-teal-400 bg-teal-50/40"
              : "border-slate-200 bg-white"
          }`}
        >
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {file ? file.name : `Upload Image (Target: ${activeTargetKB}KB)`}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `${formatFileSize(file.size)}${
                      originalDims ? ` · ${originalDims} px` : ""
                    }`
                  : "JPG, PNG or WebP · Maximum size 20 MB"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={handleReset}
                disabled={isCompressing}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Remove
              </button>
            )}
          </div>

          {/* Empty State */}
          {!file ? (
            <div
              onClick={() => inputRef.current?.click()}
              className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/30"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <UploadCloud size={26} />
              </div>

              <h3 className="text-sm font-bold text-slate-800">
                Click to upload or drag &amp; drop image
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Automatically compress your photo or signature to {activeTargetKB}KB
                or less
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose Image
              </button>
            </div>
          ) : (
            <div className="flex flex-1 overflow-hidden">
              {outputUrl && outputBlob ? (
                <div className="grid h-full w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Original */}
                  <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <div className="mb-2 flex shrink-0 items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">
                        Original {originalDims ? `(${originalDims})` : ""}
                      </span>
                      <span className="font-bold text-slate-700">
                        {formatFileSize(file.size)}
                      </span>
                    </div>
                    <div className="flex flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={originalUrl}
                        alt="Original uploaded image"
                        className="max-h-72 max-w-full object-contain"
                      />
                    </div>
                  </div>

                  {/* Compressed */}
                  <div className="flex flex-col overflow-hidden rounded-xl border border-teal-200 bg-teal-50/40 p-3">
                    <div className="mb-2 flex shrink-0 items-center justify-between text-xs">
                      <span className="font-semibold text-teal-700">
                        Compressed ({outputDimensions})
                      </span>
                      <span className="font-bold text-teal-700">
                        {formatFileSize(outputBlob.size)}
                      </span>
                    </div>
                    <div className="flex flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={outputUrl}
                        alt="Compressed image preview"
                        className="max-h-72 max-w-full object-contain"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={originalUrl}
                    alt="Original uploaded image"
                    className="max-h-80 max-w-full rounded-md object-contain shadow-sm"
                  />
                </div>
              )}
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your image is processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Controls & Action */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 xl:col-span-3">
          <div className="space-y-3">
            <h2 className="border-b border-slate-100 pb-2 text-base font-bold text-slate-800">
              Resize to {activeTargetKB}KB
            </h2>

            {/* Target Info Badge */}
            <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                Target File Size
              </p>
              <p className="mt-0.5 text-2xl font-extrabold text-slate-800">
                {activeTargetKB} KB
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Auto-optimized JPG output
              </p>
            </div>

            {/* Editable target size */}
            <div className="rounded-lg border border-teal-200/80 bg-teal-50/40 px-2.5 py-2">
              <label
                htmlFor="target-kb"
                className="mb-1 block text-[11px] font-semibold text-teal-800"
              >
                Target Size (KB)
              </label>
              <input
                id="target-kb"
                type="number"
                min="5"
                max="5000"
                value={activeTargetKB}
                onChange={(event) => {
                  setActiveTargetKB(event.target.value);
                  clearOutput();
                  setError("");
                }}
                disabled={isCompressing}
                className="w-full rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
              />
              <div className="mt-1.5 grid grid-cols-4 gap-1">
                {[20, 50, 100, 200].map((kb) => (
                  <button
                    key={kb}
                    type="button"
                    onClick={() => {
                      setActiveTargetKB(String(kb));
                      clearOutput();
                      setError("");
                    }}
                    disabled={isCompressing}
                    className={`rounded-md border py-0.5 text-[10px] font-semibold transition-colors disabled:opacity-40 ${
                      activeTargetKB === String(kb)
                        ? "border-teal-600 bg-teal-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700"
                    }`}
                  >
                    {kb}KB
                  </button>
                ))}
              </div>
            </div>

            {/* Compact 3-Column Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-2 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Original</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {file ? formatFileSize(file.size) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">New</p>
                <p className="text-[11px] font-bold text-teal-700">
                  {outputBlob ? formatFileSize(outputBlob.size) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Size (px)</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {outputDimensions || "—"}
                </p>
              </div>
            </div>

            {/* Alerts */}
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-[11px] text-rose-600"
              >
                {error}
              </p>
            )}

            {success && (
              <p
                role="status"
                className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 p-2 text-[11px] font-medium text-teal-700"
              >
                <CheckCircle2 size={14} className="shrink-0" />
                {success}
              </p>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="mt-4 space-y-1.5">
            <button
              type="button"
              onClick={handleCompress}
              disabled={!file || isCompressing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isCompressing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Compressing...
                </>
              ) : (
                <>
                  <ImageIcon size={16} />
                  Compress to {activeTargetKB}KB
                </>
              )}
            </button>

            {outputBlob && (
              <button
                type="button"
                onClick={handleDownload}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-700 transition-colors hover:bg-teal-100"
              >
                <Download size={15} />
                Download Image
              </button>
            )}

            {file && !outputBlob && (
              <button
                type="button"
                onClick={handleReset}
                disabled={isCompressing}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600 disabled:opacity-50"
              >
                Upload Another Image
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              JPG, PNG, WebP · Max 20 MB · Output JPG
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
