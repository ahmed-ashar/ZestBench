"use client";

import { CalendarClock, CheckCircle2, RotateCcw, ShieldAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CopyButton, Notice, Segmented } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { cn } from "@/lib/utils";

type CronZone = "local" | "utc";
type FieldKey = "minute" | "hour" | "dom" | "month" | "dow";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTH_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_SHORT = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

const PRESETS: Array<{ label: string; expr: string; note: string }> = [
  { label: "Every 5 minutes", expr: "*/5 * * * *", note: "Frequent poll" },
  { label: "Every 15 minutes", expr: "*/15 * * * *", note: "Quarter-hourly" },
  { label: "Every hour", expr: "0 * * * *", note: "Top of the hour" },
  { label: "Daily at midnight", expr: "0 0 * * *", note: "00:00 nightly" },
  { label: "Weekdays at 9:00 AM", expr: "0 9 * * 1-5", note: "Mon–Fri work hours" },
  { label: "Twice daily", expr: "0 9,18 * * *", note: "9 AM & 6 PM" },
  { label: "Weekly on Sunday", expr: "0 0 * * 0", note: "Sunday midnight" },
  { label: "Monthly on the 1st", expr: "0 0 1 * *", note: "Start of month" },
];

const FIELD_META: Array<{
  key: FieldKey;
  index: number;
  label: string;
  short: string;
  range: string;
  min: number;
  max: number;
}> = [
  { key: "minute", index: 0, label: "Minute", short: "MIN", range: "0–59", min: 0, max: 59 },
  { key: "hour", index: 1, label: "Hour", short: "HOUR", range: "0–23", min: 0, max: 23 },
  { key: "dom", index: 2, label: "Day of Month", short: "DOM", range: "1–31", min: 1, max: 31 },
  { key: "month", index: 3, label: "Month", short: "MON", range: "1–12", min: 1, max: 12 },
  { key: "dow", index: 4, label: "Day of Week", short: "DOW", range: "0–6", min: 0, max: 6 },
];

type ParsedField = {
  values: Set<number>;
  isWildcard: boolean;
};

type ParsedCron = {
  ok: true;
  parts: [string, string, string, string, string];
  minute: ParsedField;
  hour: ParsedField;
  dom: ParsedField;
  month: ParsedField;
  dow: ParsedField;
} | {
  ok: false;
  error: string;
};

function replaceAliases(raw: string, map: string[], offset: number): string {
  return raw.toUpperCase().replace(/[A-Z]{3}/g, (token) => {
    const idx = map.indexOf(token);
    return idx >= 0 ? String(idx + offset) : token;
  });
}

function parseCronField(
  raw: string,
  min: number,
  max: number,
  options?: { isDow?: boolean; aliases?: string[]; aliasOffset?: number },
): ParsedField {
  let token = raw.trim();
  if (!token) throw new Error("Empty cron field");
  if (options?.aliases) {
    token = replaceAliases(token, options.aliases, options.aliasOffset ?? 0);
  }

  const values = new Set<number>();
  const isWildcard = token === "*";
  const segments = token.split(",");

  for (const segment of segments) {
    if (!segment) throw new Error(`Invalid empty segment in "${raw}"`);
    const [base, stepStr, extra] = segment.split("/");
    if (extra !== undefined) throw new Error(`Invalid step syntax "${segment}"`);

    let step = 1;
    if (stepStr !== undefined) {
      if (!/^\d+$/.test(stepStr)) throw new Error(`Invalid step "${stepStr}"`);
      step = Number(stepStr);
      if (step <= 0) throw new Error("Step must be greater than 0");
    }

    const normalize = (n: number) => {
      if (options?.isDow && n === 7) return 0;
      return n;
    };

    if (base === "*") {
      for (let v = min; v <= max; v += step) values.add(v);
    } else if (base.includes("-")) {
      const [startStr, endStr, extraDash] = base.split("-");
      if (extraDash !== undefined || !/^\d+$/.test(startStr) || !/^\d+$/.test(endStr)) {
        throw new Error(`Invalid range "${base}"`);
      }
      const rawStart = Number(startStr);
      const rawEnd = Number(endStr);
      const upperBound = options?.isDow ? 7 : max;
      if (rawStart < min || rawStart > upperBound || rawEnd < min || rawEnd > upperBound) {
        throw new Error(`Range "${base}" is out of bounds (${min}–${max})`);
      }
      if (rawStart > rawEnd) {
        throw new Error(`Range start "${rawStart}" cannot exceed end "${rawEnd}"`);
      }
      for (let v = rawStart; v <= rawEnd; v += step) {
        values.add(normalize(v));
      }
    } else {
      if (!/^\d+$/.test(base)) throw new Error(`Unexpected token "${base}"`);
      const single = Number(base);
      const upperBound = options?.isDow ? 7 : max;
      if (single < min || single > upperBound) {
        throw new Error(`Value "${single}" is out of bounds (${min}–${max})`);
      }
      if (stepStr !== undefined) {
        for (let v = single; v <= max; v += step) values.add(normalize(v));
      } else {
        values.add(normalize(single));
      }
    }
  }

  if (values.size === 0) throw new Error(`Field "${raw}" matches no valid values`);
  return { values, isWildcard };
}

function parseCronExpression(expr: string): ParsedCron {
  const parts = expr.trim().split(/\s+/).filter(Boolean);
  if (parts.length !== 5) {
    return {
      ok: false,
      error: `Expected 5 space-separated fields (minute hour day-of-month month day-of-week), found ${parts.length}.`,
    };
  }

  try {
    const minute = parseCronField(parts[0], 0, 59);
    const hour = parseCronField(parts[1], 0, 23);
    const dom = parseCronField(parts[2], 1, 31);
    const month = parseCronField(parts[3], 1, 12, { aliases: MONTH_SHORT, aliasOffset: 1 });
    const dow = parseCronField(parts[4], 0, 6, { isDow: true, aliases: DAY_SHORT, aliasOffset: 0 });
    return {
      ok: true,
      parts: [parts[0], parts[1], parts[2], parts[3], parts[4]],
      minute,
      hour,
      dom,
      month,
      dow,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid cron expression",
    };
  }
}

function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function formatHourMinute(hour: number, minute: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const period = hour < 12 ? "AM" : "PM";
  return `${h12}:${String(minute).padStart(2, "0")} ${period}`;
}

function describeCron(parsed: Extract<ParsedCron, { ok: true }>): string {
  const [minRaw, hourRaw, domRaw, monRaw, dowRaw] = parsed.parts;
  const chunks: string[] = [];

  // Time phrase
  if (minRaw === "*" && hourRaw === "*") {
    chunks.push("Every minute");
  } else if (/^\*\/\d+$/.test(minRaw) && hourRaw === "*") {
    const step = Number(minRaw.slice(2));
    chunks.push(step === 1 ? "Every minute" : `Every ${step} minutes`);
  } else if (/^\d+$/.test(minRaw) && hourRaw === "*") {
    const m = Number(minRaw);
    chunks.push(m === 0 ? "Every hour, on the hour" : `Every hour at minute :${String(m).padStart(2, "0")}`);
  } else if (/^\d+$/.test(minRaw) && /^\*\/\d+$/.test(hourRaw)) {
    const m = Number(minRaw);
    const step = Number(hourRaw.slice(2));
    chunks.push(
      `Every ${step} hours at :${String(m).padStart(2, "0")}`,
    );
  } else if (/^\d+$/.test(minRaw) && /^\d+$/.test(hourRaw)) {
    chunks.push(`At ${formatHourMinute(Number(hourRaw), Number(minRaw))}`);
  } else if (/^\d+$/.test(minRaw) && /^[\d,]+$/.test(hourRaw)) {
    const m = Number(minRaw);
    const times = hourRaw
      .split(",")
      .map((h) => formatHourMinute(Number(h), m))
      .join(" and ");
    chunks.push(`At ${times}`);
  } else {
    const minDesc = minRaw === "*" ? "every minute" : `minute ${minRaw}`;
    const hourDesc = hourRaw === "*" ? "every hour" : `hour ${hourRaw}`;
    chunks.push(`At ${minDesc} past ${hourDesc}`);
  }

  // Day of month / Day of week
  const hasDom = !parsed.dom.isWildcard;
  const hasDow = !parsed.dow.isWildcard;

  const describeDow = () => {
    if (dowRaw === "1-5") return "Monday through Friday";
    if (dowRaw === "0,6" || dowRaw === "6,0") return "weekends (Saturday & Sunday)";
    if (/^\d+$/.test(dowRaw)) return DAY_NAMES[Number(dowRaw) % 7];
    if (/^\d-\d$/.test(dowRaw)) {
      const [s, e] = dowRaw.split("-").map(Number);
      return `${DAY_NAMES[s % 7]} through ${DAY_NAMES[e % 7]}`;
    }
    const list = Array.from(parsed.dow.values)
      .sort((a, b) => a - b)
      .map((d) => DAY_NAMES[d]);
    return list.join(", ");
  };

  const describeDom = () => {
    if (/^\d+$/.test(domRaw)) return `the ${ordinal(Number(domRaw))} of the month`;
    if (/^\*\/\d+$/.test(domRaw)) return `every ${domRaw.slice(2)} days`;
    return `day ${domRaw} of the month`;
  };

  if (hasDom && hasDow) {
    chunks.push(`on ${describeDom()} or on ${describeDow()}`);
  } else if (hasDom) {
    chunks.push(`on ${describeDom()}`);
  } else if (hasDow) {
    chunks.push(`on ${describeDow()}`);
  } else if (hourRaw !== "*" || minRaw !== "*") {
    chunks.push("every day");
  }

  // Month
  if (!parsed.month.isWildcard) {
    if (/^\d+$/.test(monRaw)) {
      chunks.push(`in ${MONTH_NAMES[Number(monRaw) - 1]}`);
    } else if (/^\*\/\d+$/.test(monRaw)) {
      chunks.push(`every ${monRaw.slice(2)} months`);
    } else {
      const list = Array.from(parsed.month.values)
        .sort((a, b) => a - b)
        .map((m) => MONTH_NAMES[m - 1]);
      chunks.push(`in ${list.join(", ")}`);
    }
  }

  const sentence = chunks.join(", ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + ".";
}

function computeNextRuns(
  parsed: Extract<ParsedCron, { ok: true }>,
  fromMs: number,
  count: number,
  zone: CronZone,
): Date[] {
  const results: Date[] = [];
  // Start at the next whole minute
  const cursor = new Date(fromMs);
  if (zone === "utc") {
    cursor.setUTCSeconds(0, 0);
    cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);
  } else {
    cursor.setSeconds(0, 0);
    cursor.setMinutes(cursor.getMinutes() + 1);
  }

  const maxDate = fromMs + 5 * 366 * 24 * 60 * 60 * 1000;
  let guard = 0;

  while (results.length < count && cursor.getTime() <= maxDate && guard < 25000) {
    guard++;
    const year = zone === "utc" ? cursor.getUTCFullYear() : cursor.getFullYear();
    const month = (zone === "utc" ? cursor.getUTCMonth() : cursor.getMonth()) + 1;
    const dom = zone === "utc" ? cursor.getUTCDate() : cursor.getDate();
    const dow = zone === "utc" ? cursor.getUTCDay() : cursor.getDay();
    const hour = zone === "utc" ? cursor.getUTCHours() : cursor.getHours();
    const minute = zone === "utc" ? cursor.getUTCMinutes() : cursor.getMinutes();

    if (!parsed.month.values.has(month)) {
      if (zone === "utc") {
        cursor.setUTCFullYear(year, month, 1);
        cursor.setUTCHours(0, 0, 0, 0);
      } else {
        cursor.setFullYear(year, month, 1);
        cursor.setHours(0, 0, 0, 0);
      }
      continue;
    }

    const domMatch = parsed.dom.values.has(dom);
    const dowMatch = parsed.dow.values.has(dow);
    const dayMatches =
      !parsed.dom.isWildcard && !parsed.dow.isWildcard
        ? domMatch || dowMatch
        : domMatch && dowMatch;

    if (!dayMatches) {
      if (zone === "utc") {
        cursor.setUTCDate(dom + 1);
        cursor.setUTCHours(0, 0, 0, 0);
      } else {
        cursor.setDate(dom + 1);
        cursor.setHours(0, 0, 0, 0);
      }
      continue;
    }

    if (!parsed.hour.values.has(hour)) {
      if (zone === "utc") {
        cursor.setUTCHours(hour + 1, 0, 0, 0);
      } else {
        cursor.setHours(hour + 1, 0, 0, 0);
      }
      continue;
    }

    if (!parsed.minute.values.has(minute)) {
      if (zone === "utc") {
        cursor.setUTCMinutes(minute + 1, 0, 0);
      } else {
        cursor.setMinutes(minute + 1, 0, 0);
      }
      continue;
    }

    results.push(new Date(cursor.getTime()));
    if (zone === "utc") {
      cursor.setUTCMinutes(minute + 1, 0, 0);
    } else {
      cursor.setMinutes(minute + 1, 0, 0);
    }
  }

  return results;
}

function formatRelative(targetMs: number, baseMs: number): string {
  const diffSec = Math.max(0, Math.round((targetMs - baseMs) / 1000));
  if (diffSec < 60) return `in ${diffSec}s`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `in ${mins}m`;
  const hours = Math.floor(mins / 60);
  const remMin = mins % 60;
  if (hours < 24) return remMin > 0 ? `in ${hours}h ${remMin}m` : `in ${hours}h`;
  const days = Math.floor(hours / 24);
  const remHr = hours % 24;
  return remHr > 0 ? `in ${days}d ${remHr}h` : `in ${days}d`;
}

function formatLocalDate(d: Date): string {
  return d.toLocaleString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatUtcDate(d: Date): string {
  return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

export function CronBuilderTool() {
  const [expression, setExpression] = useState("0 9 * * 1-5");
  const [zone, setZone] = useState<CronZone>("local");
  const [activeField, setActiveField] = useState<FieldKey>("minute");
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const parsed = useMemo(() => parseCronExpression(expression), [expression]);

  const humanSummary = useMemo(() => {
    if (!parsed.ok) return null;
    return describeCron(parsed);
  }, [parsed]);

  const nextRuns = useMemo(() => {
    if (!parsed.ok || nowMs === null) return [];
    return computeNextRuns(parsed, nowMs, 10, zone);
  }, [nowMs, parsed, zone]);

  const rawParts = useMemo(() => {
    const split = expression.trim().split(/\s+/);
    return [split[0] ?? "*", split[1] ?? "*", split[2] ?? "*", split[3] ?? "*", split[4] ?? "*"];
  }, [expression]);

  const updateFieldAt = (index: number, value: string) => {
    const next = [...rawParts];
    next[index] = value.trim() || "*";
    setExpression(next.join(" "));
  };

  const toggleValueInField = (index: number, val: number) => {
    const current = rawParts[index];
    const currentSet = new Set<number>();
    if (/^[\d,]+$/.test(current)) {
      current.split(",").forEach((s) => currentSet.add(Number(s)));
    }
    if (currentSet.has(val)) {
      currentSet.delete(val);
    } else {
      currentSet.add(val);
    }
    if (currentSet.size === 0) {
      updateFieldAt(index, "*");
    } else {
      const sorted = Array.from(currentSet).sort((a, b) => a - b);
      updateFieldAt(index, sorted.join(","));
    }
  };

  const activeMeta = FIELD_META.find((f) => f.key === activeField) ?? FIELD_META[0];
  const activeRawValue = rawParts[activeMeta.index];

  const activeSelectedNumbers = useMemo(() => {
    if (!/^[\d,]+$/.test(activeRawValue)) return new Set<number>();
    return new Set(activeRawValue.split(",").map(Number));
  }, [activeRawValue]);

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Cron expression & plain-English translation"
            meta="Standard 5-field Unix crontab format (minute · hour · day · month · weekday)"
            actions={
              <CopyButton text={expression.trim()} label="Copy cron" variant="primary" />
            }
            footer={
              <PreviewFooter>
                {parsed.ok
                  ? `Valid 5-field schedule · Evaluated in ${zone === "utc" ? "UTC" : "browser local time"}`
                  : "Fix syntax error to preview run dates"}
              </PreviewFooter>
            }
          >
            {/* Main expression input */}
            <div className="space-y-3">
              <input
                type="text"
                value={expression}
                onChange={(e) => setExpression(e.target.value)}
                spellCheck={false}
                aria-label="Cron expression"
                placeholder="0 9 * * 1-5"
                className="input text-center font-mono text-lg font-extrabold tracking-[0.14em]"
              />

              {/* 5 synchronized field boxes */}
              <div className="grid grid-cols-5 gap-2">
                {FIELD_META.map((field) => {
                  const isActive = activeField === field.key;
                  return (
                    <div
                      key={field.key}
                      onClick={() => setActiveField(field.key)}
                      className={cn(
                        "cursor-pointer rounded-xl border p-2 text-center transition",
                        isActive
                          ? "border-accent bg-accent-soft/60"
                          : "border-line bg-panel-2 hover:border-line-strong",
                      )}
                    >
                      <p className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-muted">
                        {field.short}
                      </p>
                      <input
                        type="text"
                        value={rawParts[field.index]}
                        onChange={(e) => updateFieldAt(field.index, e.target.value)}
                        onFocus={() => setActiveField(field.key)}
                        aria-label={field.label}
                        spellCheck={false}
                        className="mt-1 w-full rounded-md border border-line bg-panel px-1.5 py-1 text-center font-mono text-xs font-bold text-ink outline-none focus:border-accent"
                      />
                      <p className="mt-1 text-[9.5px] text-muted">{field.range}</p>
                    </div>
                  );
                })}
              </div>

              {/* Human explanation or error */}
              {parsed.ok && humanSummary ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-brand-300/60 bg-brand-50/70 px-4 py-3 dark:border-brand-500/35 dark:bg-brand-500/10">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-brand-700 dark:text-brand-300">
                      Human-readable schedule
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-ink">{humanSummary}</p>
                  </div>
                </div>
              ) : !parsed.ok ? (
                <Notice tone="error">{parsed.error}</Notice>
              ) : null}
            </div>

            {/* Visual helper for active field */}
            <div className="mt-4 rounded-xl border border-line bg-panel-2 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted">
                    Visual builder — {activeMeta.label} ({activeMeta.range})
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Pick a quick rule or toggle exact values for this field.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    className={cn(
                      "rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition",
                      activeRawValue === "*"
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-line bg-panel text-muted hover:border-line-strong",
                    )}
                    onClick={() => updateFieldAt(activeMeta.index, "*")}
                  >
                    Every (*)
                  </button>
                  {activeMeta.key === "minute" ? (
                    <>
                      {["*/5", "*/10", "*/15", "*/30"].map((step) => (
                        <button
                          key={step}
                          type="button"
                          className={cn(
                            "rounded-lg border px-2 py-1 font-mono text-[11px] font-bold transition",
                            activeRawValue === step
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-line bg-panel text-muted hover:border-line-strong",
                          )}
                          onClick={() => updateFieldAt(0, step)}
                        >
                          {step}
                        </button>
                      ))}
                    </>
                  ) : null}
                  {activeMeta.key === "hour" ? (
                    <>
                      {["*/2", "*/4", "*/6", "9-17"].map((step) => (
                        <button
                          key={step}
                          type="button"
                          className={cn(
                            "rounded-lg border px-2 py-1 font-mono text-[11px] font-bold transition",
                            activeRawValue === step
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-line bg-panel text-muted hover:border-line-strong",
                          )}
                          onClick={() => updateFieldAt(1, step)}
                        >
                          {step}
                        </button>
                      ))}
                    </>
                  ) : null}
                  {activeMeta.key === "dow" ? (
                    <>
                      {[
                        { label: "Weekdays", val: "1-5" },
                        { label: "Weekends", val: "0,6" },
                      ].map((item) => (
                        <button
                          key={item.val}
                          type="button"
                          className={cn(
                            "rounded-lg border px-2 py-1 font-mono text-[11px] font-bold transition",
                            activeRawValue === item.val
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-line bg-panel text-muted hover:border-line-strong",
                          )}
                          onClick={() => updateFieldAt(4, item.val)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeMeta.key === "dow"
                  ? DAY_SHORT.map((label, idx) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => toggleValueInField(4, idx)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition",
                          activeSelectedNumbers.has(idx)
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-line bg-panel text-muted hover:border-line-strong hover:text-ink",
                        )}
                      >
                        {label} ({idx})
                      </button>
                    ))
                  : activeMeta.key === "month"
                    ? MONTH_SHORT.map((label, idx) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => toggleValueInField(3, idx + 1)}
                          className={cn(
                            "rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition",
                            activeSelectedNumbers.has(idx + 1)
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-line bg-panel text-muted hover:border-line-strong hover:text-ink",
                          )}
                        >
                          {label}
                        </button>
                      ))
                    : Array.from(
                        { length: activeMeta.max - activeMeta.min + 1 },
                        (_, i) => activeMeta.min + i,
                      )
                        .filter((n) => (activeMeta.key === "minute" ? n % 5 === 0 || activeSelectedNumbers.has(n) : true))
                        .map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => toggleValueInField(activeMeta.index, num)}
                            className={cn(
                              "min-w-[34px] rounded-lg border px-2 py-1 font-mono text-[11px] font-bold transition",
                              activeSelectedNumbers.has(num)
                                ? "border-accent bg-accent-soft text-accent"
                                : "border-line bg-panel text-muted hover:border-line-strong hover:text-ink",
                            )}
                          >
                            {String(num).padStart(2, "0")}
                          </button>
                        ))}
              </div>
            </div>
          </PreviewCard>

          <PreviewCard
            title="Next 10 scheduled runs"
            meta="Upcoming execution dates shown in both your local timezone and UTC"
            actions={
              nextRuns.length > 0 ? (
                <CopyButton
                  text={nextRuns.map((d) => `${formatLocalDate(d)}  |  ${formatUtcDate(d)}`).join("\n")}
                  label="Copy dates"
                />
              ) : null
            }
          >
            {parsed.ok && nextRuns.length > 0 && nowMs !== null ? (
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b border-line bg-panel-2 text-[10px] uppercase text-muted">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Local Time</th>
                      <th className="px-3 py-2">UTC Time</th>
                      <th className="px-3 py-2 text-right">Relative</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {nextRuns.map((run, idx) => (
                      <tr key={run.toISOString()}>
                        <td className="px-3 py-2 text-muted">{idx + 1}</td>
                        <td className="whitespace-nowrap px-3 py-2 font-semibold text-ink">
                          {formatLocalDate(run)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-muted">
                          {formatUtcDate(run)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-bold text-accent">
                          {formatRelative(run.getTime(), nowMs)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : !parsed.ok ? (
              <div className="flex items-center gap-2 text-xs text-muted">
                <ShieldAlert className="h-4 w-4 text-red-500" />
                Enter a valid 5-field cron expression above to calculate upcoming run dates.
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-muted">
                <CalendarClock className="h-4 w-4" />
                {nowMs === null ? "Calculating next run dates…" : "No matching dates found within the next 5 years."}
              </div>
            )}
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Schedule controls"
          subtitle="Presets & evaluation timezone"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setExpression("0 9 * * 1-5");
                setZone("local");
                setActiveField("minute");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Evaluate schedule in">
            <Segmented<CronZone>
              ariaLabel="Cron evaluation timezone"
              value={zone}
              onChange={setZone}
              options={[
                { value: "local", label: "Local Time" },
                { value: "utc", label: "UTC" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Quick presets">
            <div className="grid grid-cols-1 gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.expr}
                  type="button"
                  onClick={() => setExpression(preset.expr)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition",
                    expression.trim() === preset.expr
                      ? "border-accent bg-accent-soft/60 text-accent"
                      : "border-line bg-panel text-ink hover:border-accent",
                  )}
                >
                  <div>
                    <p className="text-xs font-bold">{preset.label}</p>
                    <p className="text-[10.5px] text-muted">{preset.note}</p>
                  </div>
                  <span className="rounded bg-panel-2 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-muted">
                    {preset.expr}
                  </span>
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Syntax cheat sheet">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="*" value="Any value" />
              <MiniStat label="*/n" value="Every n step" />
              <MiniStat label="a-b" value="Range a to b" />
              <MiniStat label="a,b" value="Specific list" />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
