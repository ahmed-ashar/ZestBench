"use client";

import { Check, Copy, Download, RefreshCw, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import {
  CopyButton,
  Field,
  Segmented,
  Slider,
  Tabs,
  Toggle,
  useToast,
} from "@/components/ui";
import { cn, copyText, downloadText } from "@/lib/utils";

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{}:;,.?";
const AMBIGUOUS = /[0O1lI]/g;

const NANO_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-";

const WORD_LIST = [
  "amber", "anchor", "atlas", "aurora", "bamboo", "beacon", "breeze", "canyon", "cedar",
  "cinder", "citrus", "cobalt", "comet", "coral", "crisp", "delta", "ember", "falcon",
  "fjord", "flint", "forest", "forge", "frost", "galaxy", "glacier", "granite", "harbor",
  "horizon", "indigo", "island", "jasper", "kernel", "lagoon", "lantern", "laurel", "lotus",
  "magnet", "maple", "marble", "meadow", "meteor", "mineral", "nebula", "nectar", "nimbus",
  "obsidian", "ochre", "olive", "onyx", "orbit", "osprey", "otter", "pebble", "phoenix",
  "pine", "pixel", "planet", "prism", "pulse", "quartz", "quiver", "raven", "redwood",
  "ridge", "ripple", "river", "saffron", "sage", "saturn", "sequoia", "shadow", "sierra",
  "silver", "solstice", "spark", "spruce", "stellar", "stone", "summit", "sunset", "timber",
  "topaz", "tundra", "valley", "velvet", "vertex", "voyage", "walnut", "willow", "zephyr",
];

function secureRandomInt(max: number): number {
  const arr = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  let val = 0;
  do {
    crypto.getRandomValues(arr);
    val = arr[0];
  } while (val >= limit);
  return val % max;
}

function generateRandomPassword(
  length: number,
  opts: { upper: boolean; lower: boolean; digits: boolean; symbols: boolean; noAmbiguous: boolean },
) {
  let pool = "";
  const required: string[] = [];

  const filter = (s: string) => (opts.noAmbiguous ? s.replace(AMBIGUOUS, "") : s);

  if (opts.upper) {
    const s = filter(UPPER);
    pool += s;
    required.push(s[secureRandomInt(s.length)]);
  }
  if (opts.lower) {
    const s = filter(LOWER);
    pool += s;
    required.push(s[secureRandomInt(s.length)]);
  }
  if (opts.digits) {
    const s = filter(DIGITS);
    pool += s;
    required.push(s[secureRandomInt(s.length)]);
  }
  if (opts.symbols) {
    pool += SYMBOLS;
    required.push(SYMBOLS[secureRandomInt(SYMBOLS.length)]);
  }

  if (!pool) pool = LOWER;

  const chars: string[] = [...required];
  while (chars.length < length) {
    chars.push(pool[secureRandomInt(pool.length)]);
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.slice(0, length).join("");
}

function generatePassphrase(wordsCount: number, separator: string, capitalize: boolean, addNumber: boolean) {
  const words: string[] = [];
  for (let i = 0; i < wordsCount; i++) {
    let w = WORD_LIST[secureRandomInt(WORD_LIST.length)];
    if (capitalize) w = w[0].toUpperCase() + w.slice(1);
    words.push(w);
  }
  if (addNumber) {
    words[words.length - 1] += String(10 + secureRandomInt(90));
  }
  return words.join(separator);
}

function generateUuidV4(uppercase: boolean, noHyphens: boolean) {
  let id =
    typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const r = secureRandomInt(16);
          const v = c === "x" ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });
  if (noHyphens) id = id.replace(/-/g, "");
  if (uppercase) id = id.toUpperCase();
  return id;
}

function generateNanoId(size: number) {
  let out = "";
  for (let i = 0; i < size; i++) {
    out += NANO_ALPHABET[secureRandomInt(NANO_ALPHABET.length)];
  }
  return out;
}

export function PasswordUuidTool() {
  const toast = useToast();
  const [tab, setTab] = useState<"password" | "id">("password");

  // Password settings
  const [pwMode, setPwMode] = useState<"random" | "passphrase">("random");
  const [length, setLength] = useState(20);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [noAmbiguous, setNoAmbiguous] = useState(true);
  const [pwCount, setPwCount] = useState(5);

  // Passphrase settings
  const [wordCount, setWordCount] = useState(4);
  const [separator, setSeparator] = useState("-");
  const [capitalize, setCapitalize] = useState(true);
  const [addNumber, setAddNumber] = useState(true);

  // ID settings
  const [idType, setIdType] = useState<"uuid" | "nanoid">("uuid");
  const [idCount, setIdCount] = useState(10);
  const [idUpper, setIdUpper] = useState(false);
  const [idNoHyphens, setIdNoHyphens] = useState(false);
  const [nanoSize, setNanoSize] = useState(21);

  const [results, setResults] = useState<string[]>([]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const regenerate = useCallback(() => {
    if (typeof window === "undefined" || !window.crypto) return;
    if (tab === "password") {
      const items = Array.from({ length: pwCount }, () =>
        pwMode === "random"
          ? generateRandomPassword(length, { upper, lower, digits, symbols, noAmbiguous })
          : generatePassphrase(wordCount, separator, capitalize, addNumber),
      );
      setResults(items);
    } else {
      const items = Array.from({ length: idCount }, () =>
        idType === "uuid" ? generateUuidV4(idUpper, idNoHyphens) : generateNanoId(nanoSize),
      );
      setResults(items);
    }
  }, [
    tab,
    pwCount,
    pwMode,
    length,
    upper,
    lower,
    digits,
    symbols,
    noAmbiguous,
    wordCount,
    separator,
    capitalize,
    addNumber,
    idCount,
    idType,
    idUpper,
    idNoHyphens,
    nanoSize,
  ]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const entropyBits = useMemo(() => {
    if (tab === "id") {
      return idType === "uuid" ? 122 : Math.round(nanoSize * Math.log2(NANO_ALPHABET.length));
    }
    if (pwMode === "passphrase") {
      return Math.round(wordCount * Math.log2(WORD_LIST.length) + (addNumber ? 6.5 : 0));
    }
    let pool = 0;
    if (upper) pool += noAmbiguous ? 24 : 26;
    if (lower) pool += noAmbiguous ? 25 : 26;
    if (digits) pool += noAmbiguous ? 8 : 10;
    if (symbols) pool += SYMBOLS.length;
    if (!pool) pool = 26;
    return Math.round(length * Math.log2(pool));
  }, [tab, idType, nanoSize, pwMode, wordCount, addNumber, upper, lower, digits, symbols, noAmbiguous, length]);

  const strength = useMemo(() => {
    if (entropyBits >= 90) return { label: "Very Strong", pct: 100, color: "bg-emerald-500" };
    if (entropyBits >= 65) return { label: "Strong", pct: 78, color: "bg-brand-500" };
    if (entropyBits >= 45) return { label: "Fair", pct: 52, color: "bg-amber-500" };
    return { label: "Weak", pct: 26, color: "bg-red-500" };
  }, [entropyBits]);

  const allText = results.join("\n");

  const handleCopyItem = async (val: string, idx: number) => {
    await copyText(val);
    setCopiedIdx(idx);
    toast("Copied to clipboard");
    setTimeout(() => setCopiedIdx((cur) => (cur === idx ? null : cur)), 1200);
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title={tab === "password" ? "Generated passwords" : `Generated ${idType === "uuid" ? "UUID v4" : "NanoID"} batch`}
          meta={`${results.length} generated via Web Crypto API · ~${entropyBits} bits entropy`}
          actions={
            <>
              <button type="button" className="btn btn-sm" onClick={regenerate}>
                <RefreshCw className="h-3.5 w-3.5" /> Regenerate
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  downloadText(allText, `zestbench-${tab === "password" ? "passwords" : idType}.txt`);
                  toast("Downloaded .txt");
                }}
              >
                <Download className="h-3.5 w-3.5" /> .txt
              </button>
              <CopyButton text={allText} label="Copy all" variant="accent" />
            </>
          }
          footer={<PreviewFooter>Uses window.crypto.getRandomValues() · Never stored or transmitted</PreviewFooter>}
        >
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "password", label: "Passwords & Passphrases" },
              { value: "id", label: "UUID v4 & NanoID" },
            ]}
          />

          {/* Strength Meter */}
          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px_140px]">
            <div className="rounded-xl border border-line bg-panel-2 px-3 py-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="flex items-center gap-1.5 text-ink">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-500" />
                  Strength: {strength.label}
                </span>
                <span className="font-mono text-muted">{entropyBits} bits</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
                <div
                  className={cn("h-full rounded-full transition-all", strength.color)}
                  style={{ width: `${strength.pct}%` }}
                />
              </div>
            </div>
            <MiniStat label="Batch Count" value={results.length} />
            <MiniStat label="PRNG Source" value="Web Crypto" />
          </div>

          {/* Generated items list */}
          <div className="mt-4 max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {results.map((item, idx) => (
              <div
                key={`${idx}-${item}`}
                className="group flex items-center justify-between gap-3 rounded-xl border border-line bg-panel-2 px-3.5 py-2.5 transition hover:border-brand-500/40"
              >
                <code className="min-w-0 flex-1 break-all font-mono text-[13px] font-semibold text-ink">
                  {item}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyItem(item, idx)}
                  className="btn btn-sm shrink-0"
                  aria-label="Copy item"
                >
                  {copiedIdx === idx ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard
          title={tab === "password" ? "Password options" : "ID generator options"}
          subtitle="Cryptographically secure browser entropy"
        >
          {tab === "password" ? (
            <>
              <ControlSection title="Style">
                <Segmented
                  value={pwMode}
                  onChange={setPwMode}
                  options={[
                    { value: "random", label: "Random chars" },
                    { value: "passphrase", label: "Passphrase" },
                  ]}
                />
              </ControlSection>

              {pwMode === "random" ? (
                <ControlSection title="Character rules">
                  <Slider label="Length" value={length} min={8} max={64} unit=" chars" onChange={setLength} />
                  <Toggle label="Uppercase (A–Z)" checked={upper} onChange={setUpper} />
                  <Toggle label="Lowercase (a–z)" checked={lower} onChange={setLower} />
                  <Toggle label="Numbers (0–9)" checked={digits} onChange={setDigits} />
                  <Toggle label="Symbols (!@#$…)" checked={symbols} onChange={setSymbols} />
                  <Toggle
                    label="Exclude ambiguous"
                    hint="Skip 0, O, 1, l, I"
                    checked={noAmbiguous}
                    onChange={setNoAmbiguous}
                  />
                </ControlSection>
              ) : (
                <ControlSection title="Passphrase rules">
                  <Slider label="Words" value={wordCount} min={3} max={8} onChange={setWordCount} />
                  <Field label="Separator">
                    <Segmented
                      value={separator}
                      onChange={setSeparator}
                      options={[
                        { value: "-", label: "-" },
                        { value: "_", label: "_" },
                        { value: ".", label: "." },
                        { value: " ", label: "Space" },
                      ]}
                    />
                  </Field>
                  <Toggle label="Capitalize words" checked={capitalize} onChange={setCapitalize} />
                  <Toggle label="Append 2-digit number" checked={addNumber} onChange={setAddNumber} />
                </ControlSection>
              )}

              <ControlSection title="Batch size">
                <Slider label="How many" value={pwCount} min={1} max={20} onChange={setPwCount} />
              </ControlSection>
            </>
          ) : (
            <>
              <ControlSection title="Identifier format">
                <Segmented
                  value={idType}
                  onChange={setIdType}
                  options={[
                    { value: "uuid", label: "UUID v4" },
                    { value: "nanoid", label: "NanoID" },
                  ]}
                />
                {idType === "uuid" ? (
                  <div className="space-y-3 pt-1">
                    <Toggle label="Uppercase hex" checked={idUpper} onChange={setIdUpper} />
                    <Toggle label="Strip hyphens" checked={idNoHyphens} onChange={setIdNoHyphens} />
                  </div>
                ) : (
                  <Slider
                    label="NanoID length"
                    value={nanoSize}
                    min={8}
                    max={36}
                    unit=" chars"
                    onChange={setNanoSize}
                  />
                )}
              </ControlSection>

              <ControlSection title="Batch size">
                <Slider label="How many IDs" value={idCount} min={1} max={100} onChange={setIdCount} />
              </ControlSection>
            </>
          )}
        </ControlCard>
      }
    />
  );
}
