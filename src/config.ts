import { DEFAULT_SALT } from './legacy/sign';
import type { Env } from './security';

/** Stored in D1 table app_settings under key 'config' (JSON). */
export interface StoredConfig {
  hashToken: string;
  salt: string;
  prev?: { hashToken: string; salt: string; until: number };
  updatedAt: number;
}

export type Source = 'database' | 'secret' | 'default';

export interface Effective {
  hashToken: string;
  salt: string;
  /** ClearPool token from the CLEAR_TOKEN secret; null disables the endpoint (always "Token is Error"). */
  clearToken: string | null;
  /** Credential pairs a request signature may match: current first, then an unexpired previous pair. */
  accept: { hashToken: string; salt: string }[];
  sources: { hashToken: Source; salt: Source };
  prevUntil: number | null;
  updatedAt: number | null;
}

export function parseStored(raw: string | null | undefined): StoredConfig | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<StoredConfig>;
    if (typeof v.hashToken === 'string' && typeof v.salt === 'string' && v.hashToken && v.salt) return v as StoredConfig;
  } catch {
    /* fall through */
  }
  return null;
}

/** Database values win; without them the HASH_TOKEN secret and the default salt apply. */
export function resolveConfig(stored: StoredConfig | null, env: Pick<Env, 'HASH_TOKEN' | 'CLEAR_TOKEN'>, now: number): Effective | null {
  const hashToken = stored?.hashToken ?? env.HASH_TOKEN;
  const salt = stored?.salt ?? DEFAULT_SALT;
  if (!hashToken) return null;
  const accept = [{ hashToken, salt }];
  let prevUntil: number | null = null;
  if (stored?.prev && stored.prev.until > now) {
    accept.push({ hashToken: stored.prev.hashToken, salt: stored.prev.salt });
    prevUntil = stored.prev.until;
  }
  return {
    hashToken,
    salt,
    clearToken: env.CLEAR_TOKEN ? env.CLEAR_TOKEN : null,
    accept,
    sources: { hashToken: stored ? 'database' : 'secret', salt: stored ? 'database' : 'default' },
    prevUntil,
    updatedAt: stored?.updatedAt ?? null,
  };
}
