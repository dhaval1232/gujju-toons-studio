export const SESSION_COOKIE_NAME = "gt_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

function toBase64Url(bytes: Uint8Array): string {
  let str = "";
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getSecret(): string {
  const explicit = process.env.DASHBOARD_SESSION_SECRET?.trim();
  if (explicit) return explicit;
  const pwd = process.env.DASHBOARD_PASSWORD?.trim();
  if (!pwd) return "";
  return `gt-session-key:${pwd}`;
}

async function hmacSign(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return toBase64Url(new Uint8Array(sig));
}

export function verifyPassword(inputPassword: string): boolean {
  const expected = process.env.DASHBOARD_PASSWORD?.trim();
  if (!expected) return false;
  return timingSafeEqualStr(inputPassword, expected);
}

export async function createSessionToken(): Promise<{ token: string; maxAge: number }> {
  const secret = getSecret();
  if (!secret) {
    throw new Error("DASHBOARD_PASSWORD is not configured.");
  }
  const payload = JSON.stringify({
    auth: 1,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  });
  const payloadB64 = toBase64Url(new TextEncoder().encode(payload));
  const sig = await hmacSign(payloadB64, secret);
  return { token: `${payloadB64}.${sig}`, maxAge: SESSION_TTL_SEC };
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = getSecret();
  if (!secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  const expectedSig = await hmacSign(payloadB64, secret);
  if (!timingSafeEqualStr(sig, expectedSig)) return false;

  try {
    const json = new TextDecoder().decode(fromBase64Url(payloadB64));
    const data = JSON.parse(json) as { auth?: number; exp?: number };
    if (data.auth !== 1 || typeof data.exp !== "number") return false;
    return data.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}
