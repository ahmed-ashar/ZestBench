"use client";

import {
  ArrowUpDown,
  CheckCircle2,
  Download,
  FileCode2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  Notice,
  Segmented,
  Tabs,
  Toggle,
  UploadZone,
  useToast,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadText, formatBytes } from "@/lib/utils";

type ModeTab = "base64" | "file" | "url" | "hash";
type Direction = "encode" | "decode";
type UrlScope = "component" | "uri";
type FileOutputFormat = "datauri" | "raw" | "img" | "css";

const SAMPLE_BASE64_TEXT =
  '{"app":"ZestBench","mode":"local-first","utf8":"Hello ⚡ مرحبا"}';
const SAMPLE_URL =
  "https://zestbench.vercel.app/tools?category=dev&q=base64+%26+hash&sort=popular#encoder";
const SAMPLE_HASH_TEXT = "ZestBench — fast local-first developer utilities";

function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function encodeUtf8Base64(input: string, urlSafe: boolean): string {
  const bytes = new TextEncoder().encode(input);
  let encoded = bytesToBase64(bytes);
  if (urlSafe) {
    encoded = encoded.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }
  return encoded;
}

function decodeUtf8Base64(input: string): string {
  const cleaned = input.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!cleaned) return "";
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
    throw new Error("Input contains invalid Base64 characters.");
  }
  const padded = cleaned + "=".repeat((4 - (cleaned.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

function bufferToHex(buffer: ArrayBuffer, uppercase: boolean): string {
  const hex = Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return uppercase ? hex.toUpperCase() : hex;
}

type ParsedUrlInfo = {
  protocol: string;
  host: string;
  pathname: string;
  hash: string;
  params: Array<{ key: string; value: string }>;
};

function inspectUrl(raw: string): ParsedUrlInfo | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const withProto = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
      ? trimmed
      : trimmed.startsWith("?")
        ? `https://example.com/${trimmed}`
        : trimmed.includes("=") && !trimmed.includes(" ") && !trimmed.includes("/")
          ? `https://example.com/?${trimmed}`
          : null;
    if (!withProto) return null;
    const parsed = new URL(withProto);
    const params: Array<{ key: string; value: string }> = [];
    parsed.searchParams.forEach((value, key) => {
      params.push({ key, value });
    });
    const isSyntheticHost = !/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed);
    return {
      protocol: isSyntheticHost ? "—" : parsed.protocol.replace(/:$/, ""),
      host: isSyntheticHost ? "—" : parsed.host,
      pathname: isSyntheticHost ? "—" : parsed.pathname,
      hash: parsed.hash || "—",
      params,
    };
  } catch {
    return null;
  }
}

export function Base64HashTool() {
  const toast = useToast();
  const [tab, setTab] = useState<ModeTab>("base64");

  // Base64 text state
  const [b64Direction, setB64Direction] = useState<Direction>("encode");
  const [b64UrlSafe, setB64UrlSafe] = useState(false);
  const [b64Input, setB64Input] = useState(SAMPLE_BASE64_TEXT);

  // File -> Base64 state
  const [fileMeta, setFileMeta] = useState<{
    name: string;
    type: string;
    size: number;
    dataUri: string;
    rawBase64: string;
  } | null>(null);
  const [fileFormat, setFileFormat] = useState<FileOutputFormat>("datauri");
  const [fileError, setFileError] = useState("");

  // URL state
  const [urlDirection, setUrlDirection] = useState<Direction>("encode");
  const [urlScope, setUrlScope] = useState<UrlScope>("component");
  const [urlInput, setUrlInput] = useState(SAMPLE_URL);

  // Hash state
  const [hashInput, setHashInput] = useState(SAMPLE_HASH_TEXT);
  const [hmacSecret, setHmacSecret] = useState("");
  const [uppercaseHex, setUppercaseHex] = useState(false);
  const [compareHash, setCompareHash] = useState("");
  const [hashes, setHashes] = useState<{
    sha1: string;
    sha256: string;
    sha384: string;
    sha512: string;
    hmac256: string;
    error: string;
  }>({
    sha1: "",
    sha256: "",
    sha384: "",
    sha512: "",
    hmac256: "",
    error: "",
  });

  // Base64 calculation
  const b64Result = useMemo(() => {
    if (!b64Input) return { ok: true as const, output: "" };
    try {
      const output =
        b64Direction === "encode"
          ? encodeUtf8Base64(b64Input, b64UrlSafe)
          : decodeUtf8Base64(b64Input);
      return { ok: true as const, output };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Could not process Base64 input.",
      };
    }
  }, [b64Direction, b64Input, b64UrlSafe]);

  // File -> Base64 formatted output
  const fileOutput = useMemo(() => {
    if (!fileMeta) return "";
    switch (fileFormat) {
      case "raw":
        return fileMeta.rawBase64;
      case "img":
        return `<img src="${fileMeta.dataUri}" alt="${fileMeta.name.replace(/"/g, "&quot;")}" />`;
      case "css":
        return `background-image: url("${fileMeta.dataUri}");`;
      default:
        return fileMeta.dataUri;
    }
  }, [fileFormat, fileMeta]);

  // URL calculation
  const urlResult = useMemo(() => {
    if (!urlInput) return { ok: true as const, output: "" };
    try {
      const output =
        urlDirection === "encode"
          ? urlScope === "component"
            ? encodeURIComponent(urlInput)
            : encodeURI(urlInput)
          : urlScope === "component"
            ? decodeURIComponent(urlInput.replace(/\+/g, " "))
            : decodeURI(urlInput);
      return { ok: true as const, output };
    } catch {
      return {
        ok: false as const,
        error: "Malformed percent-encoding sequence in URL input.",
      };
    }
  }, [urlDirection, urlInput, urlScope]);

  const urlInfo = useMemo(() => {
    const direct = inspectUrl(urlInput);
    if (direct) return direct;
    if (urlResult.ok && urlResult.output) return inspectUrl(urlResult.output);
    return null;
  }, [urlInput, urlResult]);

  // Web Crypto Hash calculation
  useEffect(() => {
    let cancelled = false;
    async function computeHashes() {
      if (typeof window === "undefined" || !window.crypto?.subtle) {
        if (!cancelled) {
          setHashes((prev) => ({
            ...prev,
            error: "Web Crypto API requires a secure browser context (HTTPS or localhost).",
          }));
        }
        return;
      }
      try {
        const data = new TextEncoder().encode(hashInput);
        const [d1, d256, d384, d512] = await Promise.all([
          window.crypto.subtle.digest("SHA-1", data),
          window.crypto.subtle.digest("SHA-256", data),
          window.crypto.subtle.digest("SHA-384", data),
          window.crypto.subtle.digest("SHA-512", data),
        ]);

        let hmac256 = "";
        if (hmacSecret.length > 0) {
          const key = await window.crypto.subtle.importKey(
            "raw",
            new TextEncoder().encode(hmacSecret),
            { name: "HMAC", hash: "SHA-256" },
            false,
            ["sign"],
          );
          const sig = await window.crypto.subtle.sign("HMAC", key, data);
          hmac256 = bufferToHex(sig, uppercaseHex);
        }

        if (!cancelled) {
          setHashes({
            sha1: bufferToHex(d1, uppercaseHex),
            sha256: bufferToHex(d256, uppercaseHex),
            sha384: bufferToHex(d384, uppercaseHex),
            sha512: bufferToHex(d512, uppercaseHex),
            hmac256,
            error: "",
          });
        }
      } catch (err) {
        if (!cancelled) {
          setHashes((prev) => ({
            ...prev,
            error: err instanceof Error ? err.message : "Failed to compute cryptographic digest.",
          }));
        }
      }
    }
    void computeHashes();
    return () => {
      cancelled = true;
    };
  }, [hashInput, hmacSecret, uppercaseHex]);

  const handleFileUpload = (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    setFileError("");
    const reader = new FileReader();
    reader.onload = () => {
      const dataUri = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = dataUri.indexOf(",");
      const rawBase64 = commaIdx >= 0 ? dataUri.slice(commaIdx + 1) : dataUri;
      setFileMeta({
        name: picked.name,
        type: picked.type || "application/octet-stream",
        size: picked.size,
        dataUri,
        rawBase64,
      });
      toast(`Encoded ${picked.name}`);
    };
    reader.onerror = () => {
      setFileError("Could not read this file in browser memory.");
    };
    reader.readAsDataURL(picked);
  };

  const hashRows = useMemo(
    () => [
      { id: "SHA-256", bits: "256-bit", value: hashes.sha256 },
      { id: "SHA-512", bits: "512-bit", value: hashes.sha512 },
      { id: "SHA-384", bits: "384-bit", value: hashes.sha384 },
      { id: "SHA-1", bits: "160-bit", value: hashes.sha1 },
      ...(hmacSecret ? [{ id: "HMAC-SHA256", bits: "Keyed", value: hashes.hmac256 }] : []),
    ],
    [hashes, hmacSecret],
  );

  const matchedHashName = useMemo(() => {
    const target = compareHash.trim().toLowerCase();
    if (!target) return null;
    const hit = hashRows.find((r) => r.value.toLowerCase() === target);
    return hit ? hit.id : false;
  }, [compareHash, hashRows]);

  const inputByteCount = useMemo(() => {
    const active = tab === "base64" ? b64Input : tab === "url" ? urlInput : hashInput;
    return new TextEncoder().encode(active).length;
  }, [b64Input, hashInput, tab, urlInput]);

  const outputCharCount =
    tab === "base64"
      ? b64Result.ok
        ? b64Result.output.length
        : 0
      : tab === "file"
        ? fileOutput.length
        : tab === "url"
          ? urlResult.ok
            ? urlResult.output.length
            : 0
          : hashes.sha256.length;

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Encoder & hash workbench"
            meta="UTF-8 Base64, File Data URIs, URL inspector, and Web Crypto SHA/HMAC"
            actions={
              tab === "base64" ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      if (b64Result.ok && b64Result.output) {
                        setB64Input(b64Result.output);
                        setB64Direction((d) => (d === "encode" ? "decode" : "encode"));
                      }
                    }}
                    disabled={!b64Result.ok || !b64Result.output}
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" /> Swap
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setB64Input("")}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear
                  </button>
                </div>
              ) : tab === "url" ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      if (urlResult.ok && urlResult.output) {
                        setUrlInput(urlResult.output);
                        setUrlDirection((d) => (d === "encode" ? "decode" : "encode"));
                      }
                    }}
                    disabled={!urlResult.ok || !urlResult.output}
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" /> Swap
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setUrlInput("")}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear
                  </button>
                </div>
              ) : tab === "hash" ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setHashInput("");
                    setHmacSecret("");
                    setCompareHash("");
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              ) : fileMeta ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setFileMeta(null);
                    setFileError("");
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove file
                </button>
              ) : null
            }
            footer={
              <PreviewFooter>
                100% browser-native Web Crypto & TextEncoder · Zero server uploads
              </PreviewFooter>
            }
          >
            <Tabs<ModeTab>
              value={tab}
              onChange={setTab}
              className="mb-4"
              tabs={[
                { value: "base64", label: "Base64 Text" },
                { value: "file", label: "File → Base64" },
                { value: "url", label: "URL & Query" },
                { value: "hash", label: "SHA & HMAC Hash" },
              ]}
            />

            {tab === "base64" ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="field-label">
                    {b64Direction === "encode" ? "Plain text (UTF-8)" : "Base64 / Base64URL string"}
                  </label>
                  <textarea
                    value={b64Input}
                    onChange={(e) => setB64Input(e.target.value)}
                    rows={5}
                    spellCheck={false}
                    placeholder={
                      b64Direction === "encode"
                        ? "Type or paste text to encode..."
                        : "Paste Base64 string to decode..."
                    }
                    className="input font-mono text-[12.5px] leading-relaxed"
                  />
                </div>

                {!b64Result.ok ? <Notice tone="error">{b64Result.error}</Notice> : null}

                <CodeBlock
                  code={b64Result.ok ? b64Result.output || "// Output will appear here" : "// Fix input to view output"}
                  label={
                    b64Direction === "encode"
                      ? b64UrlSafe
                        ? "BASE64URL ENCODED"
                        : "BASE64 ENCODED"
                      : "DECODED UTF-8 TEXT"
                  }
                  language="text"
                  maxHeight={260}
                />
              </div>
            ) : null}

            {tab === "file" ? (
              <div className="space-y-4">
                <UploadZone
                  onFiles={handleFileUpload}
                  accept="*/*"
                  maxSizeMB={10}
                  title="Drop any image or file to convert to Base64"
                  hint="PNG, SVG, JPG, WebP, fonts, JSON, PDF · up to 10 MB"
                  compact={Boolean(fileMeta)}
                />

                {fileError ? <Notice tone="error">{fileError}</Notice> : null}

                {fileMeta ? (
                  <>
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-panel-2 p-3">
                      {fileMeta.type.startsWith("image/") ? (
                        <span className="checker flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={fileMeta.dataUri}
                            alt={fileMeta.name}
                            className="h-full w-full object-contain"
                          />
                        </span>
                      ) : (
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-line bg-panel text-muted">
                          <FileCode2 className="h-5 w-5" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-ink">{fileMeta.name}</p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-muted">
                          {fileMeta.type} · {formatBytes(fileMeta.size)} → {formatBytes(fileMeta.rawBase64.length)} Base64
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CopyButton text={fileOutput} label="Copy" variant="primary" />
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            downloadText(fileOutput, `${fileMeta.name}.base64.txt`);
                            toast("Downloaded Base64 text file");
                          }}
                        >
                          <Download className="h-3.5 w-3.5" /> .txt
                        </button>
                      </div>
                    </div>

                    <CodeBlock
                      code={
                        fileOutput.length > 16000
                          ? `${fileOutput.slice(0, 16000)}\n\n... (${(fileOutput.length - 16000).toLocaleString()} more characters — Copy or Download for full output)`
                          : fileOutput
                      }
                      label={fileFormat.toUpperCase()}
                      language="text"
                      maxHeight={240}
                    />
                  </>
                ) : null}
              </div>
            ) : null}

            {tab === "url" ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="field-label">
                    {urlDirection === "encode" ? "Raw URL or text" : "Encoded URL or query string"}
                  </label>
                  <textarea
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    rows={4}
                    spellCheck={false}
                    placeholder="https://example.com/search?q=hello+world&page=2"
                    className="input break-all font-mono text-[12.5px] leading-relaxed"
                  />
                </div>

                {!urlResult.ok ? <Notice tone="error">{urlResult.error}</Notice> : null}

                <CodeBlock
                  code={urlResult.ok ? urlResult.output || "// Output will appear here" : "// Fix URL encoding error"}
                  label={
                    urlDirection === "encode"
                      ? urlScope === "component"
                        ? "encodeURIComponent"
                        : "encodeURI"
                      : urlScope === "component"
                        ? "decodeURIComponent"
                        : "decodeURI"
                  }
                  language="text"
                  maxHeight={200}
                />

                {urlInfo ? (
                  <div className="space-y-3 rounded-xl border border-line bg-panel-2 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted">
                        URL & Query Parameter Inspector
                      </p>
                      <span className="font-mono text-[10.5px] text-muted">
                        {urlInfo.params.length} param{urlInfo.params.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <MiniStat label="Protocol" value={urlInfo.protocol} />
                      <MiniStat label="Host" value={<span className="block truncate">{urlInfo.host}</span>} />
                      <MiniStat label="Path" value={<span className="block truncate">{urlInfo.pathname}</span>} />
                      <MiniStat label="Hash" value={<span className="block truncate">{urlInfo.hash}</span>} />
                    </div>
                    {urlInfo.params.length > 0 ? (
                      <div className="overflow-x-auto rounded-xl border border-line bg-panel">
                        <table className="w-full text-left font-mono text-xs">
                          <thead className="border-b border-line bg-panel-2 text-[10px] uppercase text-muted">
                            <tr>
                              <th className="px-3 py-2">Key</th>
                              <th className="px-3 py-2">Decoded Value</th>
                              <th className="px-3 py-2 text-right">Copy</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {urlInfo.params.map((item, idx) => (
                              <tr key={`${item.key}-${idx}`}>
                                <td className="px-3 py-2 font-bold text-accent">{item.key}</td>
                                <td className="break-all px-3 py-2 text-ink">{item.value || "—"}</td>
                                <td className="px-3 py-2 text-right">
                                  <CopyButton text={item.value} label="Copy" variant="ghost" className="!px-2 !py-1" />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-xs text-muted">No query parameters found in this URL.</p>
                    )}
                  </div>
                ) : null}
              </div>
            ) : null}

            {tab === "hash" ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="field-label">Input text to hash</label>
                  <textarea
                    value={hashInput}
                    onChange={(e) => setHashInput(e.target.value)}
                    rows={4}
                    spellCheck={false}
                    placeholder="Enter text, webhook payload, or API body..."
                    className="input font-mono text-[12.5px] leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="field-label">
                    <label htmlFor="hmac-secret">HMAC-SHA256 Secret Key (optional)</label>
                    <span className="field-hint">Generates keyed HMAC signature when filled</span>
                  </div>
                  <input
                    id="hmac-secret"
                    type="text"
                    value={hmacSecret}
                    onChange={(e) => setHmacSecret(e.target.value)}
                    spellCheck={false}
                    placeholder="e.g. whsec_test_secret_key"
                    className="input font-mono text-xs"
                  />
                </div>

                {hashes.error ? <Notice tone="error">{hashes.error}</Notice> : null}

                <div className="space-y-2.5">
                  {hashRows.map((row) => (
                    <div
                      key={row.id}
                      className="rounded-xl border border-line bg-panel-2 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-ink">{row.id}</span>
                          <span className="rounded bg-panel px-1.5 py-0.5 font-mono text-[10px] text-muted">
                            {row.bits}
                          </span>
                        </div>
                        <CopyButton
                          text={row.value}
                          label="Copy"
                          variant={row.id === "SHA-256" || row.id === "HMAC-SHA256" ? "primary" : "ghost"}
                          className="!px-2.5 !py-1"
                        />
                      </div>
                      <p className="mt-2 select-all break-all rounded-lg border border-line bg-panel px-2.5 py-2 font-mono text-[11.5px] text-ink">
                        {row.value || "Computing…"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Tool options"
          subtitle="Encoding & digest settings"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setB64Direction("encode");
                setB64UrlSafe(false);
                setB64Input(SAMPLE_BASE64_TEXT);
                setUrlDirection("encode");
                setUrlScope("component");
                setUrlInput(SAMPLE_URL);
                setHashInput(SAMPLE_HASH_TEXT);
                setHmacSecret("");
                setCompareHash("");
                setUppercaseHex(false);
                setFileMeta(null);
                setFileError("");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          {tab === "base64" ? (
            <ControlSection title="Base64 settings">
              <Segmented<Direction>
                ariaLabel="Base64 direction"
                value={b64Direction}
                onChange={setB64Direction}
                options={[
                  { value: "encode", label: "Encode" },
                  { value: "decode", label: "Decode" },
                ]}
              />
              {b64Direction === "encode" ? (
                <Toggle
                  label="URL-safe Base64"
                  hint="Replaces +/ with -_ and strips = padding (RFC 4648)"
                  checked={b64UrlSafe}
                  onChange={setB64UrlSafe}
                />
              ) : null}
              <button
                type="button"
                className="btn btn-sm w-full"
                onClick={() => {
                  setB64Direction("encode");
                  setB64Input(SAMPLE_BASE64_TEXT);
                }}
              >
                <Sparkles className="h-3.5 w-3.5" /> Load UTF-8 sample
              </button>
            </ControlSection>
          ) : null}

          {tab === "file" ? (
            <ControlSection title="Output format">
              <Segmented<FileOutputFormat>
                ariaLabel="File Base64 output format"
                value={fileFormat}
                onChange={setFileFormat}
                className="grid grid-cols-2"
                options={[
                  { value: "datauri", label: "Data URI" },
                  { value: "raw", label: "Raw Base64" },
                  { value: "img", label: "<img> Tag" },
                  { value: "css", label: "CSS url()" },
                ]}
              />
            </ControlSection>
          ) : null}

          {tab === "url" ? (
            <ControlSection title="URL settings">
              <Segmented<Direction>
                ariaLabel="URL direction"
                value={urlDirection}
                onChange={setUrlDirection}
                options={[
                  { value: "encode", label: "Encode" },
                  { value: "decode", label: "Decode" },
                ]}
              />
              <Segmented<UrlScope>
                ariaLabel="URL encoding scope"
                value={urlScope}
                onChange={setUrlScope}
                options={[
                  { value: "component", label: "Component" },
                  { value: "uri", label: "Full URI" },
                ]}
              />
              <button
                type="button"
                className="btn btn-sm w-full"
                onClick={() => {
                  setUrlDirection("encode");
                  setUrlInput(SAMPLE_URL);
                }}
              >
                <Sparkles className="h-3.5 w-3.5" /> Load sample URL
              </button>
            </ControlSection>
          ) : null}

          {tab === "hash" ? (
            <>
              <ControlSection title="Digest format">
                <Toggle
                  label="Uppercase hex"
                  hint="Format SHA and HMAC output in A–F uppercase"
                  checked={uppercaseHex}
                  onChange={setUppercaseHex}
                />
              </ControlSection>
              <ControlSection title="Verify expected hash">
                <input
                  type="text"
                  value={compareHash}
                  onChange={(e) => setCompareHash(e.target.value)}
                  spellCheck={false}
                  placeholder="Paste hash to verify match..."
                  className="input font-mono text-xs"
                />
                {matchedHashName ? (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Matches {matchedHashName}
                  </div>
                ) : matchedHashName === false ? (
                  <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-600 dark:text-red-300">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    Does not match any digest
                  </div>
                ) : null}
              </ControlSection>
            </>
          ) : null}

          <ControlSection title="Stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat
                label={tab === "file" ? "File size" : "Input bytes"}
                value={tab === "file" ? (fileMeta ? formatBytes(fileMeta.size) : "—") : `${inputByteCount} B`}
              />
              <MiniStat
                label="Output chars"
                value={outputCharCount ? outputCharCount.toLocaleString() : "0"}
              />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
