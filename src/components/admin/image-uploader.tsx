"use client";

import { useRef } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { useUploadThing } from "@/lib/uploadthing";

interface ImageUploaderProps {
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
  label: string;
}

/** Upload, remove and reorder a variant's images. The first image is the one shown on product cards. */
export function ImageUploader({ value, onChange, max = 8, label }: ImageUploaderProps) {
  const input = useRef<HTMLInputElement>(null);
  const { startUpload, isUploading } = useUploadThing("productImage", {
    onClientUploadComplete: (files) => {
      onChange([...value, ...files.map((file) => file.ufsUrl)].slice(0, max));
    },
    onUploadError: (error) => {
  toast.error(error.message || "Upload failed.");
},
  });

  function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    const current = value[index];
    const other = value[target];
    if (current === undefined || other === undefined) return;
    const next = [...value];
    next[index] = other;
    next[target] = current;
    onChange(next);
  }

  return (
    <div>
      <p className="mb-2 text-sm">{label}</p>
      <ul className="flex flex-wrap gap-3">
        {value.map((url, index) => (
          <li key={url} className="w-28">
            <div className="relative aspect-[4/5] bg-candle-surface">
              <Image src={url} alt={`${label} ${index + 1}`} fill sizes="112px" className="object-cover" />
              {index === 0 && <span className="absolute left-1 top-1 bg-candle-primary px-1.5 py-0.5 text-[0.625rem] text-candle-canvas">Main</span>}
            </div>
            <div className="mt-1 flex justify-between">
              <button type="button" aria-label="Move earlier" disabled={index === 0} onClick={() => move(index, -1)} className="inline-flex size-9 items-center justify-center hover:bg-candle-surface disabled:opacity-30">
                <ArrowLeft className="size-4" strokeWidth={1.5} />
              </button>
              <button type="button" aria-label="Remove image" onClick={() => onChange(value.filter((_, i) => i !== index))} className="inline-flex size-9 items-center justify-center hover:bg-candle-surface">
                <Trash2 className="size-4" strokeWidth={1.5} />
              </button>
              <button type="button" aria-label="Move later" disabled={index === value.length - 1} onClick={() => move(index, 1)} className="inline-flex size-9 items-center justify-center hover:bg-candle-surface disabled:opacity-30">
                <ArrowRight className="size-4" strokeWidth={1.5} />
              </button>
            </div>
          </li>
        ))}
        {value.length < max && (
          <li className="w-28">
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={isUploading}
              className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 border border-dashed border-candle-border text-sm text-candle-muted transition-colors hover:border-candle-primary hover:text-candle-primary disabled:opacity-60"
            >
              {isUploading ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Upload className="size-5" strokeWidth={1.5} aria-hidden="true" />}
              {isUploading ? "Uploading" : "Add images"}
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-label={`Upload ${label}`}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []).slice(0, max - value.length);
          event.target.value = "";
          if (files.length > 0) void startUpload(files);
        }}
      />
    </div>
  );
}
