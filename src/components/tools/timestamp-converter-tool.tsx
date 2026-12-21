"use client";

import { Clock, Pause, Play, RefreshCw, RotateCcw } from "lucide-react";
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

type EpochUnit = "auto" | "seconds" | "milliseconds";
type PickerZone = "local" | "utc";

const WORLD_ZONES = [
  { code: "UTC", label: "Coordinated Universal Time", tz: "UTC" },
  { code: "PKT", label: "Karachi / Islamabad", tz: "Asia/Karachi" },
  { code: "IST", label: "Mumbai / New Delhi", tz: "Asia/Kolkata" },
  { code: "GMT", label: "London", tz: "Europe/London" },
  { code: "CET", label: "Berlin / Paris", tz: "Europe/Berlin" },
  { code: "EST", label: "New York", tz: "America/New_York" },
  { code: "PST", label: "Los Angeles", tz: "America/Los_Angeles" },
  { code: "JST", label: "Tokyo", tz: "Asia/Tokyo" },
] as const;

const QUICK_OFFSETS: Array<{ label: string; deltaSec: number }> = [
  { label: "-24 hours", deltaSec: -86400 },
  { label: "-1 hour", deltaSec: -3600 },
  { label: "+1 hour", deltaSec: 3600 },
  { label: "+24 hours", deltaSec: 86400 },
  { label: "+7 days", deltaSec: 7 * 86400 },
  { label: "+30 days", deltaSec: 30 * 86400 },
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toInputDateTime(date: Date, zone: PickerZone): string {
  if (zone === "utc") {
    return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}T${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())}:${pad2(date.getUTCSeconds())}`;
  }
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function parseInputDateTime(value: string, zone: PickerZone): Date | null {
  if (!value) return null;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  const [, y, m, d, hh, mm, ss = "0"] = match;
  const year = Number(y);
  const month = Number(m) - 1;
  const day = Number(d);
  const hour = Number(hh);
  const minute = Number(mm);
  const second = Number(ss);
  const date =
    zone === "utc"
      ? new Date(Date.UTC(year, month, day, hour, minute, second))
      : new Date(year, month, day, hour, minute, second);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatRelativeTime(targetMs: number, nowMs: number): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 5) return "just now";
  const future = diffSec > 0;
  const wrap = (val: number, unit: string) => {
    const plural = val === 1 ? unit : `${unit}s`;
    return future ? `in ${val} ${plural}` : `${val} ${plural} ago`;
  };
  if (abs < 60) return wrap(abs, "second");
  const mins = Math.floor(abs / 60);
  if (mins < 60) return wrap(mins, "minute");
  const hours = Math.floor(mins / 60);
  if (hours < 24) return wrap(hours, "hour");
  const days = Math.floor(hours / 24);
  if (days < 30) return wrap(days, "day");
  const months = Math.floor(days / 30);
  if (months < 12) return wrap(months, "month");
  const years = Math.floor(days / 365);
  return wrap(years, "year");
}

function formatInTimeZone(date: Date, timeZone: string): { formatted: string; offset: string } {
  try {
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(date);

    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset",
    }).formatToParts(date);
    const offset = parts.find((p) => p.type === "timeZoneName")?.value ?? timeZone;
    return { formatted, offset };
  } catch {
    return { formatted: date.toUTCString(), offset: "UTC" };
  }
}

function getDayOfYear(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const current = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor((current - start) / 86_400_000);
}

export function TimestampConverterTool() {
  const [liveNowMs, setLiveNowMs] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);

  const [epochInput, setEpochInput] = useState("1735689600");
  const [unit, setUnit] = useState<EpochUnit>("auto");

  const [pickerZone, setPickerZone] = useState<PickerZone>("local");
  const [dateTimeInput, setDateTimeInput] = useState("2025-01-01T00:00:00");
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const now = Date.now();
    setLiveNowMs(now);
    if (!initialized) {
      const sec = Math.floor(now / 1000);
      setEpochInput(String(sec));
      setDateTimeInput(toInputDateTime(new Date(sec * 1000), "local"));
      setInitialized(true);
    }
  }, [initialized]);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setLiveNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [paused]);

  const parsedEpoch = useMemo(() => {
    const raw = epochInput.trim();
    if (!raw) return { ok: false as const, error: "Enter a Unix timestamp (seconds or milliseconds)." };
    if (!/^-?\d+(\.\d+)?$/.test(raw)) {
      return { ok: false as const, error: "Timestamp must be a valid integer or decimal number." };
    }
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      return { ok: false as const, error: "Number is out of range." };
    }
    const detectedUnit: "seconds" | "milliseconds" =
      unit === "auto" ? (Math.abs(num) >= 1e11 ? "milliseconds" : "seconds") : unit;
    const ms = detectedUnit === "seconds" ? Math.round(num * 1000) : Math.round(num);
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) {
      return { ok: false as const, error: "Timestamp exceeds valid JavaScript Date bounds." };
    }
    return {
      ok: true as const,
      date,
      ms,
      seconds: Math.floor(ms / 1000),
      detectedUnit,
    };
  }, [epochInput, unit]);

  const parsedPicker = useMemo(() => {
    const date = parseInputDateTime(dateTimeInput, pickerZone);
    if (!date) return null;
    return {
      date,
      seconds: Math.floor(date.getTime() / 1000),
      ms: date.getTime(),
      iso: date.toISOString(),
    };
  }, [dateTimeInput, pickerZone]);

  const activeDate = parsedEpoch.ok ? parsedEpoch.date : null;
  const liveSeconds = liveNowMs !== null ? Math.floor(liveNowMs / 1000) : null;

  const setToNow = () => {
    const now = Date.now();
    const sec = Math.floor(now / 1000);
    setLiveNowMs(now);
    setEpochInput(String(sec));
    setDateTimeInput(toInputDateTime(new Date(sec * 1000), pickerZone));
  };

  const applyOffset = (deltaSec: number) => {
    const baseSec = parsedEpoch.ok ? parsedEpoch.seconds : Math.floor((liveNowMs ?? Date.now()) / 1000);
    const nextSec = baseSec + deltaSec;
    setEpochInput(unit === "milliseconds" ? String(nextSec * 1000) : String(nextSec));
    setDateTimeInput(toInputDateTime(new Date(nextSec * 1000), pickerZone));
  };

  return (
    <ToolLayout
      preview={
        <>
          {/* Live ticking clock */}
          <PreviewCard
            title="Live Unix epoch clock"
            meta="Real-time seconds & milliseconds since January 1, 1970 (UTC)"
            actions={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setPaused((p) => !p)}
                >
                  {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  {paused ? "Resume" : "Pause"}
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={setToNow}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Use Now
                </button>
              </div>
            }
            footer={
              <PreviewFooter>
                Synced with your device clock · {paused ? "Clock paused" : "Updating every second"}
              </PreviewFooter>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-brand-300/60 bg-brand-50/70 px-4 py-3 dark:border-brand-500/35 dark:bg-brand-500/10">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-brand-700 dark:text-brand-300">
                    Unix Seconds (10-digit)
                  </p>
                  <p className="mt-1 font-mono text-xl font-extrabold tracking-tight text-ink">
                    {liveSeconds !== null ? liveSeconds : "──────────"}
                  </p>
                </div>
                <CopyButton
                  text={liveSeconds !== null ? String(liveSeconds) : ""}
                  label="Copy"
                  variant="primary"
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-panel-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">
                    Unix Milliseconds (13-digit)
                  </p>
                  <p className="mt-1 font-mono text-xl font-extrabold tracking-tight text-ink">
                    {liveNowMs !== null ? liveNowMs : "─────────────"}
                  </p>
                </div>
                <CopyButton
                  text={liveNowMs !== null ? String(liveNowMs) : ""}
                  label="Copy"
                />
              </div>
            </div>
          </PreviewCard>

          {/* Bidirectional Converters */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Epoch -> Human Date */}
            <PreviewCard
              title="Epoch → Human date"
              meta="Paste Unix seconds or milliseconds"
              actions={
                parsedEpoch.ok ? (
                  <CopyButton text={parsedEpoch.date.toISOString()} label="Copy ISO" />
                ) : null
              }
            >
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor="epoch-input" className="field-label">
                    Unix timestamp
                  </label>
                  <input
                    id="epoch-input"
                    type="text"
                    value={epochInput}
                    onChange={(e) => setEpochInput(e.target.value)}
                    spellCheck={false}
                    placeholder="e.g. 1735689600"
                    className="input font-mono text-sm font-bold"
                  />
                </div>

                {!parsedEpoch.ok ? (
                  <Notice tone="error">{parsedEpoch.error}</Notice>
                ) : (
                  <div className="space-y-2">
                    <div className="rounded-xl border border-line bg-panel-2 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                        Local Time
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-ink">
                        {parsedEpoch.date.toLocaleString("en-US", {
                          weekday: "short",
                          year: "numeric",
                          month: "short",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                          hour12: true,
                        })}
                      </p>
                    </div>
                    <div className="rounded-xl border border-line bg-panel-2 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                        ISO 8601 (UTC)
                      </p>
                      <p className="mt-0.5 break-all font-mono text-xs font-bold text-ink">
                        {parsedEpoch.date.toISOString()}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <MiniStat
                        label="Relative"
                        value={
                          liveNowMs !== null
                            ? formatRelativeTime(parsedEpoch.ms, liveNowMs)
                            : "—"
                        }
                      />
                      <MiniStat
                        label="Detected"
                        value={parsedEpoch.detectedUnit === "seconds" ? "Seconds" : "Millis"}
                      />
                    </div>
                  </div>
                )}
              </div>
            </PreviewCard>

            {/* Human Date -> Epoch */}
            <PreviewCard
              title="Date & time → Epoch"
              meta="Pick a date and time to generate Unix timestamps"
              actions={
                parsedPicker ? (
                  <CopyButton text={String(parsedPicker.seconds)} label="Copy sec" variant="primary" />
                ) : null
              }
            >
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="field-label">
                    <label htmlFor="dt-input">Date & time ({pickerZone === "utc" ? "UTC" : "Local"})</label>
                  </div>
                  <input
                    id="dt-input"
                    type="datetime-local"
                    step={1}
                    value={dateTimeInput}
                    onChange={(e) => setDateTimeInput(e.target.value)}
                    className="input font-mono text-xs font-semibold"
                  />
                </div>

                {parsedPicker ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-panel-2 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                          Unix Seconds
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-extrabold text-accent">
                          {parsedPicker.seconds}
                        </p>
                      </div>
                      <CopyButton text={String(parsedPicker.seconds)} label="Copy" variant="ghost" className="!px-2 !py-1" />
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-panel-2 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                          Unix Milliseconds
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-bold text-ink">
                          {parsedPicker.ms}
                        </p>
                      </div>
                      <CopyButton text={String(parsedPicker.ms)} label="Copy" variant="ghost" className="!px-2 !py-1" />
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm w-full"
                      onClick={() => setEpochInput(String(parsedPicker.seconds))}
                    >
                      <Clock className="h-3.5 w-3.5" /> Inspect in World Timezone Table
                    </button>
                  </div>
                ) : (
                  <Notice tone="error">Select a valid date and time above.</Notice>
                )}
              </div>
            </PreviewCard>
          </div>

          {/* World Timezone Table */}
          <PreviewCard
            title="Multi-timezone world table"
            meta="Converted view of the active Unix timestamp across major global zones"
          >
            {activeDate ? (
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b border-line bg-panel-2 text-[10px] uppercase text-muted">
                    <tr>
                      <th className="px-3 py-2">Zone</th>
                      <th className="px-3 py-2">Region</th>
                      <th className="px-3 py-2">Local Date & Time</th>
                      <th className="px-3 py-2">Offset</th>
                      <th className="px-3 py-2 text-right">Copy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {WORLD_ZONES.map((item) => {
                      const info = formatInTimeZone(activeDate, item.tz);
                      return (
                        <tr key={item.code}>
                          <td className="px-3 py-2 font-extrabold text-accent">{item.code}</td>
                          <td className="whitespace-nowrap px-3 py-2 font-sans text-xs font-semibold text-ink">
                            {item.label}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-ink">{info.formatted}</td>
                          <td className="whitespace-nowrap px-3 py-2 text-muted">{info.offset}</td>
                          <td className="px-3 py-2 text-right">
                            <CopyButton
                              text={`${info.formatted} (${item.code} / ${info.offset})`}
                              label="Copy"
                              variant="ghost"
                              className="!px-2 !py-1"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-muted">Enter a valid Unix timestamp above to view world timezones.</p>
            )}
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Timestamp settings"
          subtitle="Units, timezone & quick shifts"
          actions={
            <button type="button" className="btn btn-ghost btn-sm" onClick={setToNow}>
              <RotateCcw className="h-3.5 w-3.5" /> Now
            </button>
          }
        >
          <ControlSection title="Epoch input unit">
            <Segmented<EpochUnit>
              ariaLabel="Epoch input unit"
              value={unit}
              onChange={setUnit}
              options={[
                { value: "auto", label: "Auto" },
                { value: "seconds", label: "Seconds" },
                { value: "milliseconds", label: "Millis" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Date picker timezone">
            <Segmented<PickerZone>
              ariaLabel="Date picker timezone"
              value={pickerZone}
              onChange={(next) => {
                setPickerZone(next);
                if (parsedPicker) {
                  setDateTimeInput(toInputDateTime(parsedPicker.date, next));
                }
              }}
              options={[
                { value: "local", label: "Local Time" },
                { value: "utc", label: "UTC" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Quick time shifts">
            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_OFFSETS.map((offset) => (
                <button
                  key={offset.label}
                  type="button"
                  onClick={() => applyOffset(offset.deltaSec)}
                  className="rounded-xl border border-line bg-panel px-3 py-2 font-mono text-xs font-bold text-ink transition hover:border-accent hover:text-accent"
                >
                  {offset.label}
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Date diagnostics">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat
                label="Day of year"
                value={activeDate ? `#${getDayOfYear(activeDate)}` : "—"}
              />
              <MiniStat
                label="UTC year"
                value={activeDate ? activeDate.getUTCFullYear() : "—"}
              />
              <MiniStat
                label="Unix sec"
                value={parsedEpoch.ok ? parsedEpoch.seconds : "—"}
              />
              <MiniStat
                label="RFC 2822"
                value={activeDate ? activeDate.toUTCString().slice(0, 16) : "—"}
              />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
