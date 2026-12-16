export function encodeSharePayload(data: Record<string, string>): string {
  try {
    const json = JSON.stringify(data);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  } catch {
    return "";
  }
}

export function decodeSharePayload(encoded: string): Record<string, string> | null {
  try {
    const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as unknown;
    if (parsed && typeof parsed === "object") {
      return parsed as Record<string, string>;
    }
    return null;
  } catch {
    return null;
  }
}

export function buildShareUrl(data: Record<string, string>): string {
  if (typeof window === "undefined") return "";
  const token = encodeSharePayload(data);
  const url = new URL(window.location.href);
  url.hash = token ? `share=${token}` : "";
  return url.toString();
}

export function readShareFromHash(): Record<string, string> | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash;
  if (!hash.startsWith("#share=")) return null;
  return decodeSharePayload(hash.slice("#share=".length));
}
