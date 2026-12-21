"use client";

import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import { Suspense, useEffect, useState } from "react";

const CONSENT_KEY = "fb-cookie-consent-v1";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

function readAnalyticsDisabled(): boolean {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { analytics?: boolean };
    return parsed.analytics === false;
  } catch {
    return false;
  }
}

function GaRouteTracker({ gaId }: { gaId: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!gaId || typeof window === "undefined") return;
    const disabled = readAnalyticsDisabled();
    window[`ga-disable-${gaId}`] = disabled;
    if (disabled || typeof window.gtag !== "function") return;

    const query = searchParams?.toString();
    const pagePath = query ? `${pathname}?${query}` : pathname;
    window.gtag("config", gaId, { page_path: pagePath });
  }, [gaId, pathname, searchParams]);

  return null;
}

export function GoogleAnalytics({ gaId }: { gaId?: string }) {
  const cleanId = (gaId ?? "").trim();
  const [disabled, setDisabled] = useState(false);

  useEffect(() => {
    if (!cleanId) return;
    const sync = () => {
      const nextDisabled = readAnalyticsDisabled();
      setDisabled(nextDisabled);
      window[`ga-disable-${cleanId}`] = nextDisabled;
    };
    sync();
    window.addEventListener("fb:cookie-consent-updated", sync);
    return () => window.removeEventListener("fb:cookie-consent-updated", sync);
  }, [cleanId]);

  if (!cleanId || disabled) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanId)}`}
        strategy="afterInteractive"
      />
      <Script id="zestbench-ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', ${JSON.stringify(cleanId)}, { anonymize_ip: true });
        `}
      </Script>
      <Suspense fallback={null}>
        <GaRouteTracker gaId={cleanId} />
      </Suspense>
    </>
  );
}
