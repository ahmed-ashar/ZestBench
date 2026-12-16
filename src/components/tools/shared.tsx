"use client";

import { FileImage, RefreshCw, Trash2, Upload } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { UploadZone } from "@/components/ui";
import { cn, formatBytes } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Image file hook                                                          */
/* -------------------------------------------------------------------------- */

export function useImageFile() {
  const [file, setFile] = useState<File | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) {
      setImage(null);
      setUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    let cancelled = false;
    const next = new Image();
    next.onload = () => {
      if (!cancelled) {
        setImage(next);
        setError("");
      }
    };
    next.onerror = () => {
      if (!cancelled) {
        setImage(null);
        setError("This file could not be decoded. Try a PNG, JPG, WebP, AVIF, or HEIC image.");
      }
    };
    next.src = objectUrl;
    return () => {
      cancelled = true;
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  const load = useCallback((files: File[]) => {
    setError("");
    setImage(null);
    setFile(files[0] ?? null);
  }, []);

  const reset = useCallback(() => {
    setFile(null);
    setImage(null);
    setUrl("");
    setError("");
  }, []);

  return { file, image, url, error, setError, load, reset };
}

/* -------------------------------------------------------------------------- */
/*  Layout                                                                   */
/* -------------------------------------------------------------------------- */

export function ToolLayout({
  preview,
  controls,
}: {
  preview: ReactNode;
  controls: ReactNode;
}) {
  return (
    <section className="mt-5 grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px]">
      <div className="min-w-0 space-y-4">{preview}</div>
      <aside className="min-w-0 space-y-4 lg:sticky lg:top-[5.25rem]">{controls}</aside>
    </section>
  );
}

export function PreviewCard({
  children,
  title = "Live preview",
  meta,
  actions,
  bodyClassName,
  footer,
  className,
}: {
  children: ReactNode;
  title?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  bodyClassName?: string;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-line bg-panel shadow-soft", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <p className="text-[12.5px] font-extrabold">{title}</p>
          {meta ? <p className="mt-0.5 text-[10.5px] text-muted">{meta}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <div className={cn("p-4 sm:p-5", bodyClassName)}>{children}</div>
      {footer ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-panel-2 px-4 py-2.5 text-[10.5px] text-muted">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

export function ControlCard({
  children,
  title = "Settings",
  subtitle,
  actions,
}: {
  children: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-panel shadow-soft">
      {title ? (
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div>
            <p className="text-[12.5px] font-extrabold">{title}</p>
            {subtitle ? <p className="mt-0.5 text-[10.5px] text-muted">{subtitle}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className="divide-y divide-line">{children}</div>
    </div>
  );
}

export function ControlSection({
  title,
  hint,
  action,
  children,
  className,
}: {
  title?: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-3 p-4", className)}>
      {title || action ? (
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted">{title}</h3>
            {hint ? <p className="mt-0.5 text-[10.5px] text-muted">{hint}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function PreviewFooter({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Private by design
      </span>
      <span className="truncate">{children}</span>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  File selection                                                           */
/* -------------------------------------------------------------------------- */

export function SelectedFile({
  file,
  image,
  onReplace,
  onRemove,
  accept = "image/*",
  compact = false,
}: {
  file: File;
  image: HTMLImageElement | null;
  onReplace: (files: File[]) => void;
  onRemove: () => void;
  accept?: string;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-panel-2 p-2.5">
      <span className="checker flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image.src} alt="" className="h-full w-full object-cover" />
        ) : (
          <FileImage className="h-4 w-4 text-muted" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11.5px] font-bold">{file.name}</p>
        <p className="mt-0.5 truncate font-mono text-[9.5px] text-muted">
          {image ? `${image.naturalWidth} × ${image.naturalHeight}` : "Loading…"} · {formatBytes(file.size)}
        </p>
      </div>
      {!compact ? (
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            className="icon-btn h-7 w-7"
            onClick={() => inputRef.current?.click()}
            aria-label="Replace image"
            title="Replace image"
          >
            <RefreshCw className="h-3 w-3" />
          </button>
          <button
            type="button"
            className="icon-btn h-7 w-7 hover:!border-red-400 hover:!text-red-500"
            onClick={onRemove}
            aria-label="Remove image"
            title="Remove image"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      ) : null}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          if (event.target.files?.length) onReplace(Array.from(event.target.files));
          event.target.value = "";
        }}
      />
    </div>
  );
}

export function ImageUploader({
  onFiles,
  hint = "PNG, JPG, WebP, AVIF, HEIC · up to 15 MB",
  title = "Drop an image here",
  multiple = false,
  compact = false,
  maxSizeMB = 15,
}: {
  onFiles: (files: File[]) => void;
  hint?: string;
  title?: string;
  multiple?: boolean;
  compact?: boolean;
  maxSizeMB?: number;
}) {
  return (
    <UploadZone
      onFiles={onFiles}
      multiple={multiple}
      maxSizeMB={maxSizeMB}
      title={title}
      hint={hint}
      compact={compact}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Canvas stage                                                             */
/* -------------------------------------------------------------------------- */

export function CanvasStage({
  children,
  className,
  minHeight = 320,
}: {
  children: ReactNode;
  className?: string;
  minHeight?: number;
}) {
  return (
    <div
      className={cn(
        "dot-grid relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-line bg-bg p-3 sm:p-5",
        className,
      )}
      style={{ minHeight }}
    >
      {children}
    </div>
  );
}

export function EmptyCanvas({
  title = "Your preview appears here",
  hint = "Upload an image to start editing.",
}: {
  title?: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-panel text-muted">
        <Upload className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-bold">{title}</p>
      <p className="mt-1 max-w-[32ch] text-[11px] leading-relaxed text-muted">{hint}</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Small chrome                                                             */
/* -------------------------------------------------------------------------- */

export function MiniStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-panel-2 px-2.5 py-1.5">
      <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-0.5 font-mono text-[11px] font-bold">{value}</p>
    </div>
  );
}

export function DownloadHint({ children }: { children: ReactNode }) {
  return <p className="text-[10.5px] leading-relaxed text-muted">{children}</p>;
}
