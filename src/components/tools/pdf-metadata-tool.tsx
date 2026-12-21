"use client";

import { Download, Eraser, Upload } from "lucide-react";
import { useState } from "react";
import { Notice, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadBlob } from "@/lib/image";
import { formatBytes } from "@/lib/utils";

interface PdfMetaFields {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
}

const EMPTY_META: PdfMetaFields = {
  title: "",
  author: "",
  subject: "",
  keywords: "",
  creator: "",
  producer: "",
};

export function PdfMetadataTool() {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [meta, setMeta] = useState<PdfMetaFields>(EMPTY_META);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleLoad = async (picked: File) => {
    setError("");
    setFile(picked);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const raw = new Uint8Array(await picked.arrayBuffer());
      const doc = await PDFDocument.load(raw, { ignoreEncryption: true });
      setBytes(raw);
      setPageCount(doc.getPageCount());
      setMeta({
        title: doc.getTitle() ?? "",
        author: doc.getAuthor() ?? "",
        subject: doc.getSubject() ?? "",
        keywords: doc.getKeywords() ?? "",
        creator: doc.getCreator() ?? "",
        producer: doc.getProducer() ?? "",
      });
      toast(`Loaded metadata from ${picked.name}`);
    } catch {
      setError("Could not load this PDF. Try an unencrypted PDF file.");
      setBytes(null);
      setPageCount(0);
    }
  };

  const wipeAll = () => {
    setMeta(EMPTY_META);
    toast("Cleared all metadata fields — click Save Clean PDF to export");
  };

  const handleSave = async () => {
    if (!bytes || busy) return;
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      doc.setTitle(meta.title);
      doc.setAuthor(meta.author);
      doc.setSubject(meta.subject);
      doc.setKeywords(
        meta.keywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
      );
      doc.setCreator(meta.creator);
      doc.setProducer(meta.producer);

      const outBytes = await doc.save();
      const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      const base = (file?.name || "document").replace(/\.pdf$/i, "");
      await downloadBlob(blob, `${base}-clean-meta.pdf`);
      toast("Downloaded updated PDF");
    } catch {
      toast("Failed to save updated PDF.");
    } finally {
      setBusy(false);
    }
  };

  const filledFields = Object.values(meta).filter((v) => v.trim().length > 0).length;

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="PDF metadata editor & privacy cleaner"
          meta="Inspect, edit, or wipe hidden Author, Creator, Producer, and Subject fields locally"
          actions={
            bytes ? (
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={wipeAll} className="btn btn-sm">
                  <Eraser className="h-3.5 w-3.5" /> Wipe all
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSave}
                  className="btn btn-primary btn-sm"
                >
                  <Download className="h-3.5 w-3.5" />
                  {busy ? "Saving…" : "Save Clean PDF"}
                </button>
              </div>
            ) : null
          }
          footer={
            <PreviewFooter>
              Edited locally with pdf-lib · Preserves original pages & fonts 100%
            </PreviewFooter>
          }
        >
          <label className="uploader mb-5 cursor-pointer !py-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-panel text-ink shadow-sm">
              <Upload className="h-5 w-5" />
            </span>
            <span className="space-y-1">
              <span className="block text-sm font-bold">
                {file ? file.name : "Drop or choose a PDF file"}
              </span>
              <span className="block text-[11px] text-muted">
                {file
                  ? `${pageCount} pages · ${formatBytes(file.size)}`
                  : "Inspect and wipe hidden document properties locally"}
              </span>
            </span>
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) void handleLoad(picked);
                e.target.value = "";
              }}
            />
          </label>

          {error ? (
            <Notice tone="error" className="mb-4">
              {error}
            </Notice>
          ) : null}

          <div className="grid gap-3.5 sm:grid-cols-2">
            {(
              [
                { key: "title", label: "Document Title", placeholder: "e.g. Q4 Product Report" },
                { key: "author", label: "Author", placeholder: "e.g. Leave blank for anonymity" },
                { key: "subject", label: "Subject", placeholder: "Short document summary" },
                { key: "keywords", label: "Keywords (comma-separated)", placeholder: "report, finance, 2026" },
                { key: "creator", label: "Creator App", placeholder: "e.g. Microsoft Word / Figma" },
                { key: "producer", label: "PDF Producer", placeholder: "e.g. Acrobat Distiller" },
              ] as const
            ).map((item) => (
              <div key={item.key} className="space-y-1.5">
                <label htmlFor={`pdf-meta-${item.key}`} className="field-label">
                  {item.label}
                </label>
                <input
                  id={`pdf-meta-${item.key}`}
                  type="text"
                  value={meta[item.key]}
                  onChange={(e) => setMeta((prev) => ({ ...prev, [item.key]: e.target.value }))}
                  placeholder={item.placeholder}
                  className="input text-xs"
                />
              </div>
            ))}
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard title="Privacy actions" subtitle="One-click metadata wipe & export">
          <ControlSection title="Actions">
            <button
              type="button"
              disabled={!bytes}
              onClick={wipeAll}
              className="btn btn-sm w-full"
            >
              <Eraser className="h-3.5 w-3.5" /> Wipe All Metadata Fields
            </button>
            <button
              type="button"
              disabled={!bytes || busy}
              onClick={handleSave}
              className="btn btn-primary w-full"
            >
              <Download className="h-4 w-4" />
              {busy ? "Rebuilding PDF…" : "Download Clean PDF"}
            </button>
          </ControlSection>

          <ControlSection title="PDF summary">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Pages" value={pageCount || "—"} />
              <MiniStat label="File size" value={file ? formatBytes(file.size) : "—"} />
              <MiniStat label="Active tags" value={`${filledFields}/6`} />
              <MiniStat label="Status" value={bytes ? "Loaded" : "Waiting"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
