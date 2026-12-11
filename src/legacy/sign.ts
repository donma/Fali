import { createHash, timingSafeEqual } from 'node:crypto';

export const DEFAULT_SALT = 'no2don';

export function md5(input: string, salt: string = DEFAULT_SALT): string {
  return createHash('md5').update(input + salt, 'utf8').digest('hex');
}

export function signMatches(provided: string | null | undefined, expected: string): boolean {
  if (provided == null) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export const tableSign = (table: string, hashToken: string, salt: string = DEFAULT_SALT): string =>
  md5(table + ',' + hashToken, salt);

export const dataSign = (table: string, group: string, id: string, hashToken: string, salt: string = DEFAULT_SALT): string =>
  md5(table + group + id + ',' + hashToken, salt);
