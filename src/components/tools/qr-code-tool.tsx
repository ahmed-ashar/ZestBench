"use client";

import { Copy, Download, ImagePlus, QrCode, RotateCcw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CanvasStage,
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import {
  ColorField,
  DownloadButton,
  Field,
  Segmented,
  Slider,
  useToast,
} from "@/components/ui";
import { canvasToBlob, copyBlobToClipboard, downloadBlob } from "@/lib/image";
import { cn, downloadText } from "@/lib/utils";

type QrMode = "url" | "wifi" | "email" | "whatsapp";
type EcLevel = "L" | "M" | "Q" | "H";
type WifiEncryption = "WPA" | "WEP" | "nopass";

const COLOR_PRESETS = [
  { name: "Ink", fg: "#111215", bg: "#ffffff" },
  { name: "Zest Orange", fg: "#ea580c", bg: "#fff7ed" },
  { name: "Obsidian", fg: "#ffffff", bg: "#111215" },
  { name: "Forest", fg: "#064e3b", bg: "#ecfdf5" },
  { name: "Ocean", fg: "#0c4a6e", bg: "#f0f9ff" },
];

function escapeWifi(val: string) {
  return val.replace(/([\\;,:"])/g, "\\$1");
}

export function QrCodeTool() {
  const toast = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<QrMode>("url");
  const [urlText, setUrlText] = useState("https://zestbench.vercel.app");

  // Wi-Fi fields
  const [wifiSsid, setWifiSsid] = useState("ZestBench-Guest");
  const [wifiPass, setWifiPass] = useState("supersecret123");
  const [wifiEnc, setWifiEnc] = useState<WifiEncryption>("WPA");

  // Email fields
  const [emailTo, setEmailTo] = useState("hello@zestbench.com");
  const [emailSubject, setEmailSubject] = useState("Quick hello");
  const [emailBody, setEmailBody] = useState("Found this via QR code!");

  // WhatsApp fields
  const [waPhone, setWaPhone] = useState("923001234567");
  const [waMessage, setWaMessage] = useState("Hi! I scanned your QR code.");

  // Style controls
  const [fgColor, setFgColor] = useState("#111215");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [ecLevel, setEcLevel] = useState<EcLevel>("M");
  const [margin, setMargin] = useState(3);
  const [exportSize, setExportSize] = useState(1024);

  // Center logo
  const [logoSrc, setLogoSrc] = useState<string | null>(null);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [logoScale, setLogoScale] = useState(22);

  const [error, setError] = useState<string | null>(null);

  const payload = useMemo(() => {
    if (mode === "url") {
      return urlText.trim() || "https://zestbench.vercel.app";
    }
    if (mode === "wifi") {
      const ssid = escapeWifi(wifiSsid.trim() || "MyNetwork");
      const pass = wifiEnc === "nopass" ? "" : escapeWifi(wifiPass);
      return `WIFI:T:${wifiEnc};S:${ssid};P:${pass};;`;
    }
    if (mode === "email") {
      const to = emailTo.trim();
      const params = new URLSearchParams();
      if (emailSubject.trim()) params.set("subject", emailSubject.trim());
      if (emailBody.trim()) params.set("body", emailBody.trim());
      const qs = params.toString();
      return `mailto:${to}${qs ? `?${qs}` : ""}`;
    }
    const cleanPhone = waPhone.replace(/[^\d]/g, "");
    const qs = waMessage.trim() ? `?text=${encodeURIComponent(waMessage.trim())}` : "";
    return `https://wa.me/${cleanPhone}${qs}`;
  }, [mode, urlText, wifiSsid, wifiPass, wifiEnc, emailTo, emailSubject, emailBody, waPhone, waMessage]);

  const effectiveEc: EcLevel = logoImg && (ecLevel === "L" || ecLevel === "M") ? "H" : ecLevel;

  const renderToCanvas = useCallback(
    async (canvas: HTMLCanvasElement, size: number) => {
      const QRCode = (await import("qrcode")).default;
      await QRCode.toCanvas(canvas, payload, {
        width: size,
        margin,
        errorCorrectionLevel: effectiveEc,
        color: {
          dark: fgColor,
          light: bgColor,
        },
      });

      if (logoImg) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const boxSize = Math.round((size * logoScale) / 100);
          const pad = Math.round(boxSize * 0.14);
          const total = boxSize + pad * 2;
          const x = Math.round((size - total) / 2);
          const y = Math.round((size - total) / 2);
          const radius = Math.round(total * 0.22);

          ctx.save();
          ctx.fillStyle = bgColor;
          ctx.beginPath();
          ctx.roundRect(x, y, total, total, radius);
          ctx.fill();

          ctx.beginPath();
          ctx.roundRect(x + pad, y + pad, boxSize, boxSize, Math.max(4, radius - 4));
          ctx.clip();
          ctx.drawImage(logoImg, x + pad, y + pad, boxSize, boxSize);
          ctx.restore();
        }
      }
    },
    [payload, margin, effectiveEc, fgColor, bgColor, logoImg, logoScale],
  );

  useEffect(() => {
    let active = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderToCanvas(canvas, 340)
      .then(() => {
        if (active) setError(null);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Unable to render QR code.");
      });
    return () => {
      active = false;
    };
  }, [renderToCanvas]);

  useEffect(() => {
    if (!logoSrc) {
      setLogoImg(null);
      return;
    }
    const img = new Image();
    img.onload = () => setLogoImg(img);
    img.src = logoSrc;
    return () => {
      URL.revokeObjectURL(logoSrc);
    };
  }, [logoSrc]);

  const handleLogoPick = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setLogoSrc(url);
    setEcLevel("H");
    toast("Logo added (error correction set to High)");
  };

  const handleDownloadPng = async () => {
    const offscreen = document.createElement("canvas");
    await renderToCanvas(offscreen, exportSize);
    offscreen.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `zestbench-qr-${mode}-${exportSize}px.png`);
      toast(`Downloaded ${exportSize}×${exportSize} PNG`);
    }, "image/png");
  };

  const handleDownloadSvg = async () => {
    const QRCode = (await import("qrcode")).default;
    const svg = await QRCode.toString(payload, {
      type: "svg",
      margin,
      errorCorrectionLevel: effectiveEc,
      color: {
        dark: fgColor,
        light: bgColor,
      },
    });
    downloadText(svg, `zestbench-qr-${mode}.svg`, "image/svg+xml");
    toast("Downloaded vector SVG");
  };

  const handleCopyPng = async () => {
    const offscreen = document.createElement("canvas");
    await renderToCanvas(offscreen, exportSize);
    const blob = await canvasToBlob(offscreen, "image/png");
    const ok = await copyBlobToClipboard(blob);
    toast(ok ? "Copied QR PNG to clipboard" : "Clipboard image copy unavailable");
  };

  const resetAll = () => {
    setMode("url");
    setUrlText("https://zestbench.vercel.app");
    setFgColor("#111215");
    setBgColor("#ffffff");
    setEcLevel("M");
    setMargin(3);
    setExportSize(1024);
    setLogoSrc(null);
    setLogoImg(null);
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="QR code preview"
          meta={`${payload.length} chars · Error correction ${effectiveEc}`}
          actions={
            <>
              <button type="button" className="btn btn-sm" onClick={handleCopyPng}>
                <Copy className="h-3.5 w-3.5" /> Copy PNG
              </button>
              <button type="button" className="btn btn-sm" onClick={handleDownloadSvg}>
                <Download className="h-3.5 w-3.5" /> SVG
              </button>
              <DownloadButton onClick={handleDownloadPng} label="Download PNG" variant="accent" />
            </>
          }
          footer={<PreviewFooter>Rendered locally via Canvas · Zero tracking redirects</PreviewFooter>}
        >
          <CanvasStage minHeight={380}>
            <div className="flex flex-col items-center gap-4">
              <div
                className="overflow-hidden rounded-2xl border border-line shadow-lg transition-colors"
                style={{ backgroundColor: bgColor }}
              >
                <canvas
                  ref={canvasRef}
                  width={340}
                  height={340}
                  className="block h-[260px] w-[260px] sm:h-[320px] sm:w-[320px]"
                />
              </div>
              {error ? (
                <p className="text-xs font-semibold text-red-500">{error}</p>
              ) : (
                <p className="max-w-md truncate rounded-lg border border-line bg-panel px-3 py-1 font-mono text-[11px] text-muted">
                  {payload}
                </p>
              )}
            </div>
          </CanvasStage>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <MiniStat label="Type" value={mode.toUpperCase()} />
            <MiniStat label="Error Correction" value={`${effectiveEc} (${effectiveEc === "H" ? "30%" : effectiveEc === "Q" ? "25%" : effectiveEc === "M" ? "15%" : "7%"})`} />
            <MiniStat label="Export Size" value={`${exportSize} px`} />
            <MiniStat label="Center Logo" value={logoImg ? "Active" : "None"} />
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="QR configuration"
          subtitle="Content, colors, and optional logo"
          actions={
            <button type="button" className="icon-btn h-7 w-7" onClick={resetAll} title="Reset">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          }
        >
          <ControlSection title="Payload type">
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: "url", label: "URL / Text" },
                { value: "wifi", label: "Wi-Fi" },
                { value: "email", label: "Email" },
                { value: "whatsapp", label: "WhatsApp" },
              ]}
            />

            {mode === "url" ? (
              <Field label="Link or text">
                <textarea
                  rows={3}
                  className="input min-h-[78px] resize-y py-2 font-mono text-[12px]"
                  value={urlText}
                  onChange={(e) => setUrlText(e.target.value)}
                  placeholder="https://example.com or any plain text"
                />
              </Field>
            ) : null}

            {mode === "wifi" ? (
              <div className="space-y-2.5">
                <Field label="Network name (SSID)">
                  <input
                    type="text"
                    className="input text-[12.5px]"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    placeholder="MyWiFi"
                  />
                </Field>
                <Field label="Security">
                  <Segmented
                    value={wifiEnc}
                    onChange={setWifiEnc}
                    options={[
                      { value: "WPA", label: "WPA/WPA2" },
                      { value: "WEP", label: "WEP" },
                      { value: "nopass", label: "Open" },
                    ]}
                  />
                </Field>
                {wifiEnc !== "nopass" ? (
                  <Field label="Password">
                    <input
                      type="text"
                      className="input font-mono text-[12.5px]"
                      value={wifiPass}
                      onChange={(e) => setWifiPass(e.target.value)}
                      placeholder="Network password"
                    />
                  </Field>
                ) : null}
              </div>
            ) : null}

            {mode === "email" ? (
              <div className="space-y-2.5">
                <Field label="Recipient email">
                  <input
                    type="email"
                    className="input text-[12.5px]"
                    value={emailTo}
                    onChange={(e) => setEmailTo(e.target.value)}
                    placeholder="hello@example.com"
                  />
                </Field>
                <Field label="Subject">
                  <input
                    type="text"
                    className="input text-[12.5px]"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                  />
                </Field>
                <Field label="Message">
                  <textarea
                    rows={2}
                    className="input resize-y py-2 text-[12.5px]"
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                  />
                </Field>
              </div>
            ) : null}

            {mode === "whatsapp" ? (
              <div className="space-y-2.5">
                <Field label="Phone number" hint="Country code, no +">
                  <input
                    type="text"
                    className="input font-mono text-[12.5px]"
                    value={waPhone}
                    onChange={(e) => setWaPhone(e.target.value)}
                    placeholder="923001234567"
                  />
                </Field>
                <Field label="Pre-filled message">
                  <textarea
                    rows={2}
                    className="input resize-y py-2 text-[12.5px]"
                    value={waMessage}
                    onChange={(e) => setWaMessage(e.target.value)}
                  />
                </Field>
              </div>
            ) : null}
          </ControlSection>

          <ControlSection title="Colors & presets">
            <div className="flex flex-wrap gap-1.5">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setFgColor(preset.fg);
                    setBgColor(preset.bg);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel-2 px-2 py-1 text-[11px] font-semibold transition hover:border-brand-500/50",
                    fgColor === preset.fg && bgColor === preset.bg && "border-brand-500 ring-1 ring-brand-500/30",
                  )}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ background: preset.fg }}
                  />
                  {preset.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <ColorField label="Foreground" value={fgColor} onChange={setFgColor} />
              <ColorField label="Background" value={bgColor} onChange={setBgColor} />
            </div>
          </ControlSection>

          <ControlSection title="Center logo (PNG export)">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn btn-sm flex-1"
                onClick={() => logoInputRef.current?.click()}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                {logoImg ? "Replace logo" : "Upload logo"}
              </button>
              {logoImg ? (
                <button
                  type="button"
                  className="icon-btn h-8 w-8 hover:!border-red-400 hover:!text-red-500"
                  onClick={() => {
                    setLogoSrc(null);
                    setLogoImg(null);
                  }}
                  aria-label="Remove logo"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleLogoPick(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
            {logoImg ? (
              <Slider
                label="Logo size"
                value={logoScale}
                min={14}
                max={28}
                unit="%"
                onChange={setLogoScale}
                compact
              />
            ) : (
              <p className="text-[11px] text-muted">
                Optional icon overlay in the middle of the PNG QR code. SVG export stays pure vector.
              </p>
            )}
          </ControlSection>

          <ControlSection title="Output settings">
            <Field label="Error correction">
              <Segmented
                value={effectiveEc}
                onChange={setEcLevel}
                options={[
                  { value: "L", label: "L (7%)" },
                  { value: "M", label: "M (15%)" },
                  { value: "Q", label: "Q (25%)" },
                  { value: "H", label: "H (30%)" },
                ]}
              />
            </Field>
            <Slider label="Quiet zone margin" value={margin} min={0} max={8} onChange={setMargin} compact />
            <Field label="PNG resolution">
              <Segmented
                value={String(exportSize)}
                onChange={(v) => setExportSize(Number(v))}
                options={[
                  { value: "512", label: "512px" },
                  { value: "1024", label: "1024px" },
                  { value: "2048", label: "2048px" },
                ]}
              />
            </Field>
            <div className="flex items-center gap-2 rounded-lg border border-line bg-panel-2 px-3 py-2 text-[11px] text-muted">
              <QrCode className="h-4 w-4 shrink-0 text-brand-500" />
              Always test scanning with your phone camera if using light foreground colors.
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
