/** Cheque operations run on Gulf Standard Time whatever the reviewer's machine says. */
const TZ = 'Asia/Dubai';

const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
const timeSeconds = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZone: TZ,
});
const day = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: TZ,
});
const chequeDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: TZ,
});

export const formatTime = (iso: string) => time.format(new Date(iso));
export const formatTimeSeconds = (iso: string) => timeSeconds.format(new Date(iso));
export const formatDay = (iso: string) => day.format(new Date(iso));
/** "2026-12-10" → "10 Dec 2026". Never a bare 10/12 that reads two ways. */
export const formatChequeDate = (isoDate: string) =>
  chequeDate.format(new Date(`${isoDate}T12:00:00+04:00`));
/** "2026-12-10" → "10/12/2026" as handwritten on a UAE cheque (day first). */
export const handwrittenDate = (isoDate: string) => isoDate.split('-').reverse().join('/');

export const minutesBetween = (fromIso: string, toIso: string) =>
  Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 60_000);

/** 154 → "2 h 34 min", 9 → "9 min". */
export function formatMinutes(minutes: number): string {
  const abs = Math.abs(minutes);
  const hours = Math.floor(abs / 60);
  const rest = abs % 60;
  return hours ? `${hours} h ${String(rest).padStart(2, '0')} min` : `${rest} min`;
}

/** 220 → "3 min 40 s". */
export function formatSeconds(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  return minutes ? `${minutes} min ${String(rest).padStart(2, '0')} s` : `${rest} s`;
}

/** The hour (0–23) on the operations clock, whatever the reviewer's machine says. */
export const operatingHour = (iso: string) =>
  Number(
    new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: TZ }).format(
      new Date(iso),
    ),
  );

export const formatMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`);

/** "a3f9…7c21" for hashes and long identifiers in tables. */
export const shortHash = (hash: string, size = 6) => `${hash.slice(0, size)}…${hash.slice(-4)}`;

export const percent = (value: number) => `${Math.round(value * 100)}%`;
