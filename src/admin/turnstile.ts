export interface TurnstileEnv {
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET?: string;
}

export const captchaEnabled = (env: TurnstileEnv): boolean => Boolean(env.TURNSTILE_SITE_KEY) && Boolean(env.TURNSTILE_SECRET);

export type CaptchaResult = 'ok' | 'failed' | 'unavailable';

/** Server-side Cloudflare Turnstile verification. Fails closed when the verification service cannot be reached. */
export async function verifyTurnstile(secret: string, token: string, ip: string | null): Promise<CaptchaResult> {
  try {
    const form = new FormData();
    form.set('secret', secret);
    form.set('response', token);
    if (ip) form.set('remoteip', ip);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return 'unavailable';
    const data = (await res.json()) as { success?: boolean };
    return data.success === true ? 'ok' : 'failed';
  } catch {
    return 'unavailable';
  }
}
