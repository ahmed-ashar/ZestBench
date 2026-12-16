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
import { canvasToBlob, createCanvas, downloadBlob, extFor, guessFormatFromFile, loadImageFromUrl, mimeFor, type ImageFormat } from "@/lib/image";
import { formatBytes } from "@/lib/utils";

type Source = { id: string; file: File; image: HTMLImageElement; url: string };
type Output = { blob: Blob; url: string; size: number; width: number; height: number; format: ImageFormat };
type OutFormat = "keep" | ImageFormat;

const MAX_FILES = 20;
const MAX_MB = 15;

function sourceFormat(file: File): ImageFormat {
  return guessFormatFromFile(file);
}

export function ImageCompressorTool() {
  const toast = useToast();
  const [sources, setSources] = useState<Source[]>([]);
  const [outputs, setOutputs] = useState<Record<string, Output>>({});
  const [processing, setProcessing] = useState(false);
  const [quality, setQuality] = useState(78);
  const [format, setFormat] = useState<OutFormat>("keep");
  const [maxWidth, setMaxWidth] = useState(0);
  const [zipping, setZipping] = useState(false);
  const urlsRef = useRef<string[]>([]);
  const outUrlsRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      outUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const addFiles = useCallback(
    async (files: File[]) => {
      const accepted = files.filter((file) => file.size <= MAX_MB * 1024 * 1024);
      const rejected = files.length - accepted.length;
      if (rejected > 0) toast(`${rejected} file${rejected > 1 ? "s" : ""} skipped — over ${MAX_MB} MB`);
      const room = MAX_FILES - sources.length;
      const chosen = accepted.slice(0, Math.max(0, room));
      if (chosen.length === 0) return;
      const next: Source[] = [];
      for (const file of chosen) {
        const url = URL.createObjectURL(file);
        urlsRef.current.push(url);
        try {
          const image = await loadImageFromUrl(url);
          next.push({ id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`, file, image, url });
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
    const outputUrl = outUrlsRef.current.get(id);
    if (outputUrl) {
      URL.revokeObjectURL(outputUrl);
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
      for (const item of sources) {
        if (cancelled) return;
        try {
          const targetFormat: ImageFormat = format === "keep" ? sourceFormat(item.file) : format;
          const scale = maxWidth > 0 && item.image.naturalWidth > maxWidth ? maxWidth / item.image.naturalWidth : 1;
          const width = Math.max(1, Math.round(item.image.naturalWidth * scale));
          const height = Math.max(1, Math.round(item.image.naturalHeight * scale));
          const canvas = createCanvas(width, height);
          const context = canvas.getContext("2d");
          if (!context) continue;
          if (targetFormat === "jpg") {
            context.fillStyle = "#ffffff";
            context.fillRect(0, 0, width, height);
          }
          context.imageSmoothingEnabled = true;
          context.imageSmoothingQuality = "high";
          context.drawImage(item.image, 0, 0, width, height);
          const blob = await canvasToBlob(canvas, mimeFor(targetFormat), quality / 100);
          const previous = outUrlsRef.current.get(item.id);
          if (previous) URL.revokeObjectURL(previous);
          const url = URL.createObjectURL(blob);
          outUrlsRef.current.set(item.id, url);
          next[item.id] = { blob, url, size: blob.size, width, height, format: targetFormat };
        } catch {
          // A single unreadable file should not stop the batch.
        }
      }
      if (!cancelled) {
        setOutputs(next);
        setProcessing(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [sources, quality, format, maxWidth]);

  const clearAll = () => {
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    urlsRef.current = [];
    outUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    outUrlsRef.current.clear();
    setSources([]);
    setOutputs({});
  };

  const outputList = sources.map((source) => ({ source, output: outputs[source.id] }));
  const originalTotal = sources.reduce((total, item) => total + item.file.size, 0);
  const outputTotal = outputList.reduce((total, item) => total + (item.output?.size ?? 0), 0);
  const saved = originalTotal > 0 ? Math.round((1 - outputTotal / originalTotal) * 100) : 0;

  const filename = (source: Source, out: Output) => {
    const base = source.file.name.replace(/\.[^.]+$/, "");
    return `${base}-compressed.${extFor(out.format)}`;
  };

  const downloadAll = async () => {
    if (outputList.length === 0 || zipping) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      for (const item of outputList) {
        if (item.output) zip.file(filename(item.source, item.output), item.output.blob);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      await downloadBlob(blob, "compressed-images.zip");
      toast("ZIP downloaded");
    } finally {
      setZipping(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title={sources.length ? `${sources.length} image${sources.length > 1 ? "s" : ""}` : "Batch compressor"}
          meta={sources.length ? `${formatBytes(originalTotal)} → ${formatBytes(outputTotal)} · ${saved >= 0 ? `${saved}% smaller` : `${Math.abs(saved)}% larger`}` : "Drop files to begin"}
          actions={
            sources.length ? (
              <>
                <button type="button" className="btn btn-sm" onClick={clearAll}>
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void downloadAll()} disabled={zipping || outputList.length === 0}>
                  <FileArchive className="h-3.5 w-3.5" /> {zipping ? "Zipping…" : "Download ZIP"}
                </button>
              </>
            ) : null
          }
          footer={<PreviewFooter>Original and compressed files stay in this tab.</PreviewFooter>}
        >
          {sources.length === 0 ? (
            <EmptyCanvas title="No images yet" hint="Add up to 20 JPG, PNG, WebP, AVIF, or HEIC files. The compressor tunes quality, not dimensions." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {outputList.map(({ source, output }) => {
                const itemSaved = output ? Math.round((1 - output.size / source.file.size) * 100) : 0;
                return (
                  <div key={source.id} className="overflow-hidden rounded-xl border border-line bg-panel">
                    <div className="grid grid-cols-2">
                      <div className="relative border-r border-line bg-panel-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={source.url} alt="" className="h-32 w-full object-cover" />
                        <span className="absolute left-2 top-2 rounded bg-black/55 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase tracking-wide text-white">Original</span>
                      </div>
                      <div className="relative checker">
                        {output ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={output.url} alt="" className="h-32 w-full object-cover" />
                        ) : (
                          <div className="flex h-32 items-center justify-center text-[10px] text-muted">Compressing…</div>
                        )}
                        <span className="absolute left-2 top-2 rounded bg-accent px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase tracking-wide text-accent-ink">New</span>
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-bold">{source.file.name}</p>
                          <p className="mt-0.5 font-mono text-[9px] text-muted">
                            {source.image.naturalWidth} × {source.image.naturalHeight}
                            {output ? ` → ${output.width} × ${output.height}` : ""}
                          </p>
                        </div>
                        <button type="button" className="icon-btn h-7 w-7 hover:!border-red-400 hover:!text-red-500" onClick={() => removeSource(source.id)} aria-label="Remove image">
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="text-[10px]">
                          <span className="text-muted">{formatBytes(source.file.size)}</span>
                          <span className="mx-1 text-line-strong">→</span>
                          <span className="font-bold">{output ? formatBytes(output.size) : "…"}</span>
                          {output ? (
                            <span className={`ml-1.5 rounded px-1 py-0.5 font-mono text-[8px] font-bold ${itemSaved >= 0 ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/10 text-amber-700"}`}>
                              {itemSaved >= 0 ? `-${itemSaved}%` : `+${Math.abs(itemSaved)}%`}
                            </span>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={!output}
                          onClick={() => output && void downloadBlob(output.blob, filename(source, output))}
                        >
                          <Download className="h-3 w-3" /> Save
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {sources.length > 0 ? (
            <div className="mt-4">
              <label className="uploader cursor-pointer !px-4 !py-4">
                <ImagePlus className="h-4 w-4" />
                <span className="text-[11px] font-bold">Add more images</span>
                <span className="text-[9.5px] text-muted">Up to {MAX_FILES} files · {MAX_MB} MB each</span>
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
            </div>
          ) : null}
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Smaller files, same dimensions.">
          <ControlSection title="Images">
            {sources.length === 0 ? (
              <ImageUploader onFiles={(files) => void addFiles(files)} multiple maxSizeMB={MAX_MB} hint={`JPG, PNG, WebP, AVIF, HEIC · up to ${MAX_MB} MB each`} />
            ) : (
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-line bg-panel-2 px-2 py-2">
                  <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">Files</p>
                  <p className="mt-1 font-mono text-[12px] font-bold">{sources.length}</p>
                </div>
                <div className="rounded-lg border border-line bg-panel-2 px-2 py-2">
                  <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">Before</p>
                  <p className="mt-1 font-mono text-[11px] font-bold">{formatBytes(originalTotal)}</p>
                </div>
                <div className="rounded-lg border border-line bg-panel-2 px-2 py-2">
                  <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">After</p>
                  <p className="mt-1 font-mono text-[11px] font-bold">{formatBytes(outputTotal)}</p>
                </div>
              </div>
            )}
          </ControlSection>

          <ControlSection title="Compression">
            <Slider label="Quality" value={quality} min={20} max={100} unit="%" onChange={setQuality} hint="Lower quality means much smaller files." />
            <SelectField
              label="Output format"
              value={format}
              onChange={(value) => setFormat(value as OutFormat)}
              options={[
                { value: "keep", label: "Keep original format" },
                { value: "webp", label: "WebP — best for the web" },
                { value: "jpg", label: "JPG — photos" },
                { value: "png", label: "PNG — lossless" },
              ]}
            />
            <SelectField
              label="Maximum width"
              value={String(maxWidth)}
              onChange={(value) => setMaxWidth(Number(value))}
              options={[
                { value: "0", label: "Original size" },
                { value: "1920", label: "1920 px" },
                { value: "1280", label: "1280 px" },
                { value: "800", label: "800 px" },
                { value: "400", label: "400 px" },
              ]}
            />
            <p className="text-[10.5px] leading-relaxed text-muted">
              Images are re-encoded locally with the canvas API. PNG stays lossless, so quality only affects JPG and WebP.
            </p>
            {processing ? (
              <div className="h-1.5 overflow-hidden rounded-full bg-line">
                <div className="h-full w-1/2 animate-pulse rounded-full bg-accent" />
              </div>
            ) : null}
          </ControlSection>

          <ControlSection title="Batch actions">
            <button type="button" className="btn btn-primary w-full" onClick={() => void downloadAll()} disabled={zipping || outputList.length === 0}>
              <FileArchive className="h-4 w-4" /> {zipping ? "Building ZIP…" : "Download all as ZIP"}
            </button>
            <button
              type="button"
              className="btn btn-sm w-full"
              onClick={() => {
                setQuality(78);
                setFormat("keep");
                setMaxWidth(0);
              }}
            >
              Reset settings
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
