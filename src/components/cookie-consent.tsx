"use client";

import { Cookie, Settings2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "fb-cookie-consent-v1";

interface Consent {
  essential: true;
  preferences: boolean;
  analytics: boolean;
  updatedAt: string;
}

export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preferences, setPreferences] = useState(true);
  const [analytics, setAnalytics] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Consent;
        setPreferences(Boolean(parsed.preferences));
        setAnalytics(Boolean(parsed.analytics));
      } else {
        const timer = setTimeout(() => setVisible(true), 900);
        return () => clearTimeout(timer);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  useEffect(() => {
    const open = () => {
      setSettingsOpen(true);
      setVisible(false);
    };
    window.addEventListener("fb:open-cookie-settings", open);
    return () => window.removeEventListener("fb:open-cookie-settings", open);
  }, []);

  const save = useCallback((nextPreferences: boolean, nextAnalytics: boolean) => {
    const consent: Consent = {
      essential: true,
      preferences: nextPreferences,
      analytics: nextAnalytics,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    } catch {
      /* storage is optional */
    }
    window.dispatchEvent(new CustomEvent("fb:cookie-consent-updated", { detail: consent }));
    setPreferences(nextPreferences);
    setAnalytics(nextAnalytics);
    setVisible(false);
    setSettingsOpen(false);
  }, []);

  if (!mounted) return null;

  return (
    <>
      {visible ? (
        <div className="fixed inset-x-3 bottom-3 z-[80] sm:left-5 sm:right-auto sm:max-w-md">
          <div className="rounded-2xl border border-line bg-panel p-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                <Cookie className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-extrabold">A few cookies, no crumbs</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                  We use essential storage to remember your theme and choices. Optional analytics help
                  improve the tools. You can change this any time.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => save(true, true)}
                  >
                    Accept all
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => save(false, false)}
                  >
                    Essential only
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setVisible(false);
                      setSettingsOpen(true);
                    }}
                  >
                    <Settings2 className="h-3.5 w-3.5" /> Customize
                  </button>
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss cookie banner"
                className="rounded p-1 text-muted hover:bg-panel-2 hover:text-ink"
                onClick={() => save(preferences, analytics)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {settingsOpen ? (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Cookie settings"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSettingsOpen(false);
          }}
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-panel shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 className="text-sm font-extrabold">Cookie settings</h2>
                <p className="mt-0.5 text-[11px] text-muted">Choose what this site may store.</p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="icon-btn"
                aria-label="Close cookie settings"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 px-5 py-4">
              <ConsentRow
                title="Essential"
                description="Theme choice and tool preferences. Always on because the site cannot work without them."
                checked
                locked
              />
              <ConsentRow
                title="Preferences"
                description="Remember the last settings you used in each tool on this device."
                checked={preferences}
                onChange={() => setPreferences((value) => !value)}
              />
              <ConsentRow
                title="Analytics"
                description="Anonymous, aggregated usage counts. Nothing from your images or generated content is ever collected."
                checked={analytics}
                onChange={() => setAnalytics((value) => !value)}
              />
              <p className="text-[10.5px] leading-relaxed text-muted">
                Read the{" "}
                <a href="/cookie-policy" className="font-semibold text-ink underline">
                  cookie policy
                </a>{" "}
                for the full list of storage keys.
              </p>
            </div>
            <div className="flex justify-end gap-2 border-t border-line bg-panel-2 px-5 py-3">
              <button type="button" className="btn btn-sm" onClick={() => save(false, false)}>
                Reject optional
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => save(preferences, analytics)}
              >
                Save preferences
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function ConsentRow({
  title,
  description,
  checked,
  onChange,
  locked = false,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange?: () => void;
  locked?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-line bg-panel-2 p-3.5">
      <div>
        <p className="text-[12px] font-bold">{title}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={locked}
        onClick={onChange}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors",
          checked ? "border-accent bg-accent" : "border-line-strong bg-panel",
          locked && "opacity-60",
        )}
      >
        <span
          className={cn(
            "absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-white shadow-sm transition-all",
            checked ? "left-[22px]" : "left-[3px]",
          )}
        />
      </button>
    </div>
  );
}
