"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  UploadCloud,
  Download,
  ShieldCheck,
  Trash2,
  Loader2,
  CheckCircle2,
  ArrowDown,
} from "lucide-react";

type ImageFormat = "image/jpeg" | "image/webp" | "image/png";

interface ImageInfo {
  width: number;
  height: number;
  size: number;
  name: string;
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_PIXELS = 30_000_000;
const MIN_QUALITY = 0.08;
const MAX_QUALITY = 0.95;

const FORMATS: {
  value: ImageFormat;
  label: string;
  extension: string;
}[] = [
  { value: "image/webp", label: "WebP", extension: "webp" },
  { value: "image/jpeg", label: "JPG", extension: "jpg" },
  { value: "image/png", label: "PNG", extension: "png" },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getOutputName(name: string, format: ImageFormat) {
  const extension =
    FORMATS.find((item) => item.value === format)?.extension ?? "webp";
  return `${name.replace(/\.[^/.]+$/, "")}-compressed.${extension}`;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Unable to generate the compressed image."));
          return;
        }
        resolve(blob);
      },
      format,
      format === "image/png" ? undefined : quality
    );
  });
}

async function findBestQualityForTarget(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  targetBytes: number
): Promise<Blob | null> {
  const minBlob = await canvasToBlob(canvas, format, MIN_QUALITY);
  if (minBlob.size > targetBytes) return null;

  let low = MIN_QUALITY;
  let high = MAX_QUALITY;
  let bestBlob = minBlob;

  for (let i = 0; i < 8; i++) {
    const mid = (low + high) / 2;
    const blob = await canvasToBlob(canvas, format, mid);
    if (blob.size <= targetBytes) {
      bestBlob = blob;
      low = mid;
    } else {
      high = mid;
    }
  }

  return bestBlob;
}

export default function ImageCompressorWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const outputUrlRef = useRef<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputUrl, setOutputUrl] = useState("");

  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
  const [targetKB, setTargetKB] = useState("");
  const [outputDimensions, setOutputDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const [format, setFormat] = useState<ImageFormat>("image/webp");
  const [quality, setQuality] = useState(75);

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      if (outputUrlRef.current) {
        URL.revokeObjectURL(outputUrlRef.current);
      }
    };
  }, []);

  const clearOutput = () => {
    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current);
      outputUrlRef.current = null;
    }
    setOutputUrl("");
    setOutputBlob(null);
    setOutputDimensions(null);
    setSuccess("");
  };

  const loadImage = async (selectedFile: File) => {
    setError("");
    setSuccess("");
    clearOutput();

    if (!selectedFile.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!supportedTypes.includes(selectedFile.type)) {
      setError("Only JPG, PNG and WebP images are supported.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("Image size must be less than 20 MB.");
      return;
    }

    setIsLoading(true);
    let bitmap: ImageBitmap | null = null;

    try {
      bitmap = await createImageBitmap(selectedFile);
      const pixels = bitmap.width * bitmap.height;

      if (pixels > MAX_PIXELS) {
        throw new Error(
          "Image dimensions are too large. Maximum supported resolution is 30 megapixels."
        );
      }

      const url = URL.createObjectURL(selectedFile);
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }

      previewUrlRef.current = url;
      setPreviewUrl(url);
      setFile(selectedFile);
      setImageInfo({
        width: bitmap.width,
        height: bitmap.height,
        size: selectedFile.size,
        name: selectedFile.name,
      });
    } catch (err) {
      console.error("Image loading error:", err);
      setFile(null);
      setPreviewUrl("");
      setImageInfo(null);
      setError(
        err instanceof Error ? err.message : "Unable to load this image."
      );
    } finally {
      bitmap?.close();
      setIsLoading(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      await loadImage(selectedFile);
    }
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isLoading || isCompressing) return;

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadImage(selectedFile);
    }
  };

  const compressImage = async () => {
    if (!file || !imageInfo) {
      setError("Please upload an image first.");
      return;
    }

    const trimmedTarget = targetKB.trim();
    const parsedTargetKB = trimmedTarget ? Number(trimmedTarget) : null;
    if (
      parsedTargetKB !== null &&
      (!Number.isFinite(parsedTargetKB) ||
        parsedTargetKB < 5 ||
        parsedTargetKB > 5000)
    ) {
      setError("Target size must be between 5 KB and 5000 KB.");
      return;
    }

    const activeFormat: ImageFormat =
      parsedTargetKB !== null && format === "image/png" ? "image/jpeg" : format;
    if (parsedTargetKB !== null && format === "image/png") setFormat("image/jpeg");

    setError("");
    setSuccess("");
    clearOutput();
    setIsCompressing(true);

    let bitmap: ImageBitmap | null = null;

    try {
      bitmap = await createImageBitmap(file);
      let blob: Blob | null = null;
      let finalWidth = bitmap.width;
      let finalHeight = bitmap.height;

      if (parsedTargetKB !== null) {
        const targetBytes = parsedTargetKB * 1024;
        for (let attempt = 0; attempt < 25; attempt++) {
          const canvas = document.createElement("canvas");
          canvas.width = finalWidth;
          canvas.height = finalHeight;
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Unable to create image canvas.");
          context.imageSmoothingEnabled = true;
          context.imageSmoothingQuality = "high";
          if (activeFormat === "image/jpeg") {
            context.fillStyle = "#ffffff";
            context.fillRect(0, 0, finalWidth, finalHeight);
          }
          context.drawImage(bitmap, 0, 0, finalWidth, finalHeight);
          const candidate = await findBestQualityForTarget(
            canvas,
            activeFormat,
            targetBytes
          );
          canvas.width = 0;
          canvas.height = 0;
          if (candidate && candidate.size <= targetBytes) {
            blob = candidate;
            break;
          }
          finalWidth = Math.max(1, Math.floor(finalWidth * 0.85));
          finalHeight = Math.max(1, Math.floor(finalHeight * 0.85));
          if (finalWidth === 1 && finalHeight === 1) break;
        }
        if (!blob) {
          throw new Error(
            `Could not compress under ${parsedTargetKB} KB. Try a slightly higher target.`
          );
        }
      } else {
        const canvas = document.createElement("canvas");
        canvas.width = finalWidth;
        canvas.height = finalHeight;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Unable to create image canvas.");
        if (activeFormat === "image/jpeg") {
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, canvas.width, canvas.height);
        }
        context.drawImage(bitmap, 0, 0);
        blob = await canvasToBlob(canvas, activeFormat, quality / 100);
        canvas.width = 0;
        canvas.height = 0;
      }

      bitmap.close();
      bitmap = null;

      const url = URL.createObjectURL(blob);
      outputUrlRef.current = url;
      setOutputBlob(blob);
      setOutputUrl(url);
      setOutputDimensions({ width: finalWidth, height: finalHeight });

      const difference = file.size - blob.size;
      if (parsedTargetKB !== null) {
        setSuccess(
          `Compressed to ${formatFileSize(blob.size)} (target: ${parsedTargetKB} KB).`
        );
      } else if (difference > 0) {
        const reduction = Math.round((difference / file.size) * 100);
        setSuccess(`Compressed! File size reduced by ${reduction}%.`);
      } else if (difference < 0) {
        setSuccess(
          "Converted, though the output file is larger than the original."
        );
      } else {
        setSuccess("Image converted successfully.");
      }
    } catch (err) {
      console.error("Image compression error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to compress this image."
      );
    } finally {
      bitmap?.close();
      setIsCompressing(false);
    }
  };

  const downloadImage = () => {
    if (!outputBlob || !file) return;
    const url = outputUrlRef.current;
    if (!url) return;

    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = getOutputName(file.name, format);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const resetWorkspace = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    clearOutput();
    setFile(null);
    setPreviewUrl("");
    setImageInfo(null);
    setTargetKB("");
    setOutputDimensions(null);
    setError("");
    setSuccess("");
    setFormat("image/webp");
    setQuality(75);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const reductionPercentage =
    outputBlob && file
      ? Math.round(((file.size - outputBlob.size) / file.size) * 100)
      : null;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area & Image Preview / Side-by-Side Comparison */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!isLoading && !isCompressing) {
              setIsDragging(true);
            }
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex min-h-[420px] flex-col overflow-hidden rounded-2xl border p-4 shadow-sm transition-colors lg:col-span-8 lg:h-full xl:col-span-9 ${
            isDragging
              ? "border-teal-400 bg-teal-50/40"
              : "border-slate-200 bg-white"
          }`}
        >
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {file ? file.name : "Upload Image"}
              </h2>
              <p className="text-xs text-slate-500">
                {file && imageInfo
                  ? `${formatFileSize(file.size)} · ${imageInfo.width} × ${imageInfo.height} px`
                  : "JPG, PNG or WebP · Maximum size 20 MB"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isCompressing}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Remove
              </button>
            )}
          </div>

          {/* Empty Upload State */}
          {!file && !isLoading && (
            <div
              onClick={() => inputRef.current?.click()}
              className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/30"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <UploadCloud size={26} />
              </div>

              <h3 className="text-sm font-bold text-slate-800">
                Click to upload or drag & drop image
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Reduce image file size while keeping good visual quality
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose Image
              </button>
            </div>
          )}

          {/* Loading Spinner */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>Loading image...</p>
            </div>
          )}

          {/* Image Preview (Single OR Side-by-Side Comparison) */}
          {file && !isLoading && previewUrl && imageInfo && (
            <div className="flex flex-1 overflow-hidden">
              {outputUrl && outputBlob ? (
                <div className="grid h-full w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Original */}
                  <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <div className="mb-2 flex shrink-0 items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">
                        Original
                      </span>
                      <span className="font-bold text-slate-700">
                        {formatFileSize(file.size)}
                      </span>
                    </div>
                    <div className="flex flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element -- Uploaded previews use runtime object URLs. */}
                      <img
                        src={previewUrl}
                        alt="Original"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  </div>

                  {/* Compressed */}
                  <div className="flex flex-col overflow-hidden rounded-xl border border-teal-200 bg-teal-50/40 p-3">
                    <div className="mb-2 flex shrink-0 items-center justify-between text-xs">
                      <span className="font-semibold text-teal-700">
                        Compressed
                        {outputDimensions && (
                          <span className="ml-1 font-normal">
                            ({outputDimensions.width} Ã— {outputDimensions.height})
                          </span>
                        )}
                      </span>
                      <span className="font-bold text-teal-700">
                        {formatFileSize(outputBlob.size)}
                      </span>
                    </div>
                    <div className="flex flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element -- Compressed previews use runtime object URLs. */}
                      <img
                        src={outputUrl}
                        alt="Compressed"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                 {/* eslint-disable-next-line @next/next/no-img-element -- Uploaded previews use runtime object URLs. */}
                  <img
                    src={previewUrl}
                    alt="Original uploaded image"
                    className="max-h-full max-w-full rounded-md object-contain shadow-sm"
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

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2.5 text-base font-bold text-slate-800">
              Image Compressor
            </h1>

            {/* Output Format */}
            <div>
              <p className="mb-1 text-[11px] font-semibold text-slate-700">
                Output Format
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {FORMATS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setFormat(
                        targetKB.trim() && item.value === "image/png"
                          ? "image/jpeg"
                          : item.value
                      );
                      clearOutput();
                    }}
                    disabled={isCompressing}
                    className={`rounded-lg border py-1.5 text-xs font-semibold transition-colors ${
                      format === item.value
                        ? "border-teal-500 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Target Size (KB) */}
            <div className="rounded-lg border border-teal-200/80 bg-teal-50/40 px-2.5 py-2">
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="compress-target-kb" className="text-[11px] font-semibold text-teal-800">
                  Target Size (KB) <span className="font-normal text-slate-500">optional</span>
                </label>
                {targetKB.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setTargetKB("");
                      clearOutput();
                    }}
                    className="text-[10px] font-semibold text-slate-500 hover:text-rose-600"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                id="compress-target-kb"
                type="number"
                min="5"
                max="5000"
                value={targetKB}
                onChange={(event) => {
                  const value = event.target.value;
                  setTargetKB(value);
                  if (value.trim() && format === "image/png") setFormat("image/jpeg");
                  clearOutput();
                  setError("");
                }}
                disabled={!file || isCompressing}
                placeholder="e.g. 50 (leave empty for normal)"
                className="w-full rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
              />
              <div className="mt-1.5 grid grid-cols-3 gap-1">
                {[20, 50, 100].map((kb) => (
                  <button
                    key={kb}
                    type="button"
                    onClick={() => {
                      setTargetKB(String(kb));
                      if (format === "image/png") setFormat("image/jpeg");
                      clearOutput();
                      setError("");
                    }}
                    disabled={!file || isCompressing}
                    className={`rounded-md border py-0.5 text-[10px] font-semibold transition-colors disabled:opacity-40 ${
                      targetKB === String(kb)
                        ? "border-teal-600 bg-teal-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700"
                    }`}
                  >
                    {kb}KB
                  </button>
                ))}
              </div>
            </div>

            {/* Quality Slider */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-700">
                  Image Quality {targetKB.trim() && <span className="font-normal text-teal-700">(Auto)</span>}
                </label>
                <span className="text-xs font-bold text-teal-700">
                  {targetKB.trim() ? "Auto" : `${quality}%`}
                </span>
              </div>

              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={quality}
                onChange={(event) => {
                  setQuality(Number(event.target.value));
                  clearOutput();
                }}
                disabled={format === "image/png" || Boolean(targetKB.trim()) || isCompressing}
                className="w-full cursor-pointer accent-teal-600 disabled:cursor-not-allowed disabled:opacity-40"
              />

              <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                <span>Smaller file</span>
                <span>Higher quality</span>
              </div>

              {format === "image/png" && (
                <p className="mt-1.5 text-[10px] leading-tight text-slate-500">
                  PNG is lossless — quality slider doesn&apos;t apply.
                </p>
              )}
            </div>

            {/* Compact 3-Column Result Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-2 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Original</p>
                <p className="text-xs font-bold text-slate-800">
                  {file ? formatFileSize(file.size) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Output</p>
                <p className="text-xs font-bold text-slate-800">
                  {outputBlob ? (
                    <>
                      {formatFileSize(outputBlob.size)}
                      {outputDimensions && (
                        <span className="block text-[10px] font-medium text-slate-500">
                          {outputDimensions.width} Ã— {outputDimensions.height} px
                        </span>
                      )}
                    </>
                  ) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Saved</p>
                <p className="text-xs font-bold text-teal-700">
                  {reductionPercentage !== null
                    ? `${reductionPercentage > 0 ? "-" : "+"}${Math.abs(
                        reductionPercentage
                      )}%`
                    : "—"}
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
                className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 p-2 text-[11px] text-teal-700"
              >
                <CheckCircle2 size={14} className="shrink-0" />
                {success}
              </p>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={compressImage}
              disabled={!file || isLoading || isCompressing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isCompressing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Compressing...
                </>
              ) : (
                <>
                  <ArrowDown size={16} />
                  {targetKB.trim() ? `Compress to ${targetKB}KB` : "Compress Image"}
                </>
              )}
            </button>

            {outputBlob && (
              <button
                type="button"
                onClick={downloadImage}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-700 transition-colors hover:bg-teal-100"
              >
                <Download size={15} />
                Download Image
              </button>
            )}

            {file && !outputBlob && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isCompressing || isLoading}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600 disabled:opacity-50"
              >
                Upload Another Image
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              JPG, PNG, WebP · Max 20 MB · 30 MP
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
