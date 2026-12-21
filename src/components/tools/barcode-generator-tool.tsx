"use client";

import { Download, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import {
  ColorField,
  Notice,
  Segmented,
  Slider,
  Toggle,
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
import { canvasToBlob, downloadBlob } from "@/lib/image";
import { downloadText } from "@/lib/utils";

type BarcodeFormat = "code128" | "code39" | "ean13";

// Official Code 128 bar-width patterns (indices 0..106)
const CODE128_PATTERNS = [
  "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
  "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
  "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
  "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
  "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
  "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
  "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
  "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
  "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
  "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
  "114131","311141","411131","211412","211214","211232","2331112",
];

// Official Code 39 patterns (n=narrow 1, w=wide 3)
const CODE39_MAP: Record<string, string> = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn", "4": "nnnwwnnnw",
  "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw", "8": "wnnwnnwnn", "9": "nnwwnnwnn",
  A: "wnnnnwnnw", B: "nnwnnwnnw", C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn",
  F: "nnwnwwnnn", G: "nnnnnwwnw", H: "wnnnnwwnn", I: "nnwnnwwnn", J: "nnnnwwwnn",
  K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww", O: "wnnnwnnwn",
  P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn", S: "nnwnnnwwn", T: "nnnnwnwwn",
  U: "wwnnnnnnw", V: "nwwnnnnnw", W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn",
  Z: "nwwnwnnnn", "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", $: "nwnwnwnnn",
  "/": "nwnwnnnwn", "+": "nwnnnwnwn", "%": "nnnwnwnwn", "*": "nwnnwnwnn",
};

const EAN_L = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];
const EAN_G = ["0100111","0110011","0011011","0100001","0011101","0111001","0000101","0010001","0001001","0010111"];
const EAN_R = ["1110010","1100110","1101100","1000010","1011100","1001110","1010000","1000100","1001000","1110100"];
const EAN_PARITY = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];

function encodeCode128B(text: string): { bits: string; label: string } {
  const codes: number[] = [104]; // Start Code B
  let checksum = 104;
  for (let i = 0; i < text.length; i++) {
    const cc = text.charCodeAt(i);
    if (cc < 32 || cc > 126) throw new Error("Code 128B supports standard ASCII characters (32–126).");
    const val = cc - 32;
    codes.push(val);
    checksum += val * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop

  let bits = "";
  for (const code of codes) {
    const pattern = CODE128_PATTERNS[code];
    for (let i = 0; i < pattern.length; i++) {
      bits += (i % 2 === 0 ? "1" : "0").repeat(Number(pattern[i]));
    }
  }
  return { bits, label: text };
}

function encodeCode39(raw: string): { bits: string; label: string } {
  const upper = raw.toUpperCase();
  for (const ch of upper) {
    if (!CODE39_MAP[ch] || ch === "*") {
      throw new Error(`Unsupported Code 39 character: "${ch}". Use A–Z, 0–9, space, or - . $ / + %.`);
    }
  }
  const full = `*${upper}*`;
  let bits = "";
  for (let idx = 0; idx < full.length; idx++) {
    const pat = CODE39_MAP[full[idx]];
    for (let i = 0; i < pat.length; i++) {
      const width = pat[i] === "w" ? 3 : 1;
      bits += (i % 2 === 0 ? "1" : "0").repeat(width);
    }
    if (idx < full.length - 1) bits += "0"; // inter-character gap
  }
  return { bits, label: upper };
}

function encodeEan13(raw: string): { bits: string; label: string } {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 12 && digits.length !== 13) {
    throw new Error("EAN-13 requires 12 digits (check digit auto-calculated) or 13 digits.");
  }
  const base12 = digits.slice(0, 12);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(base12[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  const full13 = `${base12}${check}`;

  const parity = EAN_PARITY[Number(full13[0])];
  let bits = "101"; // left guard
  for (let i = 0; i < 6; i++) {
    const d = Number(full13[i + 1]);
    bits += parity[i] === "L" ? EAN_L[d] : EAN_G[d];
  }
  bits += "01010"; // center guard
  for (let i = 7; i < 13; i++) {
    bits += EAN_R[Number(full13[i])];
  }
  bits += "101"; // right guard
  return { bits, label: full13 };
}

export function BarcodeGeneratorTool() {
  const toast = useToast();
  const [format, setFormat] = useState<BarcodeFormat>("code128");
  const [value, setValue] = useState("ZESTBENCH-2026");
  const [barWidth, setBarWidth] = useState(2);
  const [barHeight, setBarHeight] = useState(96);
  const [showText, setShowText] = useState(true);
  const [fgColor, setFgColor] = useState("#111215");
  const [bgColor, setBgColor] = useState("#ffffff");

  const encoded = useMemo(() => {
    const trimmed = value.trim();
    if (!trimmed) return { ok: false as const, error: "Enter a barcode value above." };
    try {
      const res =
        format === "ean13"
          ? encodeEan13(trimmed)
          : format === "code39"
            ? encodeCode39(trimmed)
            : encodeCode128B(trimmed);

      const quiet = 12 * barWidth;
      const totalW = res.bits.length * barWidth + quiet * 2;
      const textH = showText ? 26 : 0;
      const totalH = barHeight + 24 + textH;

      const rects: string[] = [];
      let i = 0;
      while (i < res.bits.length) {
        if (res.bits[i] === "1") {
          let run = 0;
          while (i + run < res.bits.length && res.bits[i + run] === "1") run++;
          rects.push(
            `<rect x="${quiet + i * barWidth}" y="12" width="${run * barWidth}" height="${barHeight}" fill="${fgColor}" />`,
          );
          i += run;
        } else {
          i++;
        }
      }

      const textEl = showText
        ? `<text x="${totalW / 2}" y="${barHeight + 34}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="16" font-weight="700" fill="${fgColor}">${res.label.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`
        : "";

      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}">\n  <rect width="100%" height="100%" fill="${bgColor}" />\n  ${rects.join("\n  ")}\n  ${textEl}\n</svg>`;

      return { ok: true as const, svg, label: res.label, width: totalW, height: totalH };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Invalid barcode value",
      };
    }
  }, [barHeight, barWidth, bgColor, fgColor, format, showText, value]);

  const handleDownloadPng = async () => {
    if (!encoded.ok) return;
    const img = new Image();
    const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(encoded.svg)}`;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Render failed"));
      img.src = uri;
    });
    const canvas = document.createElement("canvas");
    canvas.width = encoded.width * 2;
    canvas.height = encoded.height * 2;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(2, 2);
    ctx.drawImage(img, 0, 0);
    const blob = await canvasToBlob(canvas, "image/png", 1);
    await downloadBlob(blob, `barcode-${format}-${encoded.label}.png`);
    toast("Downloaded crisp 2× PNG barcode");
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Scannable barcode preview"
          meta="Standards-compliant vector Code 128B, Code 39, and EAN-13 (with auto check digit)"
          actions={
            encoded.ok ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    downloadText(encoded.svg, `barcode-${format}-${encoded.label}.svg`, "image/svg+xml");
                    toast("Downloaded vector SVG barcode");
                  }}
                  className="btn btn-sm"
                >
                  <Download className="h-3.5 w-3.5" /> SVG
                </button>
                <button type="button" onClick={handleDownloadPng} className="btn btn-primary btn-sm">
                  <Download className="h-3.5 w-3.5" /> PNG
                </button>
              </div>
            ) : null
          }
          footer={
            <PreviewFooter>
              {encoded.ok
                ? `${format.toUpperCase()} · ${encoded.label} · ${encoded.width}×${encoded.height}px`
                : "Enter a valid code for the selected symbology"}
            </PreviewFooter>
          }
        >
          <div className="mb-4 space-y-1.5">
            <label htmlFor="bc-val" className="field-label">
              Barcode value ({format === "ean13" ? "12 digits — check digit auto-added" : format === "code39" ? "A–Z, 0–9, - . $ / + %" : "Any ASCII text"})
            </label>
            <input
              id="bc-val"
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              spellCheck={false}
              className="input font-mono text-base font-extrabold"
            />
          </div>

          {!encoded.ok ? (
            <Notice tone="error">{encoded.error}</Notice>
          ) : (
            <div className="dot-grid flex min-h-[220px] items-center justify-center overflow-x-auto rounded-xl border border-line bg-bg p-6">
              <div
                className="overflow-hidden rounded-lg border border-line shadow-soft"
                dangerouslySetInnerHTML={{ __html: encoded.svg }}
              />
            </div>
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Barcode settings"
          subtitle="Symbology, dimensions & colors"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setFormat("code128");
                setValue("ZESTBENCH-2026");
                setBarWidth(2);
                setBarHeight(96);
                setShowText(true);
                setFgColor("#111215");
                setBgColor("#ffffff");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Symbology">
            <Segmented<BarcodeFormat>
              ariaLabel="Barcode symbology"
              value={format}
              onChange={(next) => {
                setFormat(next);
                if (next === "ean13" && !/^\d{12,13}$/.test(value.replace(/\D/g, ""))) {
                  setValue("590123412345");
                } else if (next !== "ean13" && /^\d{12,13}$/.test(value)) {
                  setValue("ZESTBENCH-2026");
                }
              }}
              options={[
                { value: "code128", label: "Code 128" },
                { value: "code39", label: "Code 39" },
                { value: "ean13", label: "EAN-13" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Dimensions & label">
            <Slider label="Bar width" value={barWidth} min={1} max={4} step={1} unit="px" onChange={setBarWidth} />
            <Slider label="Bar height" value={barHeight} min={40} max={180} step={4} unit="px" onChange={setBarHeight} />
            <Toggle label="Show human-readable text" checked={showText} onChange={setShowText} />
            <ColorField label="Bar color" value={fgColor} onChange={setFgColor} />
            <ColorField label="Background" value={bgColor} onChange={setBgColor} />
          </ControlSection>

          <ControlSection title="Specs">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Format" value={format.toUpperCase()} />
              <MiniStat label="Encoded" value={encoded.ok ? encoded.label : "Err"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
