"use client";

import { Download, ShieldAlert, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Segmented, Slider, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  ImageUploader,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  SelectedFile,
  ToolLayout,
  useImageFile,
} from "@/components/tools/shared";
import { canvasToBlob, downloadBlob } from "@/lib/image";
import { formatBytes } from "@/lib/utils";

interface ExifInfo {
  hasExif: boolean;
  hasGps: boolean;
  tags: Array<{ label: string; value: string }>;
}

const TAG_NAMES: Record<number, string> = {
  0x010f: "Camera Make",
  0x0110: "Camera Model",
  0x0112: "Orientation",
  0x0131: "Software",
  0x0132: "Date Modified",
  0x013b: "Artist",
  0x8298: "Copyright",
};

function readAscii(view: DataView, offset: number, length: number): string {
  let out = "";
  const end = Math.min(view.byteLength, offset + length);
  for (let i = offset; i < end; i++) {
    const code = view.getUint8(i);
    if (code === 0) break;
    if (code >= 32 && code <= 126) out += String.fromCharCode(code);
  }
  return out.trim();
}

function parseJpegExif(buffer: ArrayBuffer): ExifInfo {
  const view = new DataView(buffer);
  const empty: ExifInfo = { hasExif: false, hasGps: false, tags: [] };
  if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) {
    return empty;
  }

  let offset = 2;
  while (offset + 4 < view.byteLength) {
    const marker = view.getUint16(offset, false);
    offset += 2;
    if (marker === 0xffe1) {
      // APP1 EXIF segment
      const segLen = view.getUint16(offset, false);
      const exifHeader = readAscii(view, offset + 2, 6);
      if (exifHeader === "Exif" && offset + 14 < view.byteLength) {
        const tiffStart = offset + 8;
        const byteOrder = view.getUint16(tiffStart, false);
        const little = byteOrder === 0x4949;
        if (!little && byteOrder !== 0x4d4d) return { hasExif: true, hasGps: false, tags: [] };
        const ifdOffset = view.getUint32(tiffStart + 4, little);
        const dirStart = tiffStart + ifdOffset;
        if (dirStart + 2 > view.byteLength) return { hasExif: true, hasGps: false, tags: [] };

        const count = view.getUint16(dirStart, little);
        const tags: Array<{ label: string; value: string }> = [];
        let hasGps = false;

        for (let i = 0; i < count; i++) {
          const entry = dirStart + 2 + i * 12;
          if (entry + 12 > view.byteLength) break;
          const tagId = view.getUint16(entry, little);
          const type = view.getUint16(entry + 2, little);
          const numValues = view.getUint32(entry + 4, little);

          if (tagId === 0x8825) {
            hasGps = true;
            tags.push({ label: "GPS Location IFD", value: "Present (embedded coordinates)" });
            continue;
          }

          const label = TAG_NAMES[tagId];
          if (!label) continue;

          if (type === 2) {
            // ASCII
            const valOffset = numValues <= 4 ? entry + 8 : tiffStart + view.getUint32(entry + 8, little);
            const str = readAscii(view, valOffset, numValues);
            if (str) tags.push({ label, value: str });
          } else if (type === 3 && numValues === 1) {
            const val = view.getUint16(entry + 8, little);
            tags.push({ label, value: String(val) });
          }
        }
        return { hasExif: true, hasGps, tags };
      }
      offset += segLen;
    } else if ((marker & 0xff00) !== 0xff00) {
      break;
    } else {
      if (marker === 0xffda || marker === 0xffd9) break;
      const len = view.getUint16(offset, false);
      offset += len;
    }
  }
  return empty;
}

type OutFormat = "jpeg" | "png" | "webp";

export function ImageExifTool() {
  const toast = useToast();
  const { file, image, load, reset } = useImageFile();
  const [exif, setExif] = useState<ExifInfo | null>(null);
  const [format, setFormat] = useState<OutFormat>("jpeg");
  const [quality, setQuality] = useState(92);
  const [cleanSize, setCleanSize] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setCleanSize(null);
    if (!file) {
      setExif(null);
      return;
    }
    let cancelled = false;
    file.arrayBuffer().then((buf) => {
      if (!cancelled) setExif(parseJpegExif(buf));
    });
    return () => {
      cancelled = true;
    };
  }, [file]);

  const handleStripAndDownload = async () => {
    if (!file || !image || busy) return;
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      if (format === "jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(image, 0, 0);
      const mime = format === "png" ? "image/png" : format === "webp" ? "image/webp" : "image/jpeg";
      const blob = await canvasToBlob(canvas, mime, quality / 100);
      setCleanSize(blob.size);
      const base = file.name.replace(/\.[^.]+$/, "");
      const ext = format === "jpeg" ? "jpg" : format;
      await downloadBlob(blob, `${base}-clean.${ext}`);
      toast("Stripped all EXIF & GPS metadata");
    } catch {
      toast("Could not strip metadata from this image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Image EXIF metadata inspector & privacy stripper"
          meta="Inspect camera/GPS tags locally and re-encode a 100% metadata-free photo"
          actions={
            file && image ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleStripAndDownload}
                className="btn btn-primary btn-sm"
              >
                <Download className="h-3.5 w-3.5" />
                {busy ? "Stripping…" : "Strip EXIF & Download"}
              </button>
            ) : null
          }
          footer={
            <PreviewFooter>
              Canvas re-encoding removes EXIF, GPS, IPTC & XMP tags locally · Zero uploads
            </PreviewFooter>
          }
        >
          {!file ? (
            <ImageUploader
              onFiles={load}
              title="Drop a JPEG, PNG, or WebP photo to inspect EXIF"
              hint="Camera model, timestamps & GPS tags stay 100% on your device"
            />
          ) : (
            <div className="space-y-4">
              <SelectedFile file={file} image={image} onReplace={load} onRemove={reset} />

              {exif ? (
                <div
                  className={
                    exif.hasExif
                      ? "flex items-center gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs font-bold text-amber-700 dark:text-amber-300"
                      : "flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                  }
                >
                  {exif.hasExif ? (
                    <>
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      {exif.hasGps
                        ? "EXIF & GPS location metadata detected! Click Strip EXIF to remove before sharing."
                        : "EXIF metadata block detected in this photo. Click Strip EXIF to export a clean copy."}
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      No JPEG EXIF APP1 block found. You can still re-encode a clean copy anytime.
                    </>
                  )}
                </div>
              ) : null}

              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b border-line bg-panel-2 text-[10px] uppercase text-muted">
                    <tr>
                      <th className="px-3 py-2">Property / EXIF Tag</th>
                      <th className="px-3 py-2">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    <tr>
                      <td className="px-3 py-2 font-bold text-muted">File Name</td>
                      <td className="px-3 py-2 text-ink">{file.name}</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-bold text-muted">MIME Type</td>
                      <td className="px-3 py-2 text-ink">{file.type || "unknown"}</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-bold text-muted">Dimensions</td>
                      <td className="px-3 py-2 text-ink">
                        {image ? `${image.naturalWidth} × ${image.naturalHeight} px` : "Loading…"}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-bold text-muted">Original Size</td>
                      <td className="px-3 py-2 text-ink">{formatBytes(file.size)}</td>
                    </tr>
                    {exif?.tags.map((t) => (
                      <tr key={t.label}>
                        <td className="px-3 py-2 font-bold text-accent">{t.label}</td>
                        <td className="px-3 py-2 text-ink">{t.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard title="Clean export settings" subtitle="Output format & compression">
          <ControlSection title="Clean image format">
            <Segmented<OutFormat>
              ariaLabel="Output image format"
              value={format}
              onChange={setFormat}
              options={[
                { value: "jpeg", label: "JPG" },
                { value: "png", label: "PNG" },
                { value: "webp", label: "WebP" },
              ]}
            />
            {format !== "png" ? (
              <Slider label="Quality" value={quality} min={50} max={100} unit="%" onChange={setQuality} />
            ) : null}
            <button
              type="button"
              disabled={!file || !image || busy}
              onClick={handleStripAndDownload}
              className="btn btn-primary w-full"
            >
              <Download className="h-4 w-4" />
              {busy ? "Cleaning…" : "Strip Metadata & Save"}
            </button>
          </ControlSection>

          <ControlSection title="File diagnostics">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Original" value={file ? formatBytes(file.size) : "—"} />
              <MiniStat label="Clean copy" value={cleanSize ? formatBytes(cleanSize) : "—"} />
              <MiniStat label="EXIF" value={exif ? (exif.hasExif ? "Found" : "None") : "—"} />
              <MiniStat label="GPS" value={exif ? (exif.hasGps ? "Present" : "None") : "—"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
