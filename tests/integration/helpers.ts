import { env } from 'cloudflare:workers';
import { handle } from '../../src/index';
import { D1Store } from '../../src/storage/d1-store';
import type { Store } from '../../src/storage/keys';
import type { Env } from '../../src/security';
import { md5 } from '../../src/legacy/sign';

export const HASH = 'TEST_HASH_TOKEN';
export const testEnv = env as unknown as Env;
export const store = new D1Store(testEnv.DB);

export const dataSig = (t: string, g: string, i: string) => md5(t + g + i + ',' + HASH);
export const tableSig = (t: string) => md5(t + ',' + HASH);

export function call(path: string, body?: unknown, init: RequestInit = {}, e: Env = testEnv, s: Store = store): Promise<Response> {
  const hasBody = body !== undefined;
  return handle(
    new Request('https://fali.test' + path, {
      method: hasBody || init.method === 'POST' ? 'POST' : 'GET',
      headers: hasBody ? { 'Content-Type': 'application/json' } : {},
      body: hasBody ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
      ...init,
    }),
    e,
    s,
  );
}

export async function json(res: Response): Promise<Record<string, unknown>> {
  return JSON.parse(await res.text()) as Record<string, unknown>;
}

export function unique(): string {
  return 'k' + crypto.randomUUID();
}
