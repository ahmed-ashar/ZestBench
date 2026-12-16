"use client";

import { ShieldAlert, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { CodeBlock, CopyButton } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";

const SAMPLE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfODQyOTFiIiwibmFtZSI6IkFsZXggUml2ZXJhIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzMwMDAwMDAwLCJleHAiOjE5MjQ5OTIwMDB9.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";

function decodeBase64Url(segment: string): string {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function formatUnix(value: unknown): string | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const date = new Date(value * 1000);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "medium",
  });
}

export function JwtDecoderTool() {
  const [token, setToken] = useState(SAMPLE_JWT);

  const decoded = useMemo(() => {
    const clean = token.trim().replace(/^Bearer\s+/i, "");
    if (!clean) return { ok: false as const, error: "Paste a JWT string above to inspect." };
    const parts = clean.split(".");
    if (parts.length < 2 || parts.length > 3) {
      return {
        ok: false as const,
        error: "Expected 3 dot-separated segments (header.payload.signature).",
      };
    }
    try {
      const header = JSON.parse(decodeBase64Url(parts[0])) as Record<string, unknown>;
      const payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
      const signature = parts[2] ?? "";
      const exp = typeof payload.exp === "number" ? payload.exp : null;
      const isExpired = exp !== null ? exp * 1000 < Date.now() : null;
      return {
        ok: true as const,
        header,
        payload,
        signature,
        isExpired,
        iatStr: formatUnix(payload.iat),
        expStr: formatUnix(payload.exp),
        nbfStr: formatUnix(payload.nbf),
      };
    } catch {
      return {
        ok: false as const,
        error: "Could not decode Base64URL header or JSON payload.",
      };
    }
  }, [token]);

  const headerJson = decoded.ok ? JSON.stringify(decoded.header, null, 2) : "";
  const payloadJson = decoded.ok ? JSON.stringify(decoded.payload, null, 2) : "";

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Encoded JWT"
            meta="Decoded strictly in browser memory — zero network requests"
            actions={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setToken(SAMPLE_JWT)}
                >
                  <Sparkles className="h-3.5 w-3.5" /> Sample JWT
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setToken("")}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              </div>
            }
            footer={
              <PreviewFooter>
                Strip “Bearer ” prefix automatically · Local-only inspection
              </PreviewFooter>
            }
          >
            <textarea
              value={token}
              onChange={(e) => setToken(e.target.value)}
              rows={4}
              spellCheck={false}
              aria-label="Encoded JWT token"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="input break-all font-mono text-[12px] leading-relaxed"
            />
            {!decoded.ok && token.trim() ? (
              <p className="mt-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-300">
                {decoded.error}
              </p>
            ) : null}
          </PreviewCard>

          <div className="grid gap-4 md:grid-cols-2">
            <PreviewCard
              title="Header (Algorithm & Type)"
              actions={headerJson ? <CopyButton text={headerJson} label="Copy" /> : null}
            >
              <CodeBlock
                code={headerJson || "// Waiting for valid JWT"}
                label="HEADER"
                language="json"
              />
            </PreviewCard>

            <PreviewCard
              title="Payload (Claims)"
              actions={payloadJson ? <CopyButton text={payloadJson} label="Copy" variant="primary" /> : null}
            >
              <CodeBlock
                code={payloadJson || "// Waiting for valid JWT"}
                label="PAYLOAD"
                language="json"
              />
            </PreviewCard>
          </div>
        </>
      }
      controls={
        <ControlCard title="Token summary" subtitle="Claims & expiry diagnostics">
          <ControlSection title="Status">
            {decoded.ok ? (
              <div className="space-y-3">
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold ${
                    decoded.isExpired === true
                      ? "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  }`}
                >
                  {decoded.isExpired === true ? (
                    <>
                      <ShieldAlert className="h-4 w-4 shrink-0" /> Token is expired
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      {decoded.isExpired === false ? "Token active (not expired)" : "No exp claim present"}
                    </>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <MiniStat label="Algorithm" value={String(decoded.header.alg ?? "—")} />
                  <MiniStat label="Type" value={String(decoded.header.typ ?? "—")} />
                </div>

                {decoded.iatStr ? <MiniStat label="Issued at (iat)" value={decoded.iatStr} /> : null}
                {decoded.nbfStr ? <MiniStat label="Not before (nbf)" value={decoded.nbfStr} /> : null}
                {decoded.expStr ? <MiniStat label="Expires at (exp)" value={decoded.expStr} /> : null}

                <div className="rounded-xl border border-line bg-panel-2 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                    Signature segment
                  </p>
                  <p className="mt-1 break-all font-mono text-[11px] text-ink">
                    {decoded.signature || "(unsigned)"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted">Paste a valid JWT to inspect claims and timestamps.</p>
            )}
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
