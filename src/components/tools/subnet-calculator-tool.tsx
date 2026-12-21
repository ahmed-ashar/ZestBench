"use client";

import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { CopyButton, Notice, Segmented, Slider } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";

const PRESETS = [
  { label: "Home LAN (/24)", ip: "192.168.1.42", cidr: 24 },
  { label: "AWS VPC (/16)", ip: "10.0.12.5", cidr: 16 },
  { label: "Small Subnet (/26)", ip: "172.16.40.10", cidr: 26 },
  { label: "Point-to-Point (/30)", ip: "10.10.0.1", cidr: 30 },
  { label: "Single Host (/32)", ip: "8.8.8.8", cidr: 32 },
];

function parseIpv4(raw: string): number | null {
  const parts = raw.trim().split(".");
  if (parts.length !== 4) return null;
  let acc = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    acc = (acc << 8) | n;
  }
  return acc >>> 0;
}

function intToIp(num: number): string {
  const u = num >>> 0;
  return [(u >>> 24) & 255, (u >>> 16) & 255, (u >>> 8) & 255, u & 255].join(".");
}

function intToBinaryOctets(num: number): string[] {
  const u = num >>> 0;
  return [24, 16, 8, 0].map((shift) => ((u >>> shift) & 255).toString(2).padStart(8, "0"));
}

function getIpScope(num: number): { ipClass: string; scope: string } {
  const first = (num >>> 24) & 255;
  const second = (num >>> 16) & 255;
  const ipClass =
    first < 128 ? "Class A" : first < 192 ? "Class B" : first < 224 ? "Class C" : first < 240 ? "Class D" : "Class E";

  let scope = "Public";
  if (first === 10 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168)) {
    scope = "Private (RFC 1918)";
  } else if (first === 127) {
    scope = "Loopback";
  } else if (first === 169 && second === 254) {
    scope = "Link-Local (APIPA)";
  } else if (first >= 224 && first <= 239) {
    scope = "Multicast";
  }
  return { ipClass, scope };
}

export function SubnetCalculatorTool() {
  const [ipInput, setIpInput] = useState("192.168.1.42");
  const [cidr, setCidr] = useState(24);
  const [splitCount, setSplitCount] = useState<"2" | "4" | "8">("4");

  const calc = useMemo(() => {
    // Allow pasting "192.168.1.42/24" directly into the IP box
    const [rawIp, inlinePrefix] = ipInput.trim().split("/");
    const effectiveCidr =
      inlinePrefix !== undefined && /^\d+$/.test(inlinePrefix) && Number(inlinePrefix) >= 0 && Number(inlinePrefix) <= 32
        ? Number(inlinePrefix)
        : cidr;

    const ipInt = parseIpv4(rawIp);
    if (ipInt === null) {
      return { ok: false as const, error: "Enter a valid IPv4 address (e.g. 192.168.1.42)." };
    }

    const maskInt = effectiveCidr === 0 ? 0 : (~0 << (32 - effectiveCidr)) >>> 0;
    const wildcardInt = (~maskInt) >>> 0;
    const networkInt = (ipInt & maskInt) >>> 0;
    const broadcastInt = (networkInt | wildcardInt) >>> 0;

    const totalAddresses = 2 ** (32 - effectiveCidr);
    const usableHosts =
      effectiveCidr === 32 ? 1 : effectiveCidr === 31 ? 2 : Math.max(0, totalAddresses - 2);

    const firstHostInt =
      effectiveCidr >= 31 ? networkInt : (networkInt + 1) >>> 0;
    const lastHostInt =
      effectiveCidr >= 31 ? broadcastInt : (broadcastInt - 1) >>> 0;

    const { ipClass, scope } = getIpScope(ipInt);

    // Subnet splitter
    const count = Number(splitCount);
    const extraBits = Math.log2(count);
    const childCidr = effectiveCidr + extraBits;
    const subnets: Array<{ cidr: string; range: string; broadcast: string; usable: number }> = [];
    if (childCidr <= 32) {
      const step = 2 ** (32 - childCidr);
      const childUsable = childCidr === 32 ? 1 : childCidr === 31 ? 2 : Math.max(0, step - 2);
      for (let i = 0; i < count; i++) {
        const net = (networkInt + i * step) >>> 0;
        const bcast = (net + step - 1) >>> 0;
        const first = childCidr >= 31 ? net : (net + 1) >>> 0;
        const last = childCidr >= 31 ? bcast : (bcast - 1) >>> 0;
        subnets.push({
          cidr: `${intToIp(net)}/${childCidr}`,
          range: `${intToIp(first)} – ${intToIp(last)}`,
          broadcast: intToIp(bcast),
          usable: childUsable,
        });
      }
    }

    const summaryText = [
      `CIDR: ${intToIp(networkInt)}/${effectiveCidr}`,
      `Network: ${intToIp(networkInt)}`,
      `Broadcast: ${intToIp(broadcastInt)}`,
      `Subnet Mask: ${intToIp(maskInt)}`,
      `Wildcard Mask: ${intToIp(wildcardInt)}`,
      `Usable Range: ${intToIp(firstHostInt)} - ${intToIp(lastHostInt)}`,
      `Usable Hosts: ${usableHosts.toLocaleString()}`,
    ].join("\n");

    return {
      ok: true as const,
      effectiveCidr,
      ipInt,
      network: intToIp(networkInt),
      broadcast: intToIp(broadcastInt),
      mask: intToIp(maskInt),
      wildcard: intToIp(wildcardInt),
      firstHost: intToIp(firstHostInt),
      lastHost: intToIp(lastHostInt),
      totalAddresses,
      usableHosts,
      ipClass,
      scope,
      ipBinary: intToBinaryOctets(ipInt),
      maskBinary: intToBinaryOctets(maskInt),
      subnets,
      childCidr,
      summaryText,
    };
  }, [cidr, ipInput, splitCount]);

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="IPv4 / CIDR subnet breakdown"
            meta="Instant network address, broadcast, usable host range, wildcard mask, and binary octets"
            actions={
              calc.ok ? <CopyButton text={calc.summaryText} label="Copy summary" variant="primary" /> : null
            }
            footer={
              <PreviewFooter>
                {calc.ok
                  ? `${calc.network}/${calc.effectiveCidr} · ${calc.scope} · ${calc.ipClass}`
                  : "Enter a valid IPv4 address"}
              </PreviewFooter>
            }
          >
            <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px]">
              <div className="space-y-1.5">
                <label htmlFor="ip-input" className="field-label">
                  IPv4 Address (or IP/CIDR)
                </label>
                <input
                  id="ip-input"
                  type="text"
                  value={ipInput}
                  onChange={(e) => setIpInput(e.target.value)}
                  spellCheck={false}
                  placeholder="192.168.1.42"
                  className="input font-mono text-base font-extrabold"
                />
              </div>
              <div className="space-y-1.5">
                <span className="field-label">Prefix</span>
                <div className="flex h-10 items-center justify-center rounded-xl border border-brand-300/70 bg-brand-50/70 font-mono text-base font-extrabold text-brand-700 dark:border-brand-500/35 dark:bg-brand-500/10 dark:text-brand-300">
                  /{calc.ok ? calc.effectiveCidr : cidr}
                </div>
              </div>
            </div>

            {!calc.ok ? (
              <Notice tone="error">{calc.error}</Notice>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  <MiniStat label="Network Address" value={calc.network} />
                  <MiniStat label="Broadcast Address" value={calc.broadcast} />
                  <MiniStat label="Subnet Mask" value={calc.mask} />
                  <MiniStat label="Wildcard Mask" value={calc.wildcard} />
                  <MiniStat label="First Usable Host" value={calc.firstHost} />
                  <MiniStat label="Last Usable Host" value={calc.lastHost} />
                </div>

                {/* 32-bit Binary Network vs Host Bit Visualizer */}
                <div className="rounded-xl border border-line bg-panel-2 p-3.5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted">
                      32-Bit Binary Map (Network bits vs Host bits)
                    </span>
                    <span className="font-mono text-[10.5px] text-muted">
                      {calc.effectiveCidr} net · {32 - calc.effectiveCidr} host
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {calc.ipBinary.map((octet, oIdx) => (
                      <div key={oIdx} className="rounded-lg border border-line bg-panel px-2.5 py-2 text-center font-mono text-xs font-bold tracking-widest">
                        {octet.split("").map((bit, bIdx) => {
                          const globalIdx = oIdx * 8 + bIdx;
                          const isNet = globalIdx < calc.effectiveCidr;
                          return (
                            <span
                              key={bIdx}
                              className={isNet ? "text-brand-600 dark:text-brand-400" : "text-muted"}
                            >
                              {bit}
                            </span>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </PreviewCard>

          {/* Subnet Splitter Table */}
          {calc.ok ? (
            <PreviewCard
              title={`Subnet splitter (${splitCount} × /${calc.childCidr})`}
              meta="Divide the current network block into equal smaller CIDR ranges"
              actions={
                calc.subnets.length > 0 ? (
                  <CopyButton
                    text={calc.subnets.map((s) => `${s.cidr} (${s.range})`).join("\n")}
                    label="Copy subnets"
                  />
                ) : null
              }
            >
              {calc.subnets.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="border-b border-line bg-panel-2 text-[10px] uppercase text-muted">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">Subnet CIDR</th>
                        <th className="px-3 py-2">Usable Host Range</th>
                        <th className="px-3 py-2">Broadcast</th>
                        <th className="px-3 py-2 text-right">Hosts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {calc.subnets.map((sub, idx) => (
                        <tr key={sub.cidr}>
                          <td className="px-3 py-2 text-muted">{idx + 1}</td>
                          <td className="whitespace-nowrap px-3 py-2 font-extrabold text-accent">{sub.cidr}</td>
                          <td className="whitespace-nowrap px-3 py-2 text-ink">{sub.range}</td>
                          <td className="whitespace-nowrap px-3 py-2 text-muted">{sub.broadcast}</td>
                          <td className="whitespace-nowrap px-3 py-2 text-right font-bold text-ink">
                            {sub.usable.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-muted">
                  Current prefix (/{calc.effectiveCidr}) is too small to split into {splitCount} subnets.
                </p>
              )}
            </PreviewCard>
          ) : null}
        </>
      }
      controls={
        <ControlCard
          title="CIDR controls"
          subtitle="Mask length, splitter & presets"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setIpInput("192.168.1.42");
                setCidr(24);
                setSplitCount("4");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="CIDR prefix length">
            <Slider
              label="Prefix bits"
              value={cidr}
              min={0}
              max={32}
              step={1}
              unit=" bits"
              onChange={(v) => {
                setCidr(v);
                if (ipInput.includes("/")) setIpInput(ipInput.split("/")[0]);
              }}
            />
            <Segmented<"2" | "4" | "8">
              ariaLabel="Split into subnets"
              value={splitCount}
              onChange={setSplitCount}
              options={[
                { value: "2", label: "Split ÷2" },
                { value: "4", label: "Split ÷4" },
                { value: "8", label: "Split ÷8" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Common networks">
            <div className="grid grid-cols-1 gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setIpInput(p.ip);
                    setCidr(p.cidr);
                  }}
                  className="flex items-center justify-between rounded-xl border border-line bg-panel px-3 py-2 text-left text-xs transition hover:border-accent"
                >
                  <span className="font-bold text-ink">{p.label}</span>
                  <span className="font-mono text-[10.5px] text-muted">{p.ip}/{p.cidr}</span>
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Capacity">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Usable Hosts" value={calc.ok ? calc.usableHosts.toLocaleString() : "—"} />
              <MiniStat label="Total IPs" value={calc.ok ? calc.totalAddresses.toLocaleString() : "—"} />
              <MiniStat label="Class" value={calc.ok ? calc.ipClass : "—"} />
              <MiniStat label="Scope" value={calc.ok ? calc.scope.split(" ")[0] : "—"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
