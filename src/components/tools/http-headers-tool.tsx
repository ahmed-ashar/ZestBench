"use client";

import { CheckCircle2, RotateCcw, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { CopyButton, Segmented, Tabs } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";

type MainTab = "audit" | "status";
type StatusGroup = "all" | "1xx" | "2xx" | "3xx" | "4xx" | "5xx";

const SAMPLE_HEADERS = `HTTP/2 200
content-type: text/html; charset=utf-8
strict-transport-security: max-age=63072000; includeSubDomains; preload
x-content-type-options: nosniff
x-frame-options: DENY
referrer-policy: strict-origin-when-cross-origin
cache-control: public, max-age=0, must-revalidate`;

interface SecurityCheck {
  header: string;
  weight: number;
  recommended: string;
  why: string;
}

const SECURITY_CHECKS: SecurityCheck[] = [
  {
    header: "strict-transport-security",
    weight: 20,
    recommended: "Strict-Transport-Security: max-age=63072000; includeSubDomains; preload",
    why: "Forces HTTPS connections and prevents protocol downgrade attacks.",
  },
  {
    header: "content-security-policy",
    weight: 25,
    recommended: "Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'",
    why: "Restricts script, image, and frame origins to mitigate XSS and data injection.",
  },
  {
    header: "x-content-type-options",
    weight: 15,
    recommended: "X-Content-Type-Options: nosniff",
    why: "Stops browsers from MIME-sniffing responses away from declared Content-Type.",
  },
  {
    header: "x-frame-options",
    weight: 15,
    recommended: "X-Frame-Options: DENY",
    why: "Blocks clickjacking by preventing unauthorized iframe embedding.",
  },
  {
    header: "referrer-policy",
    weight: 12,
    recommended: "Referrer-Policy: strict-origin-when-cross-origin",
    why: "Limits sensitive URL path leakage when users follow outbound links.",
  },
  {
    header: "permissions-policy",
    weight: 13,
    recommended: "Permissions-Policy: camera=(), microphone=(), geolocation=()",
    why: "Disables unused browser hardware APIs for embedded frames and scripts.",
  },
];

const HTTP_STATUSES: Array<{ code: number; title: string; group: StatusGroup; tip: string }> = [
  { code: 100, title: "Continue", group: "1xx", tip: "Initial request headers received; client may send request body." },
  { code: 101, title: "Switching Protocols", group: "1xx", tip: "Used when upgrading an HTTP connection to WebSockets." },
  { code: 200, title: "OK", group: "2xx", tip: "Standard success response for GET, PUT, or POST API calls." },
  { code: 201, title: "Created", group: "2xx", tip: "Resource created successfully (commonly returned on POST)." },
  { code: 202, title: "Accepted", group: "2xx", tip: "Request queued for asynchronous background processing." },
  { code: 204, title: "No Content", group: "2xx", tip: "Success with empty response body (ideal for DELETE or autosave)." },
  { code: 301, title: "Moved Permanently", group: "3xx", tip: "Permanent SEO redirect; browsers and crawlers cache the new URL." },
  { code: 302, title: "Found", group: "3xx", tip: "Temporary redirect to another URL without changing canonical links." },
  { code: 304, title: "Not Modified", group: "3xx", tip: "Client ETag / If-Modified-Since cache is still fresh; saves bandwidth." },
  { code: 307, title: "Temporary Redirect", group: "3xx", tip: "Temporary redirect that strictly preserves HTTP method & body." },
  { code: 400, title: "Bad Request", group: "4xx", tip: "Malformed JSON, invalid query params, or schema validation failure." },
  { code: 401, title: "Unauthorized", group: "4xx", tip: "Missing, expired, or invalid authentication credentials/JWT." },
  { code: 403, title: "Forbidden", group: "4xx", tip: "Authenticated user lacks permission for the requested resource." },
  { code: 404, title: "Not Found", group: "4xx", tip: "Requested route or record does not exist." },
  { code: 405, title: "Method Not Allowed", group: "4xx", tip: "Endpoint exists but does not accept this HTTP verb (e.g. GET vs POST)." },
  { code: 409, title: "Conflict", group: "4xx", tip: "Duplicate unique key, version mismatch, or concurrent edit conflict." },
  { code: 422, title: "Unprocessable Entity", group: "4xx", tip: "Syntax is valid JSON but semantic business validation failed." },
  { code: 429, title: "Too Many Requests", group: "4xx", tip: "Rate limit exceeded; check Retry-After header before retrying." },
  { code: 500, title: "Internal Server Error", group: "5xx", tip: "Unhandled server exception; inspect server logs." },
  { code: 502, title: "Bad Gateway", group: "5xx", tip: "Reverse proxy or CDN received an invalid upstream response." },
  { code: 503, title: "Service Unavailable", group: "5xx", tip: "Server overloaded or in maintenance mode; safe to retry with backoff." },
  { code: 504, title: "Gateway Timeout", group: "5xx", tip: "Upstream API or serverless function timed out before responding." },
];

export function HttpHeadersTool() {
  const [tab, setTab] = useState<MainTab>("audit");
  const [rawHeaders, setRawHeaders] = useState(SAMPLE_HEADERS);
  const [statusQuery, setStatusQuery] = useState("");
  const [statusGroup, setStatusGroup] = useState<StatusGroup>("all");

  const audit = useMemo(() => {
    const map = new Map<string, string>();
    rawHeaders.split(/\r?\n/).forEach((line) => {
      const idx = line.indexOf(":");
      if (idx > 0) {
        const key = line.slice(0, idx).trim().toLowerCase();
        const val = line.slice(idx + 1).trim();
        if (key && !key.startsWith("http/")) {
          map.set(key, val);
        }
      }
    });

    let score = 0;
    const results = SECURITY_CHECKS.map((check) => {
      const found = map.get(check.header) ?? null;
      if (found) score += check.weight;
      return { ...check, found };
    });

    const grade =
      score >= 90 ? "A+" : score >= 75 ? "A" : score >= 60 ? "B" : score >= 40 ? "C" : "D";

    return {
      parsedCount: map.size,
      score,
      grade,
      results,
      missingSnippets: results
        .filter((r) => !r.found)
        .map((r) => r.recommended)
        .join("\n"),
    };
  }, [rawHeaders]);

  const filteredStatuses = useMemo(() => {
    const q = statusQuery.trim().toLowerCase();
    return HTTP_STATUSES.filter((item) => {
      if (statusGroup !== "all" && item.group !== statusGroup) return false;
      if (!q) return true;
      return (
        String(item.code).includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.tip.toLowerCase().includes(q)
      );
    });
  }, [statusGroup, statusQuery]);

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="HTTP security headers & status code studio"
          meta="Audit pasted response headers locally or search 1xx–5xx HTTP status meanings"
          actions={
            tab === "audit" && audit.missingSnippets ? (
              <CopyButton text={audit.missingSnippets} label="Copy missing headers" variant="primary" />
            ) : null
          }
          footer={
            <PreviewFooter>
              100% client-side header audit · Zero network probing or external logs
            </PreviewFooter>
          }
        >
          <Tabs<MainTab>
            value={tab}
            onChange={setTab}
            className="mb-4"
            tabs={[
              { value: "audit", label: "Security Headers Auditor" },
              { value: "status", label: "HTTP Status Reference", count: filteredStatuses.length },
            ]}
          />

          {tab === "audit" ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="raw-headers" className="field-label">
                  Paste raw HTTP response headers (from curl -I or DevTools)
                </label>
                <textarea
                  id="raw-headers"
                  rows={6}
                  value={rawHeaders}
                  onChange={(e) => setRawHeaders(e.target.value)}
                  spellCheck={false}
                  className="input font-mono text-[12px] leading-relaxed"
                />
              </div>

              <div className="space-y-2.5">
                {audit.results.map((item) => (
                  <div
                    key={item.header}
                    className="rounded-xl border border-line bg-panel-2 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {item.found ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-500" />
                        )}
                        <span className="font-mono text-xs font-extrabold text-ink">
                          {item.header}
                        </span>
                      </div>
                      {item.found ? (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          Present (+{item.weight})
                        </span>
                      ) : (
                        <CopyButton
                          text={item.recommended}
                          label="Copy fix"
                          variant="ghost"
                          className="!px-2 !py-1"
                        />
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-muted">{item.why}</p>
                    {item.found ? (
                      <p className="mt-1.5 break-all rounded-lg border border-line bg-panel px-2.5 py-1.5 font-mono text-[11px] text-ink">
                        {item.found}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={statusQuery}
                  onChange={(e) => setStatusQuery(e.target.value)}
                  placeholder="Search status code or keyword (e.g. 429, rate limit, redirect)..."
                  className="input pl-8 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {filteredStatuses.map((s) => (
                  <div
                    key={s.code}
                    className="rounded-xl border border-line bg-panel-2 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-brand-500/15 px-2 py-0.5 font-mono text-xs font-extrabold text-brand-700 dark:text-brand-300">
                          {s.code}
                        </span>
                        <span className="text-xs font-extrabold text-ink">{s.title}</span>
                      </div>
                      <span className="font-mono text-[10px] uppercase text-muted">{s.group}</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-muted">{s.tip}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Audit & filters"
          subtitle="Security score & status classes"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setRawHeaders(SAMPLE_HEADERS);
                setStatusQuery("");
                setStatusGroup("all");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          {tab === "audit" ? (
            <ControlSection title="Security posture">
              <div className="flex items-center justify-between rounded-xl border border-brand-300/60 bg-brand-50/70 px-4 py-3 dark:border-brand-500/35 dark:bg-brand-500/10">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                    Header Grade
                  </p>
                  <p className="mt-0.5 font-heading text-2xl font-extrabold text-ink">
                    {audit.grade} · {audit.score}/100
                  </p>
                </div>
                <ShieldCheck className="h-8 w-8 text-brand-600 dark:text-brand-400" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <MiniStat label="Parsed" value={audit.parsedCount} />
                <MiniStat
                  label="Passing"
                  value={`${audit.results.filter((r) => r.found).length}/${SECURITY_CHECKS.length}`}
                />
              </div>
            </ControlSection>
          ) : (
            <ControlSection title="Status class filter">
              <Segmented<StatusGroup>
                ariaLabel="Filter HTTP status codes"
                value={statusGroup}
                onChange={setStatusGroup}
                className="grid grid-cols-3"
                options={[
                  { value: "all", label: "All" },
                  { value: "1xx", label: "1xx" },
                  { value: "2xx", label: "2xx" },
                  { value: "3xx", label: "3xx" },
                  { value: "4xx", label: "4xx" },
                  { value: "5xx", label: "5xx" },
                ]}
              />
            </ControlSection>
          )}
        </ControlCard>
      }
    />
  );
}
