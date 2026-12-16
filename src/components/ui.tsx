"use client";

import {
  AlertCircle,
  Check,
  ChevronDown,
  Copy,
  Download,
  ImagePlus,
  Loader2,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { cn, copyText } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Layout helpers                                                            */
/* -------------------------------------------------------------------------- */

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label?: ReactNode;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <div className="field-label">
          <label htmlFor={htmlFor}>{label}</label>
          {hint ? <span className="field-hint">{hint}</span> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}

export function PanelHeading({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h3 className="text-sm font-extrabold tracking-tight">{title}</h3>
        {description ? <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin", className)} aria-hidden="true" />;
}

/* -------------------------------------------------------------------------- */
/*  Slider                                                                    */
/* -------------------------------------------------------------------------- */

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  hint,
  compact = false,
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  hint?: string;
  compact?: boolean;
}) {
  const id = useId();
  const safe = Number.isFinite(value) ? value : min;
  const percent = Math.max(0, Math.min(100, ((safe - min) / (max - min || 1)) * 100));
  return (
    <div className={compact ? "space-y-1" : "space-y-2"}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[12px] font-semibold text-ink">
          {label}
        </label>
        <span className="rounded-md border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[10.5px] text-muted">
          {safe}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={safe}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{
          background: `linear-gradient(to right, var(--accent) ${percent}%, var(--line) ${percent}%)`,
        }}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={safe}
        aria-label={typeof label === "string" ? label : undefined}
        title={hint}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Number input                                                              */
/* -------------------------------------------------------------------------- */

export function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
  className,
}: {
  label?: ReactNode;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <label htmlFor={id} className="field-label">
          {label}
        </label>
      ) : null}
      <div className="relative">
        <input
          id={id}
          type="number"
          className="input pr-9 font-mono text-[13px]"
          value={Number.isFinite(value) ? value : ""}
          min={min}
          max={max}
          step={step}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isFinite(next)) onChange(next);
          }}
        />
        {unit ? (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] text-muted">
            {unit}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Segmented control                                                         */
/* -------------------------------------------------------------------------- */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  ariaLabel,
}: {
  options: Array<{ value: T; label: ReactNode; title?: string }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div className={cn("seg", className)} role="group" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="seg-item"
          data-active={option.value === value}
          onClick={() => onChange(option.value)}
          title={option.title}
          aria-pressed={option.value === value}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Select                                                                    */
/* -------------------------------------------------------------------------- */

export function SelectField({
  label,
  value,
  onChange,
  options,
  className,
  hint,
}: {
  label?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  className?: string;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <div className="field-label">
          <label htmlFor={id}>{label}</label>
          {hint ? <span className="field-hint">{hint}</span> : null}
        </div>
      ) : null}
      <select
        id={id}
        className="select"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Color                                                                     */
/* -------------------------------------------------------------------------- */

export function ColorField({
  label,
  value,
  onChange,
  hint,
  className,
}: {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  hint?: ReactNode;
  className?: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const commit = (next: string) => {
    let normalized = next.trim();
    if (!normalized.startsWith("#")) normalized = `#${normalized}`;
    if (/^#[0-9a-fA-F]{6}$/.test(normalized) || /^#[0-9a-fA-F]{3}$/.test(normalized)) {
      onChange(normalized.toLowerCase());
    } else {
      setDraft(value);
    }
  };

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="field-label">
        <label htmlFor={id}>{label}</label>
        {hint ? <span className="field-hint">{hint}</span> : null}
      </div>
      <div className="flex items-center gap-2">
        <label
          className="relative h-9 w-10 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-line-strong"
          style={{ background: value }}
          title="Pick a color"
        >
          <input
            id={id}
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000"}
            onChange={(event) => onChange(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
        <input
          type="text"
          className="input font-mono text-[12px] uppercase"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            const candidate = event.target.value.startsWith("#")
              ? event.target.value
              : `#${event.target.value}`;
            if (/^#[0-9a-fA-F]{6}$/.test(candidate) || /^#[0-9a-fA-F]{3}$/.test(candidate)) {
              onChange(candidate.toLowerCase());
            }
          }}
          onBlur={() => commit(draft)}
          spellCheck={false}
          aria-label="Hex color value"
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Toggle                                                                    */
/* -------------------------------------------------------------------------- */

export function Toggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3">
      <span>
        <span className="block text-[12px] font-semibold text-ink">{label}</span>
        {hint ? <span className="mt-0.5 block text-[11px] text-muted">{hint}</span> : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full border transition-colors",
          checked ? "border-accent bg-accent" : "border-line-strong bg-panel-2",
        )}
      >
        <span
          className={cn(
            "absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-white shadow-sm transition-all",
            checked ? "left-[22px]" : "left-[3px]",
          )}
        />
      </button>
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/*  Copy / download                                                           */
/* -------------------------------------------------------------------------- */

export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  className,
  variant = "default",
  onCopied,
}: {
  text: string | (() => string);
  label?: string;
  copiedLabel?: string;
  className?: string;
  variant?: "default" | "primary" | "ghost" | "accent";
  onCopied?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const handleCopy = async () => {
    const value = typeof text === "function" ? text() : text;
    const ok = await copyText(value);
    if (!ok) return;
    setCopied(true);
    onCopied?.();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        "btn btn-sm",
        variant === "primary" && "btn-primary",
        variant === "accent" && "btn-accent",
        variant === "ghost" && "btn-ghost",
        className,
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}

export function DownloadButton({
  onClick,
  label = "Download",
  className,
  disabled,
  variant = "primary",
  icon: Icon = Download,
}: {
  onClick: () => void | Promise<void>;
  label?: string;
  className?: string;
  disabled?: boolean;
  variant?: "default" | "primary" | "ghost" | "accent";
  icon?: LucideIcon;
}) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onClick();
    } finally {
      setTimeout(() => setBusy(false), 250);
    }
  };
  return (
    <button
      type="button"
      onClick={run}
      disabled={disabled || busy}
      className={cn(
        "btn",
        variant === "primary" && "btn-primary",
        variant === "accent" && "btn-accent",
        variant === "ghost" && "btn-ghost",
        className,
      )}
    >
      {busy ? <Spinner /> : <Icon className="h-4 w-4" />}
      <span>{label}</span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Code block                                                                */
/* -------------------------------------------------------------------------- */

export function CodeBlock({
  code,
  label = "Output",
  language = "css",
  className,
  maxHeight,
}: {
  code: string;
  label?: string;
  language?: string;
  className?: string;
  maxHeight?: number;
}) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-line", className)}>
      <div className="flex items-center justify-between gap-2 border-b border-line bg-panel-2 px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="flex gap-1">
            <span className="h-2 w-2 rounded-full bg-orange/70" />
            <span className="h-2 w-2 rounded-full bg-lime" />
            <span className="h-2 w-2 rounded-full bg-emerald-400/70" />
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{label}</span>
        </div>
        <CopyButton text={code} label="Copy" variant="ghost" className="!px-2 !py-1" />
      </div>
      <pre className="code-block !rounded-none" style={maxHeight ? { maxHeight } : undefined}>
        <code data-language={language}>{code}</code>
      </pre>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Upload zone                                                               */
/* -------------------------------------------------------------------------- */

export function UploadZone({
  onFiles,
  accept = "image/*",
  multiple = false,
  maxSizeMB = 15,
  title = "Drop an image here",
  hint = "PNG, JPG, WebP, AVIF, HEIC · up to 15 MB",
  compact = false,
  disabled = false,
}: {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  title?: string;
  hint?: string;
  compact?: boolean;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = useCallback(
    (list: FileList | null) => {
      if (!list || list.length === 0) return;
      setError(null);
      const files = Array.from(list);
      const tooLarge = files.find((file) => file.size > maxSizeMB * 1024 * 1024);
      if (tooLarge) {
        setError(`${tooLarge.name} is larger than ${maxSizeMB} MB.`);
        return;
      }
      onFiles(multiple ? files : files.slice(0, 1));
    },
    [maxSizeMB, multiple, onFiles],
  );

  return (
    <div className="space-y-2">
      <div
        className={cn("uploader", compact && "!px-4 !py-6")}
        data-drag={dragging}
        role="button"
        tabIndex={0}
        aria-label={title}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled) handleFiles(event.dataTransfer.files);
        }}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-panel text-ink shadow-sm">
          {compact ? <ImagePlus className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
        </span>
        <span className="space-y-1">
          <span className="block text-sm font-bold">{title}</span>
          <span className="block text-[11px] font-medium text-muted">{hint}</span>
        </span>
        {!compact ? (
          <span className="chip mt-1">
            <ImagePlus className="h-3 w-3" /> Choose file{multiple ? "s" : ""}
          </span>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>
      {error ? (
        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-red-500">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Alert                                                                     */
/* -------------------------------------------------------------------------- */

export function Notice({
  children,
  tone = "info",
  className,
  onClose,
}: {
  children: ReactNode;
  tone?: "info" | "error" | "success";
  className?: string;
  onClose?: () => void;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2 text-[11.5px] font-medium",
        tone === "error" && "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300",
        tone === "success" &&
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
        tone === "info" && "border-line bg-panel-2 text-muted",
        className,
      )}
      role="status"
    >
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span className="flex-1">{children}</span>
      {onClose ? (
        <button type="button" onClick={onClose} aria-label="Dismiss">
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Toast context                                                             */
/* -------------------------------------------------------------------------- */

const ToastContext = createContext<(message: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((next: string) => {
    setMessage(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 1800);
  }, []);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {message ? (
        <div className="toast" role="status">
          {message}
        </div>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

/* -------------------------------------------------------------------------- */
/*  Tabs                                                                      */
/* -------------------------------------------------------------------------- */

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: Array<{ value: T; label: ReactNode; count?: number }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("no-scrollbar flex gap-1 overflow-x-auto border-b border-line", className)} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={tab.value === value}
          onClick={() => onChange(tab.value)}
          className={cn(
            "relative whitespace-nowrap px-3 py-2.5 text-[12px] font-bold capitalize transition-colors",
            tab.value === value ? "text-ink" : "text-muted hover:text-ink",
          )}
        >
          {tab.label}
          {typeof tab.count === "number" ? (
            <span className="ml-1.5 rounded bg-panel-2 px-1 py-0.5 font-mono text-[9px] text-muted">
              {tab.count}
            </span>
          ) : null}
          {tab.value === value ? (
            <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-ink" />
          ) : null}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Misc                                                                      */
/* -------------------------------------------------------------------------- */

export function FAQ({
  items,
  className,
}: {
  items: Array<{ q: string; a: string }>;
  className?: string;
}) {
  return (
    <div className={cn("divide-y divide-line overflow-hidden rounded-2xl border border-line bg-panel", className)}>
      {items.map((item, index) => (
        <details key={item.q} className="group px-5 py-4" open={index === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold marker:hidden">
            {item.q}
            <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-2.5 max-w-3xl text-[13px] leading-relaxed text-muted">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
