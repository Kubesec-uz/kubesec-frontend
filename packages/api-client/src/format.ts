/** Formats for the API's raw values. Dates are shown in Tashkent time. */

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tashkent",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function read(time: string | Date) {
  const values: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const { type, value } of parts.formatToParts(new Date(time))) values[type] = value;
  return values;
}

/** "16.12.2026" */
export function formatDate(time: string | Date): string {
  const p = read(time);
  return `${p.day}.${p.month}.${p.year}`;
}

/** "16.12.2026 09:05" */
export function formatDateTime(time: string | Date): string {
  const p = read(time);
  return `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}`;
}

/** The day in Tashkent as the API writes dates: "2026-12-16". */
export function isoDay(time: string | Date): string {
  const p = read(time);
  return `${p.year}-${p.month}-${p.day}`;
}

/** "1 234 567" with no-break spaces. */
export function formatNumber(value: number): string {
  const sign = value < 0 ? "−" : "";
  return sign + String(Math.abs(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/** Tiyin as soʻm: "149 000 soʻm", with tiyin only when there are some. */
export function formatSum(tiyin: number): string {
  const rest = Math.abs(tiyin) % 100;
  const whole = formatNumber(Math.trunc(tiyin / 100));
  return `${whole}${rest ? `,${String(rest).padStart(2, "0")}` : ""} soʻm`;
}

/** "06:41", or "1:02:05" from an hour on. */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const two = (n: number) => String(n).padStart(2, "0");
  const [h, m] = [Math.floor(s / 3600), Math.floor(s / 60) % 60];
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${two(m)}:${two(s % 60)}`;
}

/** Hours with at most one decimal: 5400 → "1,5". */
export function formatHours(seconds: number): string {
  return String(Math.round(seconds / 360) / 10).replace(".", ",");
}
