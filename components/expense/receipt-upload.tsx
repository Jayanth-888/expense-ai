"use client";

import { useCallback, useRef, useState } from "react";
import { Loader2, Upload, ImageIcon, X, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ParsedReceipt } from "@/lib/ocr/parse-receipt";

type Status = "idle" | "uploading" | "scanning" | "done" | "error";

interface ReceiptUploadProps {
  /** Called once OCR succeeds and fields were extracted. */
  onExtracted: (data: ParsedReceipt, receiptUrl: string) => void;
  /** Called when the receipt is uploaded but OCR found nothing / failed. */
  onOcrFailed: (receiptUrl: string) => void;
  /** Called when the user removes the receipt entirely. */
  onClear?: () => void;
  disabled?: boolean;
}

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];

export function ReceiptUpload({
  onExtracted,
  onOcrFailed,
  onClear,
  disabled,
}: ReceiptUploadProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File) => {
    setError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Please upload a JPG, PNG, WEBP, or HEIC image.");
      setStatus("error");
      return;
    }

    setPreview(URL.createObjectURL(file));
    setStatus("uploading");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        const body = await uploadRes.json().catch(() => ({}));
        throw new Error(body.error ?? "Upload failed");
      }

      const { url } = (await uploadRes.json()) as { url: string };
      setStatus("scanning");

      const ocrRes = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: url }),
      });

      // Even a non-2xx here shouldn't block the user — fall back to manual entry.
      const ocrBody = await ocrRes.json().catch(() => ({ success: false }));

      if (ocrBody.success) {
        setStatus("done");
        onExtracted(ocrBody.data as ParsedReceipt, url);
      } else {
        setStatus("done");
        onOcrFailed(url);
      }
    } catch (err) {
      console.error("[RECEIPT_UPLOAD_ERROR]", err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong uploading your receipt."
      );
      setStatus("error");
    }
  }, [onExtracted, onOcrFailed]);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      if (disabled) return;
      const file = e.dataTransfer.files?.[0];
      if (file) processFile(file);
    },
    [disabled, processFile]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const reset = () => {
    setStatus("idle");
    setPreview(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
    onClear?.();
  };

  if (preview && status !== "error") {
    return (
      <div className="relative rounded-lg border border-border p-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Receipt preview"
            className="h-16 w-16 rounded-md object-cover"
          />
          <div className="flex-1 text-sm">
            {status === "uploading" && (
              <span className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Uploading receipt…
              </span>
            )}
            {status === "scanning" && (
              <span className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Reading receipt…
              </span>
            )}
            {status === "done" && (
              <span className="text-muted-foreground">
                Receipt attached. Review the fields below.
              </span>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={reset}
            disabled={status === "uploading" || status === "scanning"}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors",
          isDragging ? "border-primary bg-primary/5" : "border-border",
          disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:border-primary/50"
        )}
      >
        {status === "error" ? (
          <TriangleAlert className="h-6 w-6 text-destructive" />
        ) : (
          <Upload className="h-6 w-6 text-muted-foreground" />
        )}
        <p className="text-sm font-medium">
          Drag and drop a receipt, or click to browse
        </p>
        <p className="text-xs text-muted-foreground">
          JPG, PNG, WEBP, or HEIC — up to 8MB
        </p>
        {error && (
          <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
            {error}
          </p>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          onChange={handleFileInput}
          disabled={disabled}
          className="hidden"
        />
      </div>
      {status === "error" && (
        <Button
          type="button"
          variant="link"
          size="sm"
          className="mt-1 h-auto p-0 text-xs"
          onClick={reset}
        >
          <ImageIcon className="mr-1 h-3 w-3" /> Try a different file
        </Button>
      )}
    </div>
  );
}