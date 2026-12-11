export interface RequestLog {
  route: string;
  method: string;
  status: number;
  code: string | null;
  durationMs: number;
  traceId: string;
  storageError?: string;
}

/** Structured log: never contains Data, Sign, tokens or query strings. Errors always, successes sampled. */
export function logRequest(l: RequestLog, sampleRate: number): void {
  const isError = l.status >= 500 || l.storageError !== undefined || (l.code !== null && l.code !== '200');
  if (!isError && Math.random() >= sampleRate) return;
  console.log(JSON.stringify(l));
}

export function sampleRate(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 1 ? n : 0.01;
}

export function newTraceId(): string {
  return crypto.randomUUID();
}
