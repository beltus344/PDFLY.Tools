
"use client";

import { useEffect, useRef, useState } from "react";
import {
  Download,
  Image as ImageIcon,
  Loader2,
  ShieldCheck,
  UploadCloud,
  X,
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
  return `${(bytes / 1024).toFixed(2)} KB`;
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

/**
 * Finds the highest JPEG quality that stays within the target size.
 */
async function findBestQuality(
  canvas: HTMLCanvasElement,
  targetBytes: number
): Promise<Blob | null> {
  let low = MIN_QUALITY;
  let high = MAX_QUALITY;
  let bestBlob: Blob | null = null;

  // First check whether the minimum quality can meet the target.
  const minimumBlob = await createJPEGBlob(canvas, MIN_QUALITY);

  if (minimumBlob.size > targetBytes) {
    return null;
  }

  bestBlob = minimumBlob;

  // Binary search for the highest acceptable quality.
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

/**
 * Compresses the image by adjusting quality first,
 * then reducing dimensions if necessary.
 */
async function compressToTarget(
  file: File,
  targetKB: number
): Promise<ImageResult> {
  const bitmap = await createImageBitmap(file);

  try {
    const targetBytes = targetKB * 1024;

    let width = bitmap.width;
    let height = bitmap.height;

    if (
      width > MAX_OUTPUT_DIMENSION ||
      height > MAX_OUTPUT_DIMENSION
    ) {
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

      // JPEG does not support transparency.
      // Fill the background white before drawing.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, 0, 0, width, height);

      const blob = await findBestQuality(canvas, targetBytes);

      // Release canvas memory.
      canvas.width = 0;
      canvas.height = 0;

      if (blob && blob.size <= targetBytes) {
        return {
          blob,
          width,
          height,
        };
      }

      // If quality alone is insufficient, reduce dimensions.
      width = Math.max(1, Math.floor(width * 0.85));
      height = Math.max(1, Math.floor(height * 0.85));

      if (width === 1 && height === 1) {
        break;
      }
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
  const [outputUrl, setOutputUrl] = useState("");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);

  const [outputDimensions, setOutputDimensions] = useState("");
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (originalUrlRef.current) {
        URL.revokeObjectURL(originalUrlRef.current);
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
    setOutputDimensions("");
  };

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    setError("");
    clearOutput();

    const supportedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!supportedTypes.includes(selectedFile.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("Image size must be less than 20 MB.");
      event.target.value = "";
      return;
    }

    if (originalUrlRef.current) {
      URL.revokeObjectURL(originalUrlRef.current);
    }

    const preview = URL.createObjectURL(selectedFile);

    originalUrlRef.current = preview;

    setFile(selectedFile);
    setOriginalUrl(preview);

    event.target.value = "";
  };

  const handleCompress = async () => {
    if (!file) {
      setError("Please upload an image first.");
      return;
    }

    setError("");
    clearOutput();
    setIsCompressing(true);

    try {
      const result = await compressToTarget(file, targetKB);
      const preview = URL.createObjectURL(result.blob);

      outputUrlRef.current = preview;

      setOutputUrl(preview);
      setOutputBlob(result.blob);
      setOutputDimensions(
        `${result.width} × ${result.height} px`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Image compression failed."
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
    anchor.download = `${originalName}-${targetKB}kb.jpg`;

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
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Resize Image to {targetKB}KB
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Compress your image to {targetKB}KB or less.
            </p>
          </div>

          {file && (
            <button
              type="button"
              onClick={handleReset}
              disabled={isCompressing}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-rose-300 hover:text-rose-600 disabled:opacity-50"
            >
              <X size={14} />
              Remove image
            </button>
          )}
        </div>

        {!file ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex min-h-52 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 text-center transition hover:border-teal-400 hover:bg-teal-50/40"
          >
            <UploadCloud size={34} className="mb-3 text-teal-600" />

            <span className="text-sm font-bold text-slate-700">
              Select Image
            </span>

            <span className="mt-2 text-xs text-slate-500">
              JPG, PNG or WebP · Maximum 20 MB
            </span>
          </button>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="mb-3 text-sm font-semibold text-slate-700">
                Original Image
              </p>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={originalUrl}
                alt="Original uploaded image"
                className="mx-auto max-h-72 w-full rounded-lg object-contain"
              />

              <p className="mt-3 text-center text-xs text-slate-500">
                {formatFileSize(file.size)}
              </p>
            </div>

            <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-3">
              <p className="mb-3 text-sm font-semibold text-teal-700">
                Compressed Image
              </p>

              {outputUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={outputUrl}
                    alt="Compressed image preview"
                    className="mx-auto max-h-72 w-full rounded-lg object-contain"
                  />

                  <p className="mt-3 text-center text-xs font-semibold text-teal-700">
                    {formatFileSize(outputBlob?.size ?? 0)}
                    {" · "}
                    {outputDimensions}
                  </p>
                </>
              ) : (
                <div className="flex min-h-72 flex-col items-center justify-center text-slate-400">
                  <ImageIcon size={34} />
                  <p className="mt-2 text-xs">
                    Your compressed image will appear here.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-600"
          >
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleCompress}
            disabled={!file || isCompressing}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isCompressing ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Compressing...
              </>
            ) : (
              <>
                <ImageIcon size={17} />
                Compress to {targetKB}KB
              </>
            )}
          </button>

          {outputBlob && (
            <button
              type="button"
              onClick={handleDownload}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-5 py-3 text-sm font-bold text-teal-700 transition hover:bg-teal-100"
            >
              <Download size={17} />
              Download Image
            </button>
          )}
        </div>

        <div className="mt-5 flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <ShieldCheck size={15} className="text-teal-600" />
          Your image is processed locally in your browser.
        </div>
      </div>
    </section>
  );
}
