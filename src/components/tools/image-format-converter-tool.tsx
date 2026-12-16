"use client";

import { Download, FileArchive, ImagePlus, Trash2, X } from "lucide-react";
import JSZip from "jszip";
import { useCallback, useEffect, useRef, useState } from "react";
import { SelectField, Slider, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  EmptyCanvas,
  ImageUploader,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { canvasToBlob, createCanvas, downloadBlob, extFor, loadImageFromUrl, mimeFor, type ImageFormat } from "@/lib/image";
import { formatBytes } from "@/lib/utils";

type Source = { id: string; file: File; image: HTMLImageElement; url: string };
type Output = { blob: Blob; url: string; size: number; width: number; height: number };
const MAX_FILES = 20;
const MAX_MB = 15;

export function ImageFormatConverterTool() {
  const toast = useToast();
  const [sources, setSources] = useState<Source[]>([]);
  const [outputs, setOutputs] = useState<Record<string, Output>>({});
  const [format, setFormat] = useState<ImageFormat>("webp");
  const [quality, setQuality] = useState(90);
  const [processing, setProcessing] = useState(false);
  const [zipping, setZipping] = useState(false);
  const urlsRef = useRef<string[]>([]);
  const outUrlsRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      outUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const clearAll = () => {
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    urlsRef.current = [];
    outUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    outUrlsRef.current.clear();
    setSources([]);
    setOutputs({});
  };

  const addFiles = useCallback(
    async (files: File[]) => {
      const accepted = files.filter((file) => file.size <= MAX_MB * 1024 * 1024);
      if (accepted.length !== files.length) toast(`Files over ${MAX_MB} MB were skipped`);
      const room = Math.max(0, MAX_FILES - sources.length);
      const chosen = accepted.slice(0, room);
      const next: Source[] = [];
      for (const file of chosen) {
        const url = URL.createObjectURL(file);
        urlsRef.current.push(url);
        try {
          const image = await loadImageFromUrl(url);
          next.push({ id: `${file.name}-${Math.random().toString(36).slice(2, 7)}`, file, image, url });
        } catch {
          URL.revokeObjectURL(url);
          urlsRef.current = urlsRef.current.filter((item) => item !== url);
          toast(`${file.name} could not be decoded`);
        }
      }
      setSources((current) => [...current, ...next]);
    },
    [sources.length, toast],
  );

  const removeSource = (id: string) => {
    setSources((current) => {
      const target = current.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.url);
        urlsRef.current = urlsRef.current.filter((url) => url !== target.url);
      }
      return current.filter((item) => item.id !== id);
    });
    const previous = outUrlsRef.current.get(id);
    if (previous) {
      URL.revokeObjectURL(previous);
      outUrlsRef.current.delete(id);
    }
    setOutputs((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  useEffect(() => {
    if (sources.length === 0) {
      setOutputs({});
      return;
    }
    let cancelled = false;
    setProcessing(true);
    const timer = setTimeout(async () => {
      const next: Record<string, Output> = {};
      for (const source of sources) {
        if (cancelled) return;
        try {
          const canvas = createCanvas(source.image.naturalWidth, source.image.naturalHeight);
          const context = canvas.getContext("2d");
          if (!context) continue;
          if (format === "jpg") {
            context.fillStyle = "#ffffff";
            context.fillRect(0, 0, canvas.width, canvas.height);
          }
          context.drawImage(source.image, 0, 0);
          const blob = await canvasToBlob(canvas, mimeFor(format), quality / 100);
          const previous = outUrlsRef.current.get(source.id);
          if (previous) URL.revokeObjectURL(previous);
          const url = URL.createObjectURL(blob);
          outUrlsRef.current.set(source.id, url);
          next[source.id] = { blob, url, size: blob.size, width: canvas.width, height: canvas.height };
        } catch {
          // Skip unreadable source.
        }
      }
      if (!cancelled) {
        setOutputs(next);
        setProcessing(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [sources, format, quality]);

  const list = sources.map((source) => ({ source, output: outputs[source.id] }));
  const before = sources.reduce((total, source) => total + source.file.size, 0);
  const after = list.reduce((total, item) => total + (item.output?.size ?? 0), 0);

  const downloadAll = async () => {
    if (zipping) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      for (const item of list) {
        if (!item.output) continue;
        const base = item.source.file.name.replace(/\.[^.]+$/, "");
        zip.file(`${base}.${extFor(format)}`, item.output.blob);
      }
      await downloadBlob(await zip.generateAsync({ type: "blob" }), `converted-${format}.zip`);
      toast("ZIP downloaded");
    } finally {
      setZipping(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title={sources.length ? `${sources.length} converted file${sources.length > 1 ? "s" : ""}` : "Format converter"}
          meta={sources.length ? `${formatBytes(before)} → ${formatBytes(after)} · ${format.toUpperCase()}` : "Add images to convert"}
          actions={
            sources.length ? (
              <>
                <button type="button" className="btn btn-sm" onClick={clearAll}>
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void downloadAll()} disabled={zipping || list.length === 0}>
                  <FileArchive className="h-3.5 w-3.5" /> {zipping ? "Zipping…" : "Download ZIP"}
                </button>
              </>
            ) : null
          }
          footer={<PreviewFooter>PNG keeps transparency, JPG gets a white matte, WebP is usually smallest.</PreviewFooter>}
        >
          {sources.length === 0 ? (
            <EmptyCanvas title="No files yet" hint="Convert up to 20 images between PNG, JPG, and WebP without uploading them." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {list.map(({ source, output }) => (
                <div key={source.id} className="overflow-hidden rounded-xl border border-line bg-panel">
                  <div className="grid grid-cols-2">
                    <div className="relative border-r border-line bg-panel-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={source.url} alt="" className="h-32 w-full object-cover" />
                      <span className="absolute left-2 top-2 rounded bg-black/55 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase text-white">Before</span>
                    </div>
                    <div className="checker relative">
                      {output ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={output.url} alt="" className="h-32 w-full object-cover" />
                      ) : (
                        <div className="flex h-32 items-center justify-center text-[10px] text-muted">Converting…</div>
                      )}
                      <span className="absolute left-2 top-2 rounded bg-accent px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase text-accent-ink">{format}</span>
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold">{source.file.name}</p>
                        <p className="mt-0.5 font-mono text-[9px] text-muted">
                          {formatBytes(source.file.size)} → {output ? formatBytes(output.size) : "…"} · {source.image.naturalWidth} × {source.image.naturalHeight}
                        </p>
                      </div>
                      <button type="button" className="icon-btn h-7 w-7 hover:!border-red-400 hover:!text-red-500" onClick={() => removeSource(source.id)} aria-label="Remove">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={!output}
                        onClick={() => output && void downloadBlob(output.blob, `${source.file.name.replace(/\.[^.]+$/, "")}.${extFor(format)}`)}
                      >
                        <Download className="h-3 w-3" /> Save {format.toUpperCase()}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {sources.length > 0 ? (
            <label className="uploader mt-4 cursor-pointer !px-4 !py-4">
              <ImagePlus className="h-4 w-4" />
              <span className="text-[11px] font-bold">Add more files</span>
              <span className="text-[9.5px] text-muted">Up to {MAX_FILES} images</span>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  if (event.target.files?.length) void addFiles(Array.from(event.target.files));
                  event.target.value = "";
                }}
              />
            </label>
          ) : null}
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Choose the format once, convert the whole batch.">
          <ControlSection title="Images">
            {sources.length === 0 ? (
              <ImageUploader onFiles={(files) => void addFiles(files)} multiple maxSizeMB={MAX_MB} hint={`PNG, JPG, WebP, AVIF, HEIC · ${MAX_MB} MB each`} />
            ) : (
              <div className="rounded-xl border border-line bg-panel-2 p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold">{sources.length} files queued</span>
                  <span className="font-mono text-muted">{formatBytes(before)}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                  <div className={`h-full rounded-full bg-emerald-500 transition-all ${processing ? "w-1/2 animate-pulse" : "w-full"}`} />
                </div>
              </div>
            )}
          </ControlSection>

          <ControlSection title="Output">
            <SelectField
              label="Convert to"
              value={format}
              onChange={(value) => setFormat(value as ImageFormat)}
              options={[
                { value: "webp", label: "WebP" },
                { value: "png", label: "PNG — transparent" },
                { value: "jpg", label: "JPG — smallest photos" },
              ]}
            />
            <Slider label="Quality" value={quality} min={20} max={100} unit="%" onChange={setQuality} hint="Applies to JPG and WebP." />
            <p className="rounded-lg border border-line bg-panel-2 p-2.5 text-[10.5px] leading-relaxed text-muted">
              {format === "png"
                ? "PNG is lossless. Expect larger files, but transparency is preserved."
                : format === "jpg"
                  ? "JPG cannot store transparency, so transparent areas become white."
                  : "WebP supports transparency and usually produces the smallest file."}
            </p>
          </ControlSection>

          <ControlSection title="Batch">
            <button type="button" className="btn btn-primary w-full" onClick={() => void downloadAll()} disabled={zipping || list.length === 0}>
              <FileArchive className="h-4 w-4" /> {zipping ? "Building ZIP…" : `Download ${list.length || ""} as ZIP`}
            </button>
            <button type="button" className="btn btn-sm w-full" onClick={clearAll}>
              <Trash2 className="h-3.5 w-3.5" /> Clear all files
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
