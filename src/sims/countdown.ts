export interface Remaining {
  total: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Local midnight on the next 1 January after `now`. */
export function nextNewYear(now: Date = new Date()): Date {
  return new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
}

/** Time left until `target` (never negative). */
export function timeUntil(target: Date | number | string, now: Date | number = Date.now()): Remaining {
  const t = target instanceof Date ? target.getTime() : typeof target === 'string' ? new Date(target).getTime() : target;
  const total = Math.max(0, t - (now instanceof Date ? now.getTime() : now));
  const s = Math.floor(total / 1000);
  return {
    total,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

const p2 = (n: number) => String(n).padStart(2, '0');

/** "12d 04:05:06", or "04:05:06" on the last day. */
export function formatRemaining(r: Remaining): string {
  const hms = `${p2(r.hours)}:${p2(r.minutes)}:${p2(r.seconds)}`;
  return r.days > 0 ? `${r.days}d ${hms}` : hms;
}
