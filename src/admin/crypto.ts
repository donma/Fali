export const PBKDF2_ITERATIONS = 50000;

const enc = new TextEncoder();

export function toHex(buf: ArrayBuffer | Uint8Array): string {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const x of b) s += x.toString(16).padStart(2, '0');
  return s;
}

export function fromHex(h: string): Uint8Array {
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function randomHex(bytes: number): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function pbkdf2(password: string, saltHex: string, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations },
    key,
    256,
  );
  return toHex(bits);
}

export function constantTimeEqual(a: string, b: string): boolean {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

const b64url = (buf: ArrayBuffer): string =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

async function hmacKey(keyHex: string, usage: 'sign' | 'verify'): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', fromHex(keyHex), { name: 'HMAC', hash: 'SHA-256' }, false, [usage]);
}

export async function signSession(keyHex: string, username: string, expiresAtSec: number): Promise<string> {
  const payload = `${username}.${expiresAtSec}`;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(keyHex, 'sign'), enc.encode(payload));
  return `${payload}.${b64url(sig)}`;
}

export function parseSession(token: string): { username: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const exp = Number(parts[1]);
  if (!parts[0] || !Number.isFinite(exp)) return null;
  return { username: parts[0], exp };
}

export async function verifySession(keyHex: string, token: string, nowSec: number): Promise<{ username: string } | null> {
  const p = parseSession(token);
  if (!p || p.exp < nowSec) return null;
  const expected = await signSession(keyHex, p.username, p.exp);
  return constantTimeEqual(expected, token) ? { username: p.username } : null;
}
